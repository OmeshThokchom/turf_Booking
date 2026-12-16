import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  MessageCircle,
  Moon,
  Sun,
  User,
  Wallet,
} from 'lucide-react';
import {
  addDaysToDateStr,
  buildCustomerToTurfWhatsAppMessage,
  buildWhatsAppUrl,
  calculateRangeTotal,
  calculateSuggestedAdvance,
  formatDisplayDate,
  formatHour,
  formatINR,
  formatPaymentMethodLabel,
  formatShortDay,
  formatSlotRange,
  getHourlyPrice,
  getIstNow,
  isWeekendDateStr,
  type PaymentMethod,
  type Pitch,
  type PublicBookingReceipt,
  type SlotReservation,
  type VenueSettings,
} from '@shared';
import { supabase } from '../lib/supabase';
import { UpiQrCard } from './UpiQrCard';

interface BookingSectionProps {
  venue: VenueSettings;
  pitches: Pitch[];
  onBookingCreated: (receipt: PublicBookingReceipt, phone: string) => void;
}

const ERROR_MESSAGES: Record<string, string> = {
  SLOT_ALREADY_TAKEN: 'Sorry! One of your selected slots was just booked by someone else. Please pick another slot.',
  SLOT_IN_PAST: 'That time slot has already passed. Please select an upcoming hour.',
  DATE_IN_PAST: 'Cannot book a past date.',
  DATE_OUTSIDE_WINDOW: 'Selected date is beyond the allowed advance booking window.',
  INVALID_PHONE: 'Please enter a valid 10-digit WhatsApp mobile number.',
  NAME_REQUIRED: 'Please enter your name.',
  CASH_BOOKING_DISABLED: 'Cash booking is currently disabled. Please pay via UPI.',
};

function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  for (const [code, text] of Object.entries(ERROR_MESSAGES)) {
    if (msg.includes(code)) return text;
  }
  return msg || 'Could not complete booking. Please try again.';
}

