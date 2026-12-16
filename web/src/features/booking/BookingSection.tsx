import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import {
  addDaysToDateStr,
  calculateMinuteRangeTotal,
  calculateSuggestedAdvance,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  getIstNow,
  type PaymentMethod,
  type Pitch,
  type PublicBookingReceipt,
  type VenueSettings,
} from '@shared';
import { useSlotAvailability } from '../../hooks/useSlotAvailability';
import { createPublicBooking, mapBookingError } from '../../services/bookingService';
import { PitchSelector } from './PitchSelector';
import { DateStrip } from './DateStrip';
import { SlotGrid } from './SlotGrid';
import { CheckoutForm } from './CheckoutForm';
import { BookingReceiptCard, type ReceiptViewState } from './BookingReceiptCard';
import { MatchSplitBar } from './MatchSplitBar';

interface BookingSectionProps {
  venue: VenueSettings;
  pitches: Pitch[];
  quickSelect: { dateStr: string; startMinute: number; nonce: number } | null;
  onBookingCreated: (receipt: PublicBookingReceipt, phone: string) => void;
}

export function BookingSection({
  venue,
  pitches,
  quickSelect,
  onBookingCreated,
}: BookingSectionProps) {
  const istNow = useMemo(() => getIstNow(), []);
  const dateOptions = useMemo(() => {
    const count = Math.min(Math.max(venue.booking_window_days, 7), 21);
    return Array.from({ length: count }, (_, idx) => addDaysToDateStr(istNow.dateStr, idx));
  }, [istNow.dateStr, venue.booking_window_days]);

  const [selectedPitchId, setSelectedPitchId] = useState<string>(pitches[0]?.id ?? '');
  const [selectedDate, setSelectedDate] = useState<string>(istNow.dateStr);
  const [startMinute, setStartMinute] = useState<number | null>(null);
  const [durationMinutes, setDurationMinutes] = useState<number>(60);

  const [teamName, setTeamName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    venue.allow_cash_booking ? 'upi_cash' : 'upi'
  );
  const [upiUtr, setUpiUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<ReceiptViewState | null>(null);

  useEffect(() => {
    if (!selectedPitchId && pitches.length > 0) setSelectedPitchId(pitches[0].id);
  }, [pitches, selectedPitchId]);

  const activePitch = pitches.find((p) => p.id === selectedPitchId) ?? pitches[0];
  const { reservationByMinute, loading: loadingSlots } = useSlotAvailability(
    activePitch?.id,
    selectedDate
  );

  const openMinute = venue.open_hour * 60;
  const closeMinute = venue.close_hour * 60;

  // Support 1-tap quick slot jump from Hero
  useEffect(() => {
    if (!quickSelect) return;
    setSelectedDate(quickSelect.dateStr);
    setStartMinute(quickSelect.startMinute);
    setDurationMinutes(60);
    setErrorMsg('');
  }, [quickSelect]);

  const handleDateChange = (dateStr: string) => {
    setSelectedDate(dateStr);
    setStartMinute(null);
    setErrorMsg('');
  };

  const handlePitchChange = (pitchId: string) => {
    setSelectedPitchId(pitchId);
    setStartMinute(null);
    setErrorMsg('');
  };

  const slotMinutes = useMemo(() => {
    const list: number[] = [];
    for (let m = openMinute; m < closeMinute; m += 30) list.push(m);
    return list;
  }, [openMinute, closeMinute]);

  const isSlotPast = useCallback(
    (slotMin: number) => {
      const liveIst = getIstNow();
      return selectedDate === liveIst.dateStr && slotMin <= liveIst.totalMinutes;
    },
    [selectedDate]
  );

  const getMaxAvailableDuration = useCallback(
    (fromMin: number): number => {
      let available = 0;
      for (let offset = 0; offset < 360; offset += 30) {
        const block = fromMin + offset;
        if (block >= closeMinute) break;
        if (reservationByMinute.has(block) || isSlotPast(block)) break;
        available += 30;
      }
      return available;
    },
    [closeMinute, reservationByMinute, isSlotPast]
  );

  const maxAvailableDuration = useMemo(() => {
    if (startMinute === null) return 360;
    return getMaxAvailableDuration(startMinute);
  }, [startMinute, getMaxAvailableDuration]);

  // If real-time reservations conflict with the currently selected range, adjust gracefully
  useEffect(() => {
    if (startMinute === null) return;
    if (maxAvailableDuration < 60) {
      setStartMinute(null);
    } else if (durationMinutes > maxAvailableDuration) {
      setDurationMinutes(maxAvailableDuration);
    }
  }, [startMinute, durationMinutes, maxAvailableDuration]);

  const canStartAt = useCallback(
    (slotMin: number) => getMaxAvailableDuration(slotMin) >= 60,
    [getMaxAvailableDuration]
  );

  const canExtendTo = useCallback(
    (slotMin: number) => {
      if (startMinute === null || slotMin <= startMinute) return false;
      const proposedDuration = slotMin - startMinute + 30;
      return proposedDuration >= 60 && proposedDuration <= Math.min(360, maxAvailableDuration);
    },
    [startMinute, maxAvailableDuration]
  );

  const handleSelectSlot = (slotMin: number) => {
    if (reservationByMinute.has(slotMin) || isSlotPast(slotMin)) return;
    setErrorMsg('');

    // Clicking active kickoff clears selection
    if (startMinute === slotMin) {
      setStartMinute(null);
      return;
    }

    // Clicking a later contiguous slot stretches or trims the current booking range
    if (startMinute !== null && slotMin > startMinute && canExtendTo(slotMin)) {
      const proposedDuration = slotMin - startMinute + 30;
      if (proposedDuration >= 60) {
        setDurationMinutes(proposedDuration);
        return;
      }
    }

    // Otherwise start fresh at slotMin if at least 60 minutes are free
    const maxFromHere = getMaxAvailableDuration(slotMin);
    if (maxFromHere >= 60) {
      setStartMinute(slotMin);
      setDurationMinutes((prev) => Math.min(Math.max(prev, 60), maxFromHere));
    }
  };

  const handleChangeDuration = (nextDuration: number) => {
    const clamped = Math.max(60, Math.min(360, nextDuration));
    if (startMinute !== null && clamped > maxAvailableDuration) return;
    setErrorMsg('');
    setDurationMinutes(clamped);
  };

  const totalAmount = useMemo(() => {
    if (!activePitch || startMinute === null || durationMinutes < 60) return 0;
    return calculateMinuteRangeTotal(
      activePitch,
      selectedDate,
      startMinute,
      durationMinutes,
      venue.floodlight_start_hour
    );
  }, [activePitch, selectedDate, startMinute, durationMinutes, venue.floodlight_start_hour]);

  const suggestedAdvance = useMemo(
    () => calculateSuggestedAdvance(totalAmount, venue),
    [totalAmount, venue]
  );

  const upiAmountToShow =
    paymentMethod === 'upi_cash' && suggestedAdvance > 0 ? suggestedAdvance : totalAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePitch || startMinute === null || durationMinutes < 60) {
      setErrorMsg('Select a kickoff time and duration first');
      return;
    }

    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (customerName.trim().length < 2) {
      setErrorMsg('Enter captain or player name');
      return;
    }
    if (cleanPhone.length < 10) {
      setErrorMsg('Enter a valid 10-digit WhatsApp number');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const created = await createPublicBooking({
        pitchId: activePitch.id,
        bookingDate: selectedDate,
        startMinute,
        durationMinutes,
        teamName,
        customerName,
        customerPhone: cleanPhone,
        paymentMethod,
        upiUtr,
        customerNotes,
      });

      setReceipt({
        data: created,
        teamName: teamName.trim(),
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        upiUtr: upiUtr.trim(),
      });
      setStartMinute(null);
      setUpiUtr('');
      setCustomerNotes('');
      onBookingCreated(created, cleanPhone);
    } catch (err) {
      setErrorMsg(mapBookingError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!activePitch) {
    return (
      <section id="book" className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <div className="rounded-xl border border-white/[0.08] bg-[#17181b] p-8 text-center text-sm text-[#a1a3a8]">
          No active turf pitches available right now. Contact the arena on WhatsApp.
        </div>
      </section>
    );
  }

  return (
    <section id="book" className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#ededee]">
            Live pitch schedule
          </h2>
          <p className="mt-1.5 text-sm text-[#a1a3a8]">
            Book any kickoff in 30-minute steps — 1 hr, 1.5 hrs for two matches, or 2.5 hrs like 6:00 AM – 8:30 AM.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#a1a3a8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2bb673]" />
            Open
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d99b38]" />
            Held
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#555860]" />
            Booked
          </span>
        </div>
      </div>

      {receipt && (
        <BookingReceiptCard
          venue={venue}
          receipt={receipt}
          onBookAnother={() => setReceipt(null)}
        />
      )}

      <MatchSplitBar totalAmount={totalAmount} fallbackHourlyRate={activePitch.night_price} />

      <PitchSelector
        pitches={pitches}
        activePitchId={activePitch.id}
        onSelect={handlePitchChange}
      />

      <DateStrip
        dateOptions={dateOptions}
        selectedDate={selectedDate}
        onSelectDate={handleDateChange}
      />

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 min-w-0">
          <SlotGrid
            venue={venue}
            pitch={activePitch}
            selectedDate={selectedDate}
            slotMinutes={slotMinutes}
            startMinute={startMinute}
            durationMinutes={durationMinutes}
            maxAvailableDuration={maxAvailableDuration}
            reservationByMinute={reservationByMinute}
            isSlotPast={isSlotPast}
            canStartAt={canStartAt}
            canExtendTo={canExtendTo}
            loading={loadingSlots}
            onSelectSlot={handleSelectSlot}
            onChangeDuration={handleChangeDuration}
            onClearSelection={() => setStartMinute(null)}
          />
        </div>

        <div id="checkout-panel" className="lg:col-span-5 min-w-0 lg:sticky lg:top-16">
          <CheckoutForm
            venue={venue}
            selectedDate={selectedDate}
            startMinute={startMinute}
            durationMinutes={durationMinutes}
            totalAmount={totalAmount}
            upiAmountToShow={upiAmountToShow}
            teamName={teamName}
            customerName={customerName}
            customerPhone={customerPhone}
            customerNotes={customerNotes}
            paymentMethod={paymentMethod}
            upiUtr={upiUtr}
            submitting={submitting}
            errorMsg={errorMsg}
            onTeamNameChange={setTeamName}
            onNameChange={setCustomerName}
            onPhoneChange={setCustomerPhone}
            onNotesChange={setCustomerNotes}
            onPaymentMethodChange={setPaymentMethod}
            onUtrChange={setUpiUtr}
            onSubmit={handleSubmit}
          />
        </div>
      </div>

      {/* Mobile Sticky Quick Checkout Jump Bar when slot(s) selected */}
      {startMinute !== null && !receipt && (
        <div className="lg:hidden fixed bottom-[64px] inset-x-3 z-30">
          <a
            href="#checkout-panel"
            className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.14] bg-[#17181b]/95 backdrop-blur-md px-4 py-3 shadow-lg"
          >
            <div className="min-w-0">
              <p className="font-mono-num text-xs font-medium text-[#ededee] truncate">
                {formatMinuteRange(startMinute, durationMinutes)}
              </p>
              <p className="font-mono-num text-xs text-[#2bb673]">
                {formatINR(totalAmount)} · {formatDurationLabel(durationMinutes)}
              </p>
            </div>
            <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#2bb673] px-3 text-xs font-medium text-[#111214]">
              <span>Checkout</span>
              <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />
            </span>
          </a>
        </div>
      )}
    </section>
  );
}
