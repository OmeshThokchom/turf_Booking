import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CalendarDays,
  Clock,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Users,
} from 'lucide-react';
import {
  addDaysToDateStr,
  calculateMinuteRangeTotal,
  formatDisplayDate,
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
import { getSessionMeta, SlotGrid, type SessionFilter } from './SlotGrid';
import { BookingReceiptCard, type ReceiptViewState } from './BookingReceiptCard';
import type { MatchFormatKey, PitchLightingMode } from './Pitch3DFormation';

type BookingStep = 1 | 2 | 3;

const Pitch3DFormation = lazy(() =>
  import('./Pitch3DFormation').then((m) => ({ default: m.Pitch3DFormation }))
);

const STEP1_DURATIONS = [
  { minutes: 60, label: '1 hr', sub: '1 match' },
  { minutes: 90, label: '1.5 hrs', sub: '2 quick matches' },
  { minutes: 120, label: '2 hrs', sub: '2 full matches' },
  { minutes: 150, label: '2.5 hrs', sub: 'Extended' },
  { minutes: 180, label: '3 hrs', sub: '3 matches' },
  { minutes: 240, label: '4 hrs', sub: 'Tournament' },
] as const;

const SQUAD_PLAYERS: Record<MatchFormatKey, number> = {
  '5v5': 10,
  '6v6': 12,
  '7v7': 14,
};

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

  const [selectedPitchId, setSelectedPitchId] = useState<string>(
    preset?.pitchId || pitches[0]?.id || ''
  );
  const [selectedDate, setSelectedDate] = useState<string>(preset?.dateStr || istNow.dateStr);
  const [startMinute, setStartMinute] = useState<number | null>(
    typeof preset?.startMinute === 'number' ? preset.startMinute : null
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(preset?.durationMinutes || 90);
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('all');
  const [squadFormat, setSquadFormat] = useState<MatchFormatKey>('7v7');

  const [teamName, setTeamName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const paymentMethod: PaymentMethod = 'cash';
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<ReceiptViewState | null>(null);
  const [celebrateNonce, setCelebrateNonce] = useState(0);

  useEffect(() => {
    if (!selectedPitchId && pitches.length > 0) setSelectedPitchId(pitches[0].id);
  }, [pitches, selectedPitchId]);

  useEffect(() => {
    if (!preset) return;
    if (preset.pitchId) setSelectedPitchId(preset.pitchId);
    if (preset.dateStr) setSelectedDate(preset.dateStr);
    if (typeof preset.durationMinutes === 'number') setDurationMinutes(preset.durationMinutes);
    if (typeof preset.startMinute === 'number') {
      setStartMinute(preset.startMinute);
    } else {
      setStartMinute(null);
    }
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
  const floodlightMinute = venue.floodlight_start_hour * 60;

  // Live 3D stadium atmosphere reacts instantaneously to selected slot or lighting filter
  const activeLightingMode: PitchLightingMode = useMemo(() => {
    if (startMinute !== null) {
      return getSessionMeta(startMinute, floodlightMinute).key;
    }
    if (sessionFilter !== 'all') {
      return sessionFilter;
    }
    return 'night';
  }, [startMinute, sessionFilter, floodlightMinute]);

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
    if (!activePitch) return 0;
    if (startMinute !== null && durationMinutes >= 60) {
      return calculateMinuteRangeTotal(
        activePitch,
        selectedDate,
        startMinute,
        durationMinutes,
        venue.floodlight_start_hour
      );
    }
    return Math.round((activePitch.day_price * durationMinutes) / 60);
  }, [activePitch, selectedDate, startMinute, durationMinutes, venue.floodlight_start_hour]);

  const perPlayerSplit = Math.ceil(totalAmount / SQUAD_PLAYERS[squadFormat]);

  const goToStep = (next: BookingStep) => {
    setErrorMsg('');
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContinueFromStep1 = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (customerName.trim().length < 2) {
      setErrorMsg('Enter captain or contact name');
      return;
    }
    if (cleanPhone.length < 10) {
      setErrorMsg('Enter a valid 10-digit WhatsApp number');
      return;
    }
    goToStep(2);
  };

  const handleContinueFromStep2 = () => {
    if (startMinute === null || durationMinutes < 60) {
      setErrorMsg('Select an open kickoff time to continue');
      return;
    }
    goToStep(3);
  };

  const handleConfirmBooking = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activePitch || startMinute === null || durationMinutes < 60) {
      setErrorMsg('Select a kickoff slot first');
      goToStep(2);
      return;
    }

    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (customerName.trim().length < 2 || cleanPhone.length < 10) {
      setErrorMsg('Check your captain name and 10-digit WhatsApp number');
      goToStep(1);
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
        upiUtr: '',
        customerNotes,
      });

      setReceipt({
        data: created,
        teamName: teamName.trim(),
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        upiUtr: '',
      });
      setCelebrateNonce(Date.now());
      onBookingCreated(created, cleanPhone);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(mapBookingError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setReceipt(null);
    setStartMinute(null);
    setCustomerNotes('');
    goToStep(1);
  };

  if (!activePitch) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
        <div className="rounded-xl border border-white/[0.08] bg-[#17181b] p-8 text-center text-sm text-[#a1a3a8]">
          No active turf pitches available right now.
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 pt-3 pb-24 lg:pb-12 space-y-3 lg:space-y-4">
      {/* Minimal Single-Line Back Bar (no stepper clutter) */}
      <div className="flex items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={() => {
            if (step === 1 || receipt) onBackToArena();
            else goToStep((step - 1) as BookingStep);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a1a3a8] hover:text-[#ededee] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>{step === 1 || receipt ? venue.short_name : 'Back'}</span>
        </button>

        {step >= 2 && (
          <button
            type="button"
            disabled={Boolean(receipt)}
            onClick={() => goToStep(1)}
            className="font-mono-num text-[11px] text-[#a1a3a8] hover:text-[#ededee] transition-colors cursor-pointer disabled:cursor-default truncate"
          >
            {teamName.trim() ? `${teamName.trim()} · ` : ''}
            {formatDisplayDate(selectedDate)} · {formatDurationLabel(durationMinutes)}
          </button>
        )}
      </div>

      {/* ===================================================================== */}
      {/* STEP 1: Date + Duration + Team & Contact Form                         */}
      {/* ===================================================================== */}
      {step === 1 && (
        <form
          onSubmit={handleContinueFromStep1}
          className="mx-auto max-w-2xl space-y-4 enter-rise"
        >
          <PitchSelector
            pitches={pitches}
            activePitchId={activePitch.id}
            onSelect={(id) => {
              setSelectedPitchId(id);
              setStartMinute(null);
            }}
          />

          <div className="rounded-2xl border border-white/[0.08] bg-[#17181b] p-4 sm:p-6 space-y-5">
            {/* Date */}
            <div>
              <p className="text-xs font-medium text-[#a1a3a8] mb-2.5">Match date</p>
              <DateStrip
                dateOptions={dateOptions}
                selectedDate={selectedDate}
                onSelectDate={(d) => {
                  setSelectedDate(d);
                  setStartMinute(null);
                }}
              />
            </div>

            {/* Duration */}
            <div className="pt-4 border-t border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#a1a3a8]">Duration</p>
                <div className="inline-flex items-center rounded-lg border border-white/[0.1] bg-[#111214]">
                  <button
                    type="button"
                    disabled={durationMinutes <= 60}
                    onClick={() => handleChangeDuration(durationMinutes - 30)}
                    aria-label="Decrease duration"
                    className="h-8 w-8 inline-flex items-center justify-center text-[#a1a3a8] hover:text-[#ededee] disabled:text-[#3e4047] cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                  <span className="px-2.5 font-mono-num text-xs font-medium text-[#ededee] min-w-[60px] text-center">
                    {formatDurationLabel(durationMinutes)}
                  </span>
                  <button
                    type="button"
                    disabled={durationMinutes >= 360}
                    onClick={() => handleChangeDuration(durationMinutes + 30)}
                    aria-label="Increase duration"
                    className="h-8 w-8 inline-flex items-center justify-center text-[#a1a3a8] hover:text-[#ededee] disabled:text-[#3e4047] cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {STEP1_DURATIONS.map((preset) => {
                  const active = durationMinutes === preset.minutes;
                  const est = Math.round((activePitch.day_price * preset.minutes) / 60);
                  return (
                    <button
                      key={preset.minutes}
                      type="button"
                      onClick={() => handleChangeDuration(preset.minutes)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                        active
                          ? 'border-[#2bb673] bg-[#2bb673]/12 text-[#ededee]'
                          : 'border-white/[0.08] bg-[#141518] text-[#a1a3a8] hover:border-white/[0.18]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono-num text-sm font-medium ${
                            active ? 'text-[#2bb673]' : 'text-[#ededee]'
                          }`}
                        >
                          {preset.label}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#7c7f87]">
                          {formatINR(est)}+
                        </span>
                      </div>
                      <p className="text-[11px] text-[#7c7f87] mt-0.5">{preset.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Team & Contact Details right on Step 1 */}
            <div className="pt-4 border-t border-white/[0.08] space-y-3.5">
              <p className="text-xs font-medium text-[#a1a3a8]">Team & contact</p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="step1-team-name" className="block text-xs text-[#7c7f87] mb-1">
                    Team or club name
                  </label>
                  <input
                    id="step1-team-name"
                    type="text"
                    placeholder="Mayang Imphal FC (optional)"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3.5 text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="step1-captain-name" className="block text-xs text-[#7c7f87] mb-1">
                    Captain / contact name
                  </label>
                  <input
                    id="step1-captain-name"
                    type="text"
                    required
                    placeholder="Sanatomba Singh"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3.5 text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="step1-whatsapp" className="block text-xs text-[#7c7f87] mb-1">
                    WhatsApp number
                  </label>
                  <div className="flex">
                    <span className="inline-flex h-10 items-center rounded-l-lg border border-r-0 border-white/[0.1] bg-[#202226] px-3 font-mono-num text-xs text-[#a1a3a8]">
                      +91
                    </span>
                    <input
                      id="step1-whatsapp"
                      type="tel"
                      required
                      inputMode="numeric"
                      placeholder="9876543210"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full h-10 rounded-r-lg border border-white/[0.1] bg-[#111214] px-3.5 font-mono-num text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="step1-notes" className="block text-xs text-[#7c7f87] mb-1">
                    Notes (optional)
                  </label>
                  <input
                    id="step1-notes"
                    type="text"
                    placeholder="Extra bibs, match ball"
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3.5 text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-lg border border-[#e5484d]/30 bg-[#e5484d]/10 p-3 text-xs text-[#f3a6a8]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#e5484d]" strokeWidth={1.5} />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="flex w-full h-12 items-center justify-center gap-2 rounded-xl bg-[#2bb673] hover:bg-[#34c780] px-5 text-sm font-medium text-[#111214] transition-colors cursor-pointer active:scale-[0.98]"
            >
              <span>Choose kickoff slot</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </form>
      )}

      {/* ===================================================================== */}
      {/* PERSISTENT LIVE 3D STADIUM STAGE (Steps 2 & 3 + Confirmed Ticket)     */}
      {/* Mobile: pinned sticky on top over scrollable slots                    */}
      {/* Desktop (lg+): balanced 2-column split (tall 3D left, panel right)    */}
      {/* ===================================================================== */}
      {step >= 2 && (
        <div className="grid gap-3 lg:grid-cols-12 lg:gap-6 lg:items-start">
          {/* Live 3D Stadium Column */}
          <div className="sticky top-[52px] z-20 lg:top-[68px] lg:col-span-6 min-w-0">
            <div className="rounded-2xl border border-white/[0.08] bg-[#17181b]/95 backdrop-blur-md p-2.5 sm:p-3.5 lg:p-4 space-y-2.5 lg:space-y-3 shadow-[0_12px_28px_rgba(0,0,0,0.45)] lg:shadow-none">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-num text-xs font-medium text-[#ededee] truncate">
                    {startMinute !== null
                      ? formatMinuteRange(startMinute, durationMinutes)
                      : activePitch.name}
                  </span>
                  {startMinute !== null && (
                    <span className="font-mono-num text-xs text-[#2bb673] shrink-0">
                      · {formatINR(totalAmount)}
                    </span>
                  )}
                </div>

                {/* Squad size switcher — triggers live 3D sprint + crowd wave! */}
                <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#111214] p-0.5 gap-0.5 shrink-0">
                  {(['5v5', '6v6', '7v7'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      disabled={Boolean(receipt)}
                      onClick={() => setSquadFormat(fmt)}
                      className={`h-7 px-2.5 rounded-md font-mono-num text-[11px] font-medium transition-colors cursor-pointer disabled:cursor-default ${
                        squadFormat === fmt
                          ? 'bg-[#2bb673] text-[#111214]'
                          : 'text-[#a1a3a8] hover:text-[#ededee]'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              <Suspense
                fallback={
                  <div className="flex h-[195px] sm:h-[235px] lg:h-[460px] items-center justify-center rounded-xl border border-white/[0.08] bg-[#111214] text-xs text-[#7c7f87]">
                    Loading 3D stadium...
                  </div>
                }
              >
                <Pitch3DFormation
                  formatKey={squadFormat}
                  lightingMode={activeLightingMode}
                  heightClass="h-[195px] sm:h-[235px] lg:h-[460px]"
                  celebrateNonce={celebrateNonce}
                />
              </Suspense>
            </div>
          </div>

          {/* Right Interactive Booking Workspace Column */}
          <div className="lg:col-span-6 min-w-0 space-y-4">
            {/* --------------------------------------------------------------- */}
            {/* STEP 2: Interactive Photo Timeslot Picker                       */}
            {/* --------------------------------------------------------------- */}
            {step === 2 && (
              <div className="space-y-4 enter-rise">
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
                  sessionFilter={sessionFilter}
                  onSessionFilterChange={setSessionFilter}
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

                {/* Desktop Continue Bar */}
                <div className="hidden sm:flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#17181b] px-5 py-3.5">
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="text-[11px] text-[#7c7f87]">Total</p>
                      <p className="font-mono-num text-base font-medium text-[#ededee]">
                        {startMinute !== null ? formatINR(totalAmount) : '—'}
                      </p>
                    </div>
                    {startMinute !== null && (
                      <div className="border-l border-white/[0.08] pl-4">
                        <p className="text-[11px] text-[#7c7f87]">
                          Split ({SQUAD_PLAYERS[squadFormat]} players)
                        </p>
                        <p className="font-mono-num text-sm font-medium text-[#2bb673]">
                          {formatINR(perPlayerSplit)} / player
                        </p>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={startMinute === null}
                    onClick={handleContinueFromStep2}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#2bb673] hover:bg-[#34c780] disabled:bg-[#202226] disabled:text-[#6a6d75] px-6 text-sm font-medium text-[#111214] transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Review & confirm</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            )}

            {/* --------------------------------------------------------------- */}
            {/* STEP 3: Full Match Details + Confirm -> Confirmed Ticket        */}
            {/* --------------------------------------------------------------- */}
            {step === 3 && !receipt && startMinute !== null && (
              <form
                onSubmit={handleConfirmBooking}
                className="rounded-2xl border border-white/[0.08] bg-[#17181b] p-4 sm:p-6 space-y-5 enter-rise"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                  <h2 className="text-base font-medium text-[#ededee]">Confirm booking</h2>
                  <span className="font-mono-num text-base font-medium text-[#2bb673]">
                    {formatINR(totalAmount)}
                  </span>
                </div>

                {/* Clean Full Details Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-white/[0.06] bg-[#141518] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[#7c7f87]">
                        <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Date
                      </span>
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="text-[#2bb673] text-[11px] cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="font-medium text-[#ededee] mt-1.5">
                      {formatDisplayDate(selectedDate)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-[#141518] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[#7c7f87]">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Kickoff
                      </span>
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        className="text-[#2bb673] text-[11px] cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="font-mono-num font-medium text-[#ededee] mt-1.5">
                      {formatMinuteRange(startMinute, durationMinutes)}
                    </p>
                    <p className="font-mono-num text-[11px] text-[#7c7f87] mt-0.5">
                      {formatDurationLabel(durationMinutes)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-[#141518] p-3">
                    <span className="inline-flex items-center gap-1 text-[#7c7f87]">
                      <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Pitch & squad
                    </span>
                    <p className="font-medium text-[#ededee] mt-1.5 truncate">{activePitch.name}</p>
                    <p className="font-mono-num text-[11px] text-[#7c7f87] mt-0.5">
                      {squadFormat} · {formatINR(perPlayerSplit)}/player
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-[#141518] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[#7c7f87]">
                        <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Team
                      </span>
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="text-[#2bb673] text-[11px] cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="font-medium text-[#ededee] mt-1.5 truncate">
                      {teamName.trim() || customerName.trim()}
                    </p>
                    <p className="font-mono-num text-[11px] text-[#7c7f87] mt-0.5 truncate">
                      {teamName.trim() ? `${customerName.trim()} · ` : ''}
                      {customerPhone.trim()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#2bb673]/25 bg-[#2bb673]/8 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Banknote className="w-4 h-4 text-[#2bb673] shrink-0" strokeWidth={1.6} />
                    <span className="text-[#ededee]">
                      Pay <span className="font-mono-num font-medium">{formatINR(totalAmount)}</span> at
                      the turf counter on arrival · ₹0 online fee
                    </span>
                  </div>
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-lg border border-[#e5484d]/30 bg-[#e5484d]/10 p-3 text-xs text-[#f3a6a8]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#e5484d]" strokeWidth={1.5} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full h-12 items-center justify-center gap-2 rounded-xl bg-[#2bb673] hover:bg-[#34c780] disabled:bg-[#202226] disabled:text-[#6a6d75] px-5 text-sm font-medium text-[#111214] transition-colors cursor-pointer disabled:cursor-not-allowed active:scale-[0.98]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                      <span>Locking slot</span>
                    </>
                  ) : (
                    <span className="font-mono-num">
                      Confirm booking · {formatINR(totalAmount)}
                    </span>
                  )}
                </button>
              </form>
            )}

            {/* Confirmed Boarding Pass right under/beside the celebrating 3D Stadium! */}
            {receipt && (
              <div className="space-y-4 enter-rise">
                <BookingReceiptCard
                  venue={venue}
                  receipt={receipt}
                  onBookAnother={handleBookAnother}
                />
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={onBackToArena}
                    className="h-10 rounded-lg border border-white/[0.1] bg-[#17181b] hover:bg-[#202226] px-5 text-xs font-medium text-[#ededee] transition-colors cursor-pointer"
                  >
                    Back to {venue.name}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Continue Bar (Step 2) */}
      {step === 2 && !receipt && (
        <div className="sm:hidden fixed bottom-3 inset-x-3 z-30 safe-bottom">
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
                <p className="text-xs text-[#a1a3a8]">Tap a kickoff slot above</p>
              )}
            </div>

            <button
              type="button"
              disabled={startMinute === null}
              onClick={handleContinueFromStep2}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#2bb673] hover:bg-[#34c780] disabled:bg-[#202226] disabled:text-[#6a6d75] px-4 text-xs font-medium text-[#111214] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Review</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
