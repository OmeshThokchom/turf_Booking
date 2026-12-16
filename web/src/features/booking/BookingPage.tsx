import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import {
  addDaysToDateStr,
  calculateMinuteRangeTotal,
  calculateSuggestedAdvance,
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteOfDay,
  formatMinuteRange,
  getIstNow,
  type PaymentMethod,
  type Pitch,
  type PublicBookingReceipt,
  type VenueSettings,
} from '@shared';
import { useSlotAvailability } from '../../hooks/useSlotAvailability';
import { createPublicBooking, mapBookingError } from '../../services/bookingService';
import { UpiQrCard } from '../../components/ui/UpiQrCard';
import { PitchSelector } from './PitchSelector';
import { DateStrip } from './DateStrip';
import { SlotGrid } from './SlotGrid';
import { MatchSplitBar } from './MatchSplitBar';
import { BookingReceiptCard, type ReceiptViewState } from './BookingReceiptCard';
import { BookingStepper, type BookingStep } from './BookingStepper';
import { BookingItineraryCard } from './BookingItineraryCard';

export interface BookingPreset {
  dateStr?: string;
  startMinute?: number;
  durationMinutes?: number;
  pitchId?: string;
  nonce: number;
}

interface BookingPageProps {
  venue: VenueSettings;
  pitches: Pitch[];
  preset: BookingPreset | null;
  onBackToArena: () => void;
  onBookingCreated: (receipt: PublicBookingReceipt, phone: string) => void;
}

