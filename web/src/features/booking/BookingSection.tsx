import { useEffect, useMemo, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import {
  addDaysToDateStr,
  calculateRangeTotal,
  calculateSuggestedAdvance,
  formatINR,
  formatSlotRange,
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
  quickSelect: { dateStr: string; hour: number; nonce: number } | null;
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
  const [selectedHours, setSelectedHours] = useState<number[]>([]);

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
  const { reservationByHour, loading: loadingSlots } = useSlotAvailability(
    activePitch?.id,
    selectedDate
  );

  // Support 1-tap quick slot jump from Hero
  useEffect(() => {
    if (!quickSelect) return;
    setSelectedDate(quickSelect.dateStr);
    setSelectedHours([quickSelect.hour]);
    setErrorMsg('');
  }, [quickSelect]);

  const handleDateChange = (dateStr: string) => {
    setSelectedDate(dateStr);
    setSelectedHours([]);
    setErrorMsg('');
  };

  const handlePitchChange = (pitchId: string) => {
    setSelectedPitchId(pitchId);
    setSelectedHours([]);
    setErrorMsg('');
  };

  const hours = useMemo(() => {
    const list: number[] = [];
    for (let h = venue.open_hour; h < venue.close_hour; h++) list.push(h);
    return list;
  }, [venue.open_hour, venue.close_hour]);

  const isSlotPast = (hour: number) => {
    const liveIst = getIstNow();
    return selectedDate === liveIst.dateStr && hour <= liveIst.hour;
  };

  const handleToggleHour = (hour: number) => {
    if (reservationByHour.has(hour) || isSlotPast(hour)) return;
    setErrorMsg('');

    setSelectedHours((prev) => {
      if (prev.includes(hour)) {
        const sorted = [...prev].sort((a, b) => a - b);
        if (hour === sorted[0]) return sorted.slice(1);
        if (hour === sorted[sorted.length - 1]) return sorted.slice(0, -1);
        return [hour];
      }
      if (prev.length === 0) return [hour];

      const sorted = [...prev].sort((a, b) => a - b);
      const min = sorted[0];
      const max = sorted[sorted.length - 1];
      if ((hour === min - 1 || hour === max + 1) && prev.length < 6) {
        return [...sorted, hour].sort((a, b) => a - b);
      }
      return [hour];
    });
  };

  const startHour = selectedHours.length > 0 ? Math.min(...selectedHours) : null;
  const durationHours = selectedHours.length;

  const totalAmount = useMemo(() => {
    if (!activePitch || startHour === null || durationHours === 0) return 0;
    return calculateRangeTotal(
      activePitch,
      selectedDate,
      startHour,
      durationHours,
      venue.floodlight_start_hour
    );
  }, [activePitch, selectedDate, startHour, durationHours, venue.floodlight_start_hour]);

  const suggestedAdvance = useMemo(
    () => calculateSuggestedAdvance(totalAmount, venue),
    [totalAmount, venue]
  );

  const upiAmountToShow =
    paymentMethod === 'upi_cash' && suggestedAdvance > 0 ? suggestedAdvance : totalAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePitch || startHour === null || durationHours === 0) {
      setErrorMsg('Select one or more consecutive time slots first');
      return;
    }

    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (customerName.trim().length < 2) {
      setErrorMsg('Enter your full name');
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
        startHour,
        durationHours,
        customerName,
        customerPhone: cleanPhone,
        paymentMethod,
        upiUtr,
        customerNotes,
      });

      setReceipt({
        data: created,
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        upiUtr: upiUtr.trim(),
      });
      setSelectedHours([]);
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
            Select consecutive open slots for 1 to 6 hours. Availability updates in real time.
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
            hours={hours}
            selectedHours={selectedHours}
            reservationByHour={reservationByHour}
            isSlotPast={isSlotPast}
            loading={loadingSlots}
            onToggleHour={handleToggleHour}
          />
        </div>

        <div id="checkout-panel" className="lg:col-span-5 min-w-0 lg:sticky lg:top-16">
          <CheckoutForm
            venue={venue}
            selectedDate={selectedDate}
            startHour={startHour}
            durationHours={durationHours}
            totalAmount={totalAmount}
            upiAmountToShow={upiAmountToShow}
            customerName={customerName}
            customerPhone={customerPhone}
            customerNotes={customerNotes}
            paymentMethod={paymentMethod}
            upiUtr={upiUtr}
            submitting={submitting}
            errorMsg={errorMsg}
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
      {startHour !== null && !receipt && (
        <div className="lg:hidden fixed bottom-[64px] inset-x-3 z-30">
          <a
            href="#checkout-panel"
            className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.14] bg-[#17181b]/95 backdrop-blur-md px-4 py-3 shadow-lg"
          >
            <div className="min-w-0">
              <p className="font-mono-num text-xs font-medium text-[#ededee] truncate">
                {formatSlotRange(startHour, durationHours)}
              </p>
              <p className="font-mono-num text-xs text-[#2bb673]">
                {formatINR(totalAmount)} · {durationHours} {durationHours === 1 ? 'hr' : 'hrs'}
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
