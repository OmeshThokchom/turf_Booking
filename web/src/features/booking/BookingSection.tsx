import { useEffect, useMemo, useState } from 'react';
import {
  addDaysToDateStr,
  calculateRangeTotal,
  calculateSuggestedAdvance,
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

interface BookingSectionProps {
  venue: VenueSettings;
  pitches: Pitch[];
  onBookingCreated: (receipt: PublicBookingReceipt, phone: string) => void;
}

export function BookingSection({ venue, pitches, onBookingCreated }: BookingSectionProps) {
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

  useEffect(() => {
    setSelectedHours([]);
    setErrorMsg('');
  }, [activePitch?.id, selectedDate]);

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
      setErrorMsg('Please tap one or more consecutive time slots first.');
      return;
    }

    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (cleanPhone.length < 10) {
      setErrorMsg('Please enter a valid 10-digit WhatsApp number.');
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
      <section id="book" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center text-zinc-400">
          No active turf pitches available right now. Please contact us on WhatsApp.
        </div>
      </section>
    );
  }

  return (
    <section id="book" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Live Slot Booking
          </span>
          <h2 className="mt-1 font-display text-2xl sm:text-4xl font-bold text-white">
            Pick Your Date & Kickoff Time
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Tap consecutive slots to book 1 to 6 hours. Real-time availability synced with the turf counter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-emerald-500/20 border border-emerald-400/50" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-emerald-400" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-amber-500/25 border border-amber-400/50" />
            On Hold
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-zinc-800 border border-white/10" />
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

      <PitchSelector
        pitches={pitches}
        activePitchId={activePitch.id}
        onSelect={setSelectedPitchId}
      />

      <DateStrip
        dateOptions={dateOptions}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      <div className="grid gap-6 lg:grid-cols-12 items-start">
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
    </section>
  );
}