export function BookingPage({
  venue,
  pitches,
  preset,
  onBackToArena,
  onBookingCreated,
}: BookingPageProps) {
  const istNow = useMemo(() => getIstNow(), []);
  const dateOptions = useMemo(() => {
    const count = Math.min(Math.max(venue.booking_window_days, 7), 21);
    return Array.from({ length: count }, (_, idx) => addDaysToDateStr(istNow.dateStr, idx));
  }, [istNow.dateStr, venue.booking_window_days]);

  const [step, setStep] = useState<BookingStep>(1);
  const [maxCompletedStep, setMaxCompletedStep] = useState<number>(0);

  const [selectedPitchId, setSelectedPitchId] = useState<string>(
    preset?.pitchId || pitches[0]?.id || ''
  );
  const [selectedDate, setSelectedDate] = useState<string>(preset?.dateStr || istNow.dateStr);
  const [startMinute, setStartMinute] = useState<number | null>(
    typeof preset?.startMinute === 'number' ? preset.startMinute : null
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(preset?.durationMinutes || 60);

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

  // Apply fresh launcher/hero preset when navigating into /book
  useEffect(() => {
    if (!preset) return;
    if (preset.pitchId) setSelectedPitchId(preset.pitchId);
    if (preset.dateStr) setSelectedDate(preset.dateStr);
    if (typeof preset.startMinute === 'number') setStartMinute(preset.startMinute);
    if (typeof preset.durationMinutes === 'number') setDurationMinutes(preset.durationMinutes);
    setStep(1);
    setReceipt(null);
    setErrorMsg('');
  }, [preset]);

  const activePitch = pitches.find((p) => p.id === selectedPitchId) ?? pitches[0];
  const { reservationByMinute, loading: loadingSlots } = useSlotAvailability(
    activePitch?.id,
    selectedDate
  );

  const openMinute = venue.open_hour * 60;
  const closeMinute = venue.close_hour * 60;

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

    if (startMinute === slotMin) {
      setStartMinute(null);
      return;
    }

    if (startMinute !== null && slotMin > startMinute && canExtendTo(slotMin)) {
      const proposedDuration = slotMin - startMinute + 30;
      if (proposedDuration >= 60) {
        setDurationMinutes(proposedDuration);
        return;
      }
    }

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

  const goToStep = (next: BookingStep) => {
    setErrorMsg('');
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContinueFromStep1 = () => {
    if (startMinute === null || durationMinutes < 60) {
      setErrorMsg('Tap an open kickoff time on the schedule to continue');
      return;
    }
    setMaxCompletedStep((prev) => Math.max(prev, 1));
    goToStep(2);
  };

  const handleContinueFromStep2 = () => {
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (customerName.trim().length < 2) {
      setErrorMsg('Enter captain or contact name');
      return;
    }
    if (cleanPhone.length < 10) {
      setErrorMsg('Enter a valid 10-digit WhatsApp contact number');
      return;
    }
    setMaxCompletedStep((prev) => Math.max(prev, 2));
    goToStep(3);
  };

  const handleConfirmBooking = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activePitch || startMinute === null || durationMinutes < 60) {
      setErrorMsg('Please select a valid kickoff time first');
      goToStep(1);
      return;
    }

    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (customerName.trim().length < 2 || cleanPhone.length < 10) {
      setErrorMsg('Check your captain name and 10-digit WhatsApp number');
      goToStep(2);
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
      setMaxCompletedStep(4);
      onBookingCreated(created, cleanPhone);
      goToStep(4);
    } catch (err) {
      setErrorMsg(mapBookingError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartAnother = () => {
    setReceipt(null);
    setStartMinute(null);
    setMaxCompletedStep(0);
    goToStep(1);
  };

  if (!activePitch) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
        <div className="rounded-xl border border-white/[0.08] bg-[#17181b] p-8 text-center text-sm text-[#a1a3a8]">
          No active turf pitches available right now. Contact the arena on WhatsApp.
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-5 pb-32 md:pb-16">
      {/* Top Booking Bar + Flight-Style Stepper */}
      <div className="mb-6 rounded-2xl border border-white/[0.08] bg-[#17181b] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (step === 1 || step === 4) onBackToArena();
              else goToStep((step - 1) as BookingStep);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a1a3a8] hover:text-[#ededee] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>
              {step === 1 || step === 4
                ? `Back to ${venue.short_name}`
                : step === 2
                  ? 'Back to slot selection'
                  : 'Back to team details'}
            </span>
          </button>

          <span className="font-mono-num text-xs text-[#7c7f87]">
            Step {step} of 4
          </span>
        </div>

        <BookingStepper
          currentStep={step}
          maxCompletedStep={maxCompletedStep}
          onJumpToStep={goToStep}
        />
      </div>

      {/* STEP 4: Confirmed Boarding Pass Ticket */}
      {step === 4 && receipt ? (
        <div className="max-w-4xl mx-auto enter-rise space-y-4">
          <div className="mb-2">
            <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#ededee]">
              Your pitch slot is locked
            </h1>
            <p className="mt-1 text-sm text-[#a1a3a8]">
              Send your booking pass on WhatsApp to confirm with {venue.short_name} instantly.
            </p>
          </div>

          <BookingReceiptCard
            venue={venue}
            receipt={receipt}
            onBookAnother={handleStartAnother}
          />

          <div className="flex justify-center">
            <button
              type="button"
              onClick={onBackToArena}
              className="h-10 rounded-lg border border-white/[0.1] bg-[#17181b] hover:bg-[#202226] px-5 text-xs font-medium text-[#ededee] transition-colors cursor-pointer"
            >
              Return to {venue.name} home
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Main Step Workspace */}
          <div className="lg:col-span-8 min-w-0 enter-rise" key={step}>
            {/* STEP 1: Pitch, Date, Duration & Kickoff */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-[#ededee]">
                      Select kickoff & duration
                    </h1>
                    <p className="mt-1 text-xs sm:text-sm text-[#a1a3a8]">
                      Choose your match date, pick 1 to 6 hours in 30-min steps, and tap kickoff.
                    </p>
                  </div>
                  <div className="flex items-center gap-3.5 text-xs text-[#a1a3a8] shrink-0">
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

                <PitchSelector
                  pitches={pitches}
                  activePitchId={activePitch.id}
                  onSelect={(id) => {
                    setSelectedPitchId(id);
                    setStartMinute(null);
                    setErrorMsg('');
                  }}
                />

                <DateStrip
                  dateOptions={dateOptions}
                  selectedDate={selectedDate}
                  onSelectDate={(d) => {
                    setSelectedDate(d);
                    setStartMinute(null);
                    setErrorMsg('');
                  }}
                />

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

                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-lg border border-[#e5484d]/30 bg-[#e5484d]/10 p-3 text-xs text-[#f3a6a8]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#e5484d]" strokeWidth={1.5} />
                    <span>{errorMsg}</span>
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: Team Name & Captain Contact */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-[#ededee]">
                    Team & captain details
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm text-[#a1a3a8]">
                    Tell us which squad is playing and where we should send your WhatsApp pass.
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleContinueFromStep2();
                  }}
                  className="rounded-2xl border border-white/[0.08] bg-[#17181b] p-5 sm:p-6 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="step-team-name"
                      className="block text-xs text-[#a1a3a8] mb-1.5"
                    >
                      Team or club name
                    </label>
                    <input
                      id="step-team-name"
                      type="text"
                      placeholder="Mayang Imphal FC (optional)"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      className="w-full h-11 rounded-lg border border-white/[0.1] bg-[#111214] px-3.5 text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="step-captain-name"
                        className="block text-xs text-[#a1a3a8] mb-1.5"
                      >
                        Captain / contact name
                      </label>
                      <input
                        id="step-captain-name"
                        type="text"
                        required
                        placeholder="Sanatomba Singh"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full h-11 rounded-lg border border-white/[0.1] bg-[#111214] px-3.5 text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="step-whatsapp"
                        className="block text-xs text-[#a1a3a8] mb-1.5"
                      >
                        WhatsApp contact number
                      </label>
                      <div className="flex">
                        <span className="inline-flex h-11 items-center rounded-l-lg border border-r-0 border-white/[0.1] bg-[#202226] px-3 font-mono-num text-xs text-[#a1a3a8]">
                          +91
                        </span>
                        <input
                          id="step-whatsapp"
                          type="tel"
                          required
                          inputMode="numeric"
                          placeholder="9876543210"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="w-full h-11 rounded-r-lg border border-white/[0.1] bg-[#111214] px-3.5 font-mono-num text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="step-notes" className="block text-xs text-[#a1a3a8] mb-1.5">
                      Match notes (optional)
                    </label>
                    <input
                      id="step-notes"
                      type="text"
                      placeholder="2 matches, 7v7, extra bibs or match ball"
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                      className="w-full h-11 rounded-lg border border-white/[0.1] bg-[#111214] px-3.5 text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
                    />
                  </div>

                  {errorMsg && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#e5484d]/30 bg-[#e5484d]/10 p-3 text-xs text-[#f3a6a8]">
                      <AlertCircle
                        className="w-4 h-4 shrink-0 mt-0.5 text-[#e5484d]"
                        strokeWidth={1.5}
                      />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="hidden lg:flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#141518] hover:bg-[#202226] px-4 text-xs font-medium text-[#a1a3a8] hover:text-[#ededee] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Change slot</span>
                    </button>
                    <button
                      type="submit"
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-5 text-xs font-medium text-[#111214] transition-colors cursor-pointer"
                    >
                      <span>Continue to payment</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </form>

                {/* Helpful Squad Split Preview for selected slot */}
                <MatchSplitBar
                  totalAmount={totalAmount}
                  fallbackHourlyRate={activePitch.night_price}
                />
              </div>
            )}

            {/* STEP 3: Review Itinerary & Manual UPI / Cash Payment */}
            {step === 3 && startMinute !== null && (
              <form onSubmit={handleConfirmBooking} className="space-y-5">
                <div>
                  <h1 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-[#ededee]">
                    Review & payment
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm text-[#a1a3a8]">
                    Double-check your match window and select direct UPI or cash at the turf.
                  </p>
                </div>

                {/* Compact Mobile Itinerary Strip */}
                <div className="lg:hidden rounded-2xl border border-white/[0.08] bg-[#17181b] p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#ededee]">{activePitch.name}</span>
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="text-[#2bb673] font-medium cursor-pointer"
                    >
                      Edit slot
                    </button>
                  </div>
                  <p className="font-mono-num text-[#a1a3a8]">
                    {formatDisplayDate(selectedDate)} ·{' '}
                    {formatMinuteRange(startMinute, durationMinutes)} (
                    {formatDurationLabel(durationMinutes)})
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                    <span className="text-[#ededee] truncate">
                      {teamName.trim() ? `${teamName.trim()} · ${customerName}` : customerName}
                    </span>
                    <span className="font-mono-num text-sm font-medium text-[#2bb673]">
                      {formatINR(totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="rounded-2xl border border-white/[0.08] bg-[#17181b] p-5 sm:p-6 space-y-5">
                  <div>
                    <p className="text-sm font-medium text-[#ededee]">Choose payment method</p>
                    <p className="text-xs text-[#7c7f87] mt-0.5">
                      Zero online convenience fee — pay directly to {venue.short_name}.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {venue.allow_cash_booking && venue.advance_percent > 0 && (
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('upi_cash')}
                        className={`rounded-xl border px-3.5 py-3 text-left transition-colors duration-150 cursor-pointer ${
                          paymentMethod === 'upi_cash'
                            ? 'border-[#2bb673] bg-[#2bb673]/10 text-[#ededee]'
                            : 'border-white/[0.08] bg-[#141518] text-[#a1a3a8] hover:border-white/[0.16]'
                        }`}
                      >
                        <p className="text-xs font-medium">UPI advance</p>
                        <p className="text-[11px] text-[#7c7f87] mt-0.5">
                          {venue.advance_percent}% now + cash at turf
                        </p>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('upi')}
                      className={`rounded-xl border px-3.5 py-3 text-left transition-colors duration-150 cursor-pointer ${
                        paymentMethod === 'upi'
                          ? 'border-[#2bb673] bg-[#2bb673]/10 text-[#ededee]'
                          : 'border-white/[0.08] bg-[#141518] text-[#a1a3a8] hover:border-white/[0.16]'
                      }`}
                    >
                      <p className="text-xs font-medium">Full UPI</p>
                      <p className="text-[11px] text-[#7c7f87] mt-0.5">Pay full fee via UPI</p>
                    </button>

                    {venue.allow_cash_booking && (
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cash')}
                        className={`rounded-xl border px-3.5 py-3 text-left transition-colors duration-150 cursor-pointer ${
                          paymentMethod === 'cash'
                            ? 'border-[#2bb673] bg-[#2bb673]/10 text-[#ededee]'
                            : 'border-white/[0.08] bg-[#141518] text-[#a1a3a8] hover:border-white/[0.16]'
                        }`}
                      >
                        <p className="text-xs font-medium">Cash at turf</p>
                        <p className="text-[11px] text-[#7c7f87] mt-0.5">Pay on arrival</p>
                      </button>
                    )}
                  </div>

                  {paymentMethod !== 'cash' && totalAmount > 0 && (
                    <div className="space-y-3.5">
                      <UpiQrCard
                        upiId={venue.upi_id}
                        payeeName={venue.upi_payee_name}
                        amount={upiAmountToShow}
                        note={`ILSA ${selectedDate} ${formatMinuteOfDay(startMinute)}`}
                        label={
                          paymentMethod === 'upi_cash'
                            ? `UPI advance (${venue.advance_percent}%) · Balance in cash`
                            : 'Full UPI payment'
                        }
                      />

                      <div>
                        <label
                          htmlFor="step-upi-utr"
                          className="block text-xs text-[#a1a3a8] mb-1.5"
                        >
                          UPI UTR reference (optional — or share screenshot on WhatsApp next)
                        </label>
                        <input
                          id="step-upi-utr"
                          type="text"
                          placeholder="12-digit UTR number"
                          value={upiUtr}
                          onChange={(e) => setUpiUtr(e.target.value)}
                          className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3.5 font-mono-num text-xs text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {errorMsg && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#e5484d]/30 bg-[#e5484d]/10 p-3 text-xs text-[#f3a6a8]">
                      <AlertCircle
                        className="w-4 h-4 shrink-0 mt-0.5 text-[#e5484d]"
                        strokeWidth={1.5}
                      />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="pt-2 space-y-3">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full h-12 items-center justify-center gap-2 rounded-xl bg-[#2bb673] hover:bg-[#34c780] disabled:bg-[#202226] disabled:text-[#6a6d75] px-5 text-sm font-medium text-[#111214] transition-colors duration-150 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                          <span>Locking your pitch slot</span>
                        </>
                      ) : (
                        <span className="font-mono-num">
                          Confirm booking · {formatINR(totalAmount)}
                        </span>
                      )}
                    </button>

                    <p className="text-xs text-[#7c7f87] leading-relaxed">
                      {venue.cancellation_policy}
                    </p>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Persistent Desktop Flight-Ticket Summary Sidebar (Steps 1–3) */}
          <div className="hidden lg:block lg:col-span-4 min-w-0 lg:sticky lg:top-16">
            <BookingItineraryCard
              pitch={activePitch}
              selectedDate={selectedDate}
              startMinute={startMinute}
              durationMinutes={durationMinutes}
              totalAmount={totalAmount}
              teamName={teamName}
              customerName={customerName}
              customerPhone={customerPhone}
              currentStep={step}
              onEditStep={goToStep}
              primaryCtaLabel={
                step === 1
                  ? 'Continue to team details'
                  : step === 2
                    ? 'Continue to payment'
                    : undefined
              }
              primaryCtaDisabled={
                step === 1
                  ? startMinute === null
                  : step === 2
                    ? customerName.trim().length < 2 ||
                      customerPhone.replace(/\D/g, '').length < 10
                    : false
              }
              onPrimaryCta={
                step === 1
                  ? handleContinueFromStep1
                  : step === 2
                    ? handleContinueFromStep2
                    : undefined
              }
            />
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Step Action Bar (Steps 1 & 2, sits cleanly above floating pill dock) */}
      {(step === 1 || step === 2) && (
        <div className="lg:hidden fixed bottom-[80px] inset-x-3 z-30">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.14] bg-[#17181b]/95 backdrop-blur-md px-4 py-3 shadow-lg">
            <div className="min-w-0">
              {startMinute !== null ? (
                <>
                  <p className="font-mono-num text-xs font-medium text-[#ededee] truncate">
                    {formatMinuteRange(startMinute, durationMinutes)}
                  </p>
                  <p className="font-mono-num text-xs text-[#2bb673]">
                    {formatINR(totalAmount)} · {formatDurationLabel(durationMinutes)}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-medium text-[#ededee]">Pick a kickoff slot</p>
                  <p className="text-[11px] text-[#7c7f87]">Select time above to continue</p>
                </>
              )}
            </div>

            <button
              type="button"
              disabled={step === 1 && startMinute === null}
              onClick={step === 1 ? handleContinueFromStep1 : handleContinueFromStep2}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#2bb673] hover:bg-[#34c780] disabled:bg-[#202226] disabled:text-[#6a6d75] px-4 text-xs font-medium text-[#111214] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span>{step === 1 ? 'Next: Team' : 'Next: Pay'}</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