export function BookingSection({ venue, pitches, onBookingCreated }: BookingSectionProps) {
  const istNow = useMemo(() => getIstNow(), []);
  const dateOptions = useMemo(() => {
    const count = Math.min(Math.max(venue.booking_window_days, 7), 21);
    return Array.from({ length: count }, (_, idx) => addDaysToDateStr(istNow.dateStr, idx));
  }, [istNow.dateStr, venue.booking_window_days]);

  const [selectedPitchId, setSelectedPitchId] = useState<string>(pitches[0]?.id ?? '');
  const [selectedDate, setSelectedDate] = useState<string>(istNow.dateStr);
  const [reservations, setReservations] = useState<SlotReservation[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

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

  const [receipt, setReceipt] = useState<{
    data: PublicBookingReceipt;
    customerName: string;
    customerPhone: string;
    upiUtr: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!selectedPitchId && pitches.length > 0) {
      setSelectedPitchId(pitches[0].id);
    }
  }, [pitches, selectedPitchId]);

  const activePitch = pitches.find((p) => p.id === selectedPitchId) ?? pitches[0];

  // Fetch reservations + subscribe to Supabase Realtime
  useEffect(() => {
    if (!activePitch) return;
    let mounted = true;

    const loadSlots = async () => {
      setLoadingSlots(true);
      const { data, error } = await supabase
        .from('slot_reservations')
        .select('*')
        .eq('pitch_id', activePitch.id)
        .eq('slot_date', selectedDate);

      if (mounted) {
        if (!error && data) {
          setReservations(data as SlotReservation[]);
        }
        setLoadingSlots(false);
      }
    };

    loadSlots();
    setSelectedHours([]);
    setErrorMsg('');

    const channel = supabase
      .channel(`slots-${activePitch.id}-${selectedDate}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'slot_reservations',
          filter: `pitch_id=eq.${activePitch.id}`,
        },
        () => {
          loadSlots();
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [activePitch?.id, selectedDate]);

  const hours = useMemo(() => {
    const arr: number[] = [];
    for (let h = venue.open_hour; h < venue.close_hour; h++) {
      arr.push(h);
    }
    return arr;
  }, [venue.open_hour, venue.close_hour]);

  const reservationByHour = useMemo(() => {
    const map = new Map<number, SlotReservation>();
    for (const r of reservations) {
      map.set(r.slot_hour, r);
    }
    return map;
  }, [reservations]);

  const isSlotPast = (hour: number) => {
    const liveIst = getIstNow();
    return selectedDate === liveIst.dateStr && hour <= liveIst.hour;
  };

  const handleToggleHour = (hour: number) => {
    if (reservationByHour.has(hour) || isSlotPast(hour)) return;
    setErrorMsg('');

    setSelectedHours((prev) => {
      if (prev.includes(hour)) {
        // Only allow removing from either end so selection stays contiguous
        const sorted = [...prev].sort((a, b) => a - b);
        if (hour === sorted[0]) return sorted.slice(1);
        if (hour === sorted[sorted.length - 1]) return sorted.slice(0, -1);
        return [hour];
      }

      if (prev.length === 0) return [hour];

      const sorted = [...prev].sort((a, b) => a - b);
      const min = sorted[0];
      const max = sorted[sorted.length - 1];

      // Adjacent slot extends range (up to 6 hours)
      if ((hour === min - 1 || hour === max + 1) && prev.length < 6) {
        return [...sorted, hour].sort((a, b) => a - b);
      }

      // Non-adjacent tap starts a fresh single-hour selection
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

  const handleSubmitBooking = async (e: React.FormEvent) => {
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
      const { data, error } = await supabase.rpc('create_public_booking', {
        p_pitch_id: activePitch.id,
        p_booking_date: selectedDate,
        p_start_hour: startHour,
        p_duration_hours: durationHours,
        p_customer_name: customerName.trim(),
        p_customer_phone: cleanPhone,
        p_payment_method: paymentMethod,
        p_upi_utr: upiUtr.trim(),
        p_customer_notes: customerNotes.trim(),
      });

      if (error) throw error;

      const created = data as PublicBookingReceipt;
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
      setErrorMsg(friendlyError(err));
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

  const isWeekend = isWeekendDateStr(selectedDate);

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

      {/* Confirmation Receipt Card */}
      {receipt && (
        <div className="mb-8 rounded-3xl border border-emerald-400/40 bg-gradient-to-b from-emerald-950/70 to-zinc-950 p-6 sm:p-8 shadow-2xl shadow-emerald-950/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  {receipt.data.status === 'confirmed'
                    ? 'Booking Confirmed'
                    : 'Slot Locked · Pending Verification'}
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Booking ID: {receipt.data.booking_code}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 mt-0.5">
                  {receipt.data.pitch_name} · {formatDisplayDate(receipt.data.booking_date)} ·{' '}
                  {formatSlotRange(receipt.data.start_hour, receipt.data.duration_hours)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(receipt.data.booking_code);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 1800);
                } catch {}
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
            >
              {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode ? 'Copied ID' : 'Copy Booking ID'}</span>
            </button>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-12 items-start">
            <div className="lg:col-span-6 space-y-3">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
                  <p className="text-xs text-zinc-400">Player</p>
                  <p className="font-semibold text-white mt-0.5">{receipt.customerName}</p>
                  <p className="text-xs text-zinc-400">{receipt.customerPhone}</p>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
                  <p className="text-xs text-zinc-400">Total Amount</p>
                  <p className="font-bold text-emerald-300 text-lg mt-0.5">
                    {formatINR(receipt.data.total_amount)}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {formatPaymentMethodLabel(receipt.data.payment_method)}
                  </p>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl(
                  venue.whatsapp_number,
                  buildCustomerToTurfWhatsAppMessage({
                    venue,
                    bookingCode: receipt.data.booking_code,
                    pitchName: receipt.data.pitch_name,
                    bookingDate: receipt.data.booking_date,
                    startHour: receipt.data.start_hour,
                    durationHours: receipt.data.duration_hours,
                    customerName: receipt.customerName,
                    customerPhone: receipt.customerPhone,
                    totalAmount: receipt.data.total_amount,
                    paymentMethod: receipt.data.payment_method,
                    upiUtr: receipt.upiUtr,
                  })
                )}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] hover:bg-[#22c55e] px-5 py-3.5 text-sm sm:text-base font-bold text-zinc-950 transition shadow-lg shadow-emerald-500/20"
              >
                <MessageCircle className="w-5 h-5" />
                <span>
                  {receipt.data.payment_method === 'cash'
                    ? 'Confirm Booking on WhatsApp'
                    : 'Share Booking & UPI Screenshot on WhatsApp'}
                </span>
              </a>

              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="w-full rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 py-2.5 text-xs font-medium text-zinc-300 transition cursor-pointer"
              >
                Book Another Slot
              </button>
            </div>

            {receipt.data.payment_method !== 'cash' && (
              <div className="lg:col-span-6">
                <UpiQrCard
                  upiId={venue.upi_id}
                  payeeName={venue.upi_payee_name}
                  amount={
                    receipt.data.payment_method === 'upi_cash' && suggestedAdvance > 0
                      ? calculateSuggestedAdvance(receipt.data.total_amount, venue)
                      : receipt.data.total_amount
                  }
                  note={`ILSA ${receipt.data.booking_code}`}
                  label={
                    receipt.data.payment_method === 'upi_cash'
                      ? `Pay ${venue.advance_percent}% Advance via UPI`
                      : 'Pay Full Amount via UPI'
                  }
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pitch Selector */}
      {pitches.length > 1 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pitches.map((pitch) => {
            const active = pitch.id === activePitch.id;
            return (
              <button
                key={pitch.id}
                type="button"
                onClick={() => setSelectedPitchId(pitch.id)}
                className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
                  active
                    ? 'border-emerald-400 bg-emerald-500/15 shadow-lg shadow-emerald-500/10'
                    : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display font-bold text-white">{pitch.name}</p>
                  <span className="rounded-full bg-black/40 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                    {pitch.size_label}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-zinc-400">
                  Day {formatINR(pitch.day_price)}/hr · Night {formatINR(pitch.night_price)}/hr
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Date Strip */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span>Select Date</span>
          </div>
          {isWeekend && (
            <span className="rounded-full bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              Weekend Rates Apply
            </span>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {dateOptions.map((dateStr, idx) => {
            const { weekday, day, month } = formatShortDay(dateStr);
            const active = dateStr === selectedDate;
            const wknd = isWeekendDateStr(dateStr);
            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDate(dateStr)}
                className={`flex min-w-[74px] flex-col items-center rounded-2xl border px-3 py-2.5 transition shrink-0 cursor-pointer ${
                  active
                    ? 'border-emerald-400 bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/25'
                    : 'border-white/10 bg-white/[0.03] text-zinc-200 hover:border-white/25 hover:bg-white/[0.06]'
                }`}
              >
                <span className={`text-[10px] font-semibold uppercase ${active ? 'text-zinc-900' : wknd ? 'text-amber-300' : 'text-zinc-400'}`}>
                  {idx === 0 ? 'Today' : idx === 1 ? 'Tmrw' : weekday}
                </span>
                <span className="font-display text-xl font-bold leading-tight">{day}</span>
                <span className={`text-[10px] ${active ? 'text-zinc-900/80' : 'text-zinc-400'}`}>
                  {month}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Slot Grid + Checkout Panel */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Slot Grid */}
        <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-white/[0.02] p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-white">{activePitch.name}</h3>
              <p className="text-xs text-zinc-400">
                {formatDisplayDate(selectedDate)} · {activePitch.size_label}
              </p>
            </div>
            {loadingSlots && <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {hours.map((hour) => {
              const res = reservationByHour.get(hour);
              const past = isSlotPast(hour);
              const selected = selectedHours.includes(hour);
              const isNight = hour >= venue.floodlight_start_hour;
              const price = getHourlyPrice(activePitch, selectedDate, hour, venue.floodlight_start_hour);

              const disabled = Boolean(res) || past;

              let statusText = formatINR(price);
              let styleClass =
                'border-emerald-500/25 bg-emerald-950/20 hover:border-emerald-400 hover:bg-emerald-500/15 text-white cursor-pointer';

              if (past) {
                statusText = 'Elapsed';
                styleClass = 'border-white/5 bg-zinc-900/50 text-zinc-600 cursor-not-allowed';
              } else if (res?.reservation_type === 'pending') {
                statusText = 'On Hold';
                styleClass =
                  'border-amber-500/30 bg-amber-950/25 text-amber-300/80 cursor-not-allowed';
              } else if (res?.reservation_type === 'confirmed') {
                statusText = 'Booked';
                styleClass = 'border-white/10 bg-zinc-900/90 text-zinc-500 cursor-not-allowed';
              } else if (res?.reservation_type === 'blocked') {
                statusText = res.block_reason ? 'Reserved' : 'Blocked';
                styleClass = 'border-white/10 bg-zinc-900/90 text-zinc-500 cursor-not-allowed';
              } else if (selected) {
                styleClass =
                  'border-emerald-300 bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-500/25 cursor-pointer';
              }

              return (
                <button
                  key={hour}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleToggleHour(hour)}
                  className={`flex flex-col items-start justify-between rounded-2xl border p-3 text-left transition ${styleClass}`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="text-xs sm:text-sm font-bold tracking-tight">
                      {formatHour(hour)}
                    </span>
                    {!disabled &&
                      (isNight ? (
                        <Moon className={`w-3.5 h-3.5 ${selected ? 'text-zinc-900' : 'text-indigo-300'}`} />
                      ) : (
                        <Sun className={`w-3.5 h-3.5 ${selected ? 'text-zinc-900' : 'text-amber-300'}`} />
                      ))}
                  </div>
                  <div className="mt-2 flex w-full items-center justify-between text-[11px]">
                    <span className={selected ? 'font-bold text-zinc-950' : disabled ? '' : 'font-semibold text-emerald-300'}>
                      {statusText}
                    </span>
                    {!disabled && (
                      <span className={`text-[10px] ${selected ? 'text-zinc-900/80' : 'text-zinc-400'}`}>
                        {isNight ? 'Lights' : 'Day'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Checkout Form */}
        <form
          onSubmit={handleSubmitBooking}
          className="lg:col-span-5 rounded-3xl border border-white/10 bg-zinc-950/90 p-5 sm:p-6 space-y-5 lg:sticky lg:top-20"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-white">Booking Summary</h3>
              <p className="text-xs text-zinc-400">Lock your slot instantly</p>
            </div>
            {durationHours > 0 && (
              <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-bold text-emerald-300">
                {durationHours} {durationHours === 1 ? 'Hour' : 'Hours'}
              </span>
            )}
          </div>

          {startHour === null ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
              <Clock className="w-7 h-7 text-emerald-400/70 mx-auto mb-2" />
              <p className="text-sm font-semibold text-zinc-200">No time slot selected yet</p>
              <p className="text-xs text-zinc-400 mt-1">
                Tap an available green slot on the left to begin. Tap adjacent slots for 2+ hours.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Date</span>
                <span className="font-semibold text-white">{formatDisplayDate(selectedDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Time</span>
                <span className="font-semibold text-emerald-300">
                  {formatSlotRange(startHour, durationHours)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 mt-2 text-base">
                <span className="font-semibold text-white">Total Payable</span>
                <span className="font-display font-bold text-emerald-300 text-lg">
                  {formatINR(totalAmount)}
                </span>
              </div>
            </div>
          )}

          {/* Player Info */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Player / Team Captain Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Sanatomba Singh"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/50 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                WhatsApp Mobile Number *
              </label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-xl border border-r-0 border-white/15 bg-white/5 px-3 text-sm text-zinc-400">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  inputMode="numeric"
                  placeholder="10-digit WhatsApp number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-r-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 7v7 friendly match, need bibs/football"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Payment Mode */}
          <div className="space-y-3">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
              <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Payment Mode (Manual UPI or Cash)</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {venue.allow_cash_booking && venue.advance_percent > 0 && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('upi_cash')}
                  className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                    paymentMethod === 'upi_cash'
                      ? 'border-emerald-400 bg-emerald-500/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25'
                  }`}
                >
                  <p className="text-xs font-bold">UPI Advance</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5">+ Cash at turf</p>
                </button>
              )}

              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                  paymentMethod === 'upi'
                    ? 'border-emerald-400 bg-emerald-500/15 text-white'
                    : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25'
                }`}
              >
                <p className="text-xs font-bold">Full UPI</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">GPay / PhonePe</p>
              </button>

              {venue.allow_cash_booking && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                    paymentMethod === 'cash'
                      ? 'border-emerald-400 bg-emerald-500/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25'
                  }`}
                >
                  <p className="text-xs font-bold">Cash at Turf</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5">Pay on arrival</p>
                </button>
              )}
            </div>

            {paymentMethod !== 'cash' && totalAmount > 0 && (
              <div className="space-y-3">
                <UpiQrCard
                  upiId={venue.upi_id}
                  payeeName={venue.upi_payee_name}
                  amount={upiAmountToShow}
                  note={`ILSA ${selectedDate} ${startHour !== null ? formatHour(startHour) : ''}`}
                  label={
                    paymentMethod === 'upi_cash'
                      ? `Advance UPI (${venue.advance_percent}%) · Balance Cash at Turf`
                      : 'Full UPI Payment'
                  }
                />

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    UPI UTR / Transaction Ref (Optional — or share screenshot on WhatsApp)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 435120987654"
                    value={upiUtr}
                    onChange={(e) => setUpiUtr(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-950/40 p-3 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || startHour === null}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 px-5 py-3.5 text-sm sm:text-base font-bold text-zinc-950 transition shadow-lg shadow-emerald-500/20 cursor-pointer disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Locking Your Slot...</span>
              </>
            ) : (
              <span>
                {startHour === null
                  ? 'Select a Slot to Book'
                  : `Confirm Booking · ${formatINR(totalAmount)}`}
              </span>
            )}
          </button>

          <p className="text-[11px] text-zinc-500 text-center leading-relaxed">
            {venue.cancellation_policy}
          </p>
        </form>
      </div>
    </section>
  );
}
