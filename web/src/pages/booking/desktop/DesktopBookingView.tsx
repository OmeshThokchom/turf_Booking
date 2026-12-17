import { lazy, Suspense, useEffect } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CalendarDays,
  Check,
  Clock,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Users,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  type Pitch,
  type VenueSettings,
} from '@shared';
import {
  BOOKING_DURATION_PRESETS,
  SQUAD_PLAYER_COUNT,
  type BookingController,
  type DesktopSlide,
} from '../../../hooks/useBookingController';
import { PitchSelector } from '../../../features/booking/PitchSelector';
import { DateStrip } from '../../../features/booking/DateStrip';
import { SlotGrid } from '../../../features/booking/SlotGrid';
import { BookingReceiptCard } from '../../../features/booking/BookingReceiptCard';

const Pitch3DFormation = lazy(() =>
  import('../../../features/booking/Pitch3DFormation').then((m) => ({
    default: m.Pitch3DFormation,
  }))
);

const SLIDE_META: Array<{ id: DesktopSlide; numeral: string; label: string }> = [
  { id: 1, numeral: 'I', label: 'Date' },
  { id: 2, numeral: 'II', label: 'Kickoff' },
  { id: 3, numeral: 'III', label: 'Team' },
  { id: 4, numeral: 'IV', label: 'Confirm' },
];

interface DesktopBookingViewProps {
  venue: VenueSettings;
  pitches: Pitch[];
  ctrl: BookingController;
  onBackToArena: () => void;
}

export function DesktopBookingView({
  venue,
  pitches,
  ctrl,
  onBackToArena,
}: DesktopBookingViewProps) {
  const slide = ctrl.desktopSlide;
  const setSlide = ctrl.goToDesktopSlide;
  const activePitch = ctrl.activePitch;

  useEffect(() => {
    if (!ctrl.receipt && !ctrl.loadingSlots && ctrl.startMinute === null && slide === 4) {
      setSlide(2);
    }
  }, [ctrl.receipt, ctrl.loadingSlots, ctrl.startMinute, slide, setSlide]);

  if (!activePitch) return null;

  const goToSlide = (target: DesktopSlide) => {
    setSlide(target);
  };

  const handleNext = () => {
    ctrl.setErrorMsg('');
    if (slide === 1) {
      setSlide(2);
      return;
    }
    if (slide === 2) {
      if (ctrl.startMinute === null || ctrl.durationMinutes < 60) {
        ctrl.setErrorMsg('Select an open kickoff time to continue');
        return;
      }
      setSlide(3);
      return;
    }
    if (slide === 3) {
      const cleanPhone = ctrl.customerPhone.replace(/\D/g, '');
      if (ctrl.customerName.trim().length < 2) {
        ctrl.setErrorMsg('Enter captain or contact name');
        return;
      }
      if (cleanPhone.length < 10) {
        ctrl.setErrorMsg('Enter a valid 10-digit WhatsApp number');
        return;
      }
      setSlide(4);
    }
  };

  const handleBack = () => {
    ctrl.setErrorMsg('');
    if (slide > 1) {
      setSlide((slide - 1) as DesktopSlide);
    }
  };

  const canJumpTo = (target: DesktopSlide): boolean => {
    if (ctrl.receipt) return false;
    if (target <= slide) return true;
    if (target === 2) return true;
    if (target === 3) return ctrl.startMinute !== null;
    if (target === 4) {
      const cleanPhone = ctrl.customerPhone.replace(/\D/g, '');
      return (
        ctrl.startMinute !== null &&
        ctrl.customerName.trim().length >= 2 &&
        cleanPhone.length >= 10
      );
    }
    return false;
  };

  return (
    <div className="wc-sheet wc-paper-grain h-[100dvh] overflow-hidden flex flex-col">
      <div className="mx-auto w-full max-w-7xl flex-1 min-h-0 flex flex-col px-6 xl:px-8 pt-[54px] pb-3.5 gap-2.5">
        {/* Ultra-Slim Studio Title Row */}
        <div className="shrink-0 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="font-wc-serif text-xl xl:text-2xl font-semibold tracking-[-0.02em] text-[#221f1b] leading-none truncate">
              Reserve the Pitch
            </h1>
            <span className="font-wc-hand text-sm text-[#2b6b49] hidden xl:inline">
              — 360° turf studio
            </span>
          </div>

          <span className="wc-stamp rounded-sm px-2 py-0.5 font-wc-mono text-[10px] font-medium shrink-0">
            Pay at turf · ₹0 fee
          </span>
        </div>

        {/* Locked Viewport 12-Column Split: Maximized 3D Model (Left) + Slide Deck (Right) */}
        <div className="flex-1 min-h-0 grid grid-cols-12 gap-5 items-stretch">
          {/* LEFT COLUMN (6 cols): Slim-Frame Full-Height 3D Stadium */}
          <div className="col-span-6 h-full min-h-0 flex flex-col">
            <div className="h-full min-h-0 flex flex-col rounded-2xl border border-[#221f1b]/15 bg-[#f8f4ea]/95 p-2.5 gap-2 shadow-[0_14px_36px_rgba(34,31,27,0.08)]">
              {/* Compact 1-Line Top Bar */}
              <div className="shrink-0 flex items-center justify-between gap-2 px-1">
                <span className="font-wc-mono text-xs font-medium text-[#221f1b] truncate">
                  {ctrl.startMinute !== null
                    ? formatMinuteRange(ctrl.startMinute, ctrl.durationMinutes)
                    : activePitch.name}
                </span>

                <div className="inline-flex rounded-full border border-[#221f1b]/15 bg-[#f4efe2] p-0.5 gap-0.5 shrink-0">
                  {(['5v5', '6v6', '7v7'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      disabled={Boolean(ctrl.receipt)}
                      onClick={() => ctrl.setSquadFormat(fmt)}
                      className={`h-6 px-2.5 rounded-full font-wc-mono text-[11px] font-medium transition-colors cursor-pointer disabled:cursor-default ${
                        ctrl.squadFormat === fmt
                          ? 'bg-[#221f1b] text-[#f4efe2]'
                          : 'text-[#5c5347] hover:text-[#221f1b]'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3D Model Canvas — gets maximum vertical space! */}
              <div className="flex-1 min-h-0 overflow-hidden rounded-xl border border-[#221f1b]/16">
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center bg-[#18211c] text-xs text-[#dfd9cc]">
                      Loading 3D stadium...
                    </div>
                  }
                >
                  <Pitch3DFormation
                    formatKey={ctrl.squadFormat}
                    lightingMode={ctrl.activeLightingMode}
                    heightClass="h-full"
                    celebrateNonce={ctrl.celebrateNonce}
                  />
                </Suspense>
              </div>

              {/* Compact 1-Line Live Ticket Strip */}
              <div className="shrink-0 flex items-center justify-between gap-3 rounded-xl border border-[#221f1b]/10 bg-[#f4efe2] px-3 py-1.5 text-[11px]">
                <div className="flex items-center gap-2.5 min-w-0 truncate">
                  <span className="inline-flex items-center gap-1 text-[#221f1b] font-medium shrink-0">
                    <CalendarDays className="w-3 h-3 text-[#7a7062]" strokeWidth={1.6} />
                    {formatDisplayDate(ctrl.selectedDate)}
                  </span>
                  <span className="text-[#221f1b]/20">|</span>
                  <span className="inline-flex items-center gap-1 font-wc-mono text-[#4c443a] truncate">
                    <Clock className="w-3 h-3 text-[#7a7062] shrink-0" strokeWidth={1.6} />
                    {ctrl.startMinute !== null
                      ? formatMinuteRange(ctrl.startMinute, ctrl.durationMinutes)
                      : formatDurationLabel(ctrl.durationMinutes)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 font-wc-mono">
                  <span className="font-semibold text-[#221f1b]">
                    {ctrl.startMinute !== null
                      ? formatINR(ctrl.totalAmount)
                      : `${formatINR(ctrl.totalAmount)}+`}
                  </span>
                  <span className="text-[#2b6b49]">
                    ({formatINR(ctrl.perPlayerSplit)}/p · {SQUAD_PLAYER_COUNT[ctrl.squadFormat]}p)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (6 cols): Slim-Frame Slide-by-Slide Booking Card Deck */}
          <div className="col-span-6 h-full min-h-0 flex flex-col">
            {ctrl.receipt ? (
              <div className="h-full min-h-0 overflow-y-auto desktop-scroll space-y-3 pr-0.5 enter-rise">
                <BookingReceiptCard
                  venue={venue}
                  pitch={activePitch}
                  squadFormat={ctrl.squadFormat}
                  customerNotes={ctrl.customerNotes}
                  receipt={ctrl.receipt}
                  onBookAnother={() => {
                    ctrl.handleBookAnother();
                    setSlide(1);
                  }}
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onBackToArena}
                    className="h-9 rounded-full border border-[#221f1b]/18 bg-[#f8f4ea] hover:bg-[#221f1b] hover:text-[#f4efe2] px-4 text-xs font-medium text-[#221f1b] transition-colors cursor-pointer"
                  >
                    Back to {venue.name}
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-0 flex flex-col rounded-2xl border border-[#221f1b]/15 bg-[#f8f4ea]/95 shadow-[0_14px_36px_rgba(34,31,27,0.08)] overflow-hidden">
                {/* Compact Slide Bar */}
                <div className="shrink-0 flex items-center justify-between gap-2 border-b border-[#221f1b]/10 bg-[#f4efe2]/65 px-4 py-2">
                  <div className="flex items-center gap-1">
                    {SLIDE_META.map((item) => {
                      const active = slide === item.id;
                      const done = slide > item.id;
                      const clickable = canJumpTo(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={!clickable}
                          onClick={() => clickable && goToSlide(item.id)}
                          className={`inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium transition-colors ${
                            active
                              ? 'bg-[#221f1b] text-[#f4efe2]'
                              : done
                              ? 'bg-[#2b6b49]/[0.12] text-[#2b6b49] hover:bg-[#2b6b49]/[0.2] cursor-pointer'
                              : clickable
                              ? 'text-[#5c5347] hover:bg-[#221f1b]/[0.06] cursor-pointer'
                              : 'text-[#a39887] cursor-not-allowed'
                          }`}
                        >
                          {done ? (
                            <Check className="w-3 h-3" strokeWidth={2.2} />
                          ) : (
                            <span className="font-wc-mono text-[10px] opacity-75">
                              {item.numeral}
                            </span>
                          )}
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <span className="font-wc-mono text-[11px] text-[#7a7062]">{slide}/4</span>
                </div>

                {/* Active Slide Body */}
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden px-4 py-3.5">
                  {/* SLIDE 1: Date & Duration */}
                  {slide === 1 && (
                    <div
                      key="slide-1"
                      className="flex-1 min-h-0 overflow-y-auto desktop-scroll space-y-4 enter-rise pr-0.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="font-wc-serif text-xl font-semibold text-[#221f1b]">
                          Pick match date &amp; duration
                        </h2>

                        <div className="inline-flex items-center rounded-full border border-[#221f1b]/16 bg-[#f4efe2]">
                          <button
                            type="button"
                            disabled={ctrl.durationMinutes <= 60}
                            onClick={() => ctrl.handleChangeDuration(ctrl.durationMinutes - 30)}
                            aria-label="Decrease duration"
                            className="h-7 w-7 inline-flex items-center justify-center text-[#5c5347] hover:text-[#221f1b] disabled:text-[#bdb3a1] cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Minus className="w-3 h-3" strokeWidth={1.6} />
                          </button>
                          <span className="px-2 font-wc-mono text-xs font-medium text-[#221f1b] min-w-[56px] text-center">
                            {formatDurationLabel(ctrl.durationMinutes)}
                          </span>
                          <button
                            type="button"
                            disabled={ctrl.durationMinutes >= 360}
                            onClick={() => ctrl.handleChangeDuration(ctrl.durationMinutes + 30)}
                            aria-label="Increase duration"
                            className="h-7 w-7 inline-flex items-center justify-center text-[#5c5347] hover:text-[#221f1b] disabled:text-[#bdb3a1] cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Plus className="w-3 h-3" strokeWidth={1.6} />
                          </button>
                        </div>
                      </div>

                      <PitchSelector
                        pitches={pitches}
                        activePitchId={activePitch.id}
                        onSelect={ctrl.selectPitch}
                      />

                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-[#5c5347]">Match date</p>
                        <DateStrip
                          dateOptions={ctrl.dateOptions}
                          selectedDate={ctrl.selectedDate}
                          onSelectDate={ctrl.selectDate}
                        />
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#221f1b]/10">
                        <p className="text-xs font-medium text-[#5c5347]">Match length</p>
                        <div className="grid grid-cols-3 gap-2">
                          {BOOKING_DURATION_PRESETS.map((preset) => {
                            const active = ctrl.durationMinutes === preset.minutes;
                            const est = Math.round((activePitch.day_price * preset.minutes) / 60);
                            return (
                              <button
                                key={preset.minutes}
                                type="button"
                                onClick={() => ctrl.handleChangeDuration(preset.minutes)}
                                className={`rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer active:scale-[0.98] ${
                                  active
                                    ? 'border-[#2b6b49] bg-[#2b6b49] text-[#f4efe2] shadow-[0_4px_12px_rgba(43,107,73,0.2)]'
                                    : 'border-[#221f1b]/14 bg-[#f4efe2] text-[#4c443a] hover:border-[#221f1b]/38'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`font-wc-mono text-xs font-medium ${
                                      active ? 'text-[#f4efe2]' : 'text-[#221f1b]'
                                    }`}
                                  >
                                    {preset.label}
                                  </span>
                                  <span
                                    className={`font-wc-mono text-[11px] ${
                                      active ? 'text-[#f4efe2]/80' : 'text-[#7a7062]'
                                    }`}
                                  >
                                    {formatINR(est)}+
                                  </span>
                                </div>
                                <p
                                  className={`text-[10.5px] mt-0.5 ${
                                    active ? 'text-[#f4efe2]/75' : 'text-[#7a7062]'
                                  }`}
                                >
                                  {preset.sub}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SLIDE 2: Photo Timeslot Picker */}
                  {slide === 2 && (
                    <div
                      key="slide-2"
                      className="flex-1 min-h-0 flex flex-col gap-2.5 enter-rise"
                    >
                      <SlotGrid
                        embedded
                        listHeightClass="flex-1 min-h-0"
                        venue={venue}
                        pitch={activePitch}
                        selectedDate={ctrl.selectedDate}
                        slotMinutes={ctrl.slotMinutes}
                        startMinute={ctrl.startMinute}
                        durationMinutes={ctrl.durationMinutes}
                        reservationByMinute={ctrl.reservationByMinute}
                        isSlotPast={ctrl.isSlotPast}
                        canStartAt={ctrl.canStartAt}
                        canExtendTo={ctrl.canExtendTo}
                        loading={ctrl.loadingSlots}
                        sessionFilter={ctrl.sessionFilter}
                        onSessionFilterChange={ctrl.setSessionFilter}
                        onSelectSlot={ctrl.handleSelectSlot}
                        onClearSelection={() => ctrl.setStartMinute(null)}
                      />
                    </div>
                  )}

                  {/* SLIDE 3: Team & Contact Details */}
                  {slide === 3 && (
                    <form
                      key="slide-3"
                      id="desktop-slide-3-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleNext();
                      }}
                      className="flex-1 min-h-0 overflow-y-auto desktop-scroll space-y-4 enter-rise pr-0.5"
                    >
                      <h2 className="font-wc-serif text-xl font-semibold text-[#221f1b]">
                        Squad &amp; contact details
                      </h2>

                      <div className="grid grid-cols-2 gap-3.5">
                        <div className="col-span-2">
                          <label
                            htmlFor="desk-team-name"
                            className="block text-xs font-medium text-[#5c5347] mb-1"
                          >
                            Team or club name
                          </label>
                          <input
                            id="desk-team-name"
                            type="text"
                            placeholder="Mayang Imphal FC (optional)"
                            value={ctrl.teamName}
                            onChange={(e) => ctrl.setTeamName(e.target.value)}
                            className="w-full h-10 rounded-xl border border-[#221f1b]/16 bg-[#f4efe2] px-3.5 text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:border-[#2b6b49] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="desk-captain-name"
                            className="block text-xs font-medium text-[#5c5347] mb-1"
                          >
                            Captain / contact name
                          </label>
                          <input
                            id="desk-captain-name"
                            type="text"
                            required
                            placeholder="Sanatomba Singh"
                            value={ctrl.customerName}
                            onChange={(e) => ctrl.setCustomerName(e.target.value)}
                            className="w-full h-10 rounded-xl border border-[#221f1b]/16 bg-[#f4efe2] px-3.5 text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:border-[#2b6b49] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="desk-whatsapp"
                            className="block text-xs font-medium text-[#5c5347] mb-1"
                          >
                            WhatsApp number
                          </label>
                          <div className="flex">
                            <span className="inline-flex h-10 items-center rounded-l-xl border border-r-0 border-[#221f1b]/16 bg-[#e8e0ce] px-3 font-wc-mono text-xs text-[#5c5347]">
                              +91
                            </span>
                            <input
                              id="desk-whatsapp"
                              type="tel"
                              required
                              inputMode="numeric"
                              placeholder="9876543210"
                              value={ctrl.customerPhone}
                              onChange={(e) => ctrl.setCustomerPhone(e.target.value)}
                              className="w-full h-10 rounded-r-xl border border-[#221f1b]/16 bg-[#f4efe2] px-3.5 font-wc-mono text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:border-[#2b6b49] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="col-span-2">
                          <label
                            htmlFor="desk-notes"
                            className="block text-xs font-medium text-[#5c5347] mb-1"
                          >
                            Match notes (optional)
                          </label>
                          <input
                            id="desk-notes"
                            type="text"
                            placeholder="Extra bibs, match ball, water bottles"
                            value={ctrl.customerNotes}
                            onChange={(e) => ctrl.setCustomerNotes(e.target.value)}
                            className="w-full h-10 rounded-xl border border-[#221f1b]/16 bg-[#f4efe2] px-3.5 text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:border-[#2b6b49] focus:outline-none"
                          />
                        </div>
                      </div>
                    </form>
                  )}

                  {/* SLIDE 4: Review & Final Confirm */}
                  {slide === 4 && ctrl.startMinute !== null && (
                    <div
                      key="slide-4"
                      className="flex-1 min-h-0 overflow-y-auto desktop-scroll space-y-3.5 enter-rise pr-0.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="font-wc-serif text-xl font-semibold text-[#221f1b]">
                          Confirm your booking
                        </h2>
                        <span className="font-wc-serif text-2xl font-semibold text-[#2b6b49]">
                          {formatINR(ctrl.totalAmount)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="rounded-xl border border-[#221f1b]/12 bg-[#f4efe2] p-3">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[#7a7062]">
                              <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.6} />
                              Date
                            </span>
                            <button
                              type="button"
                              onClick={() => goToSlide(1)}
                              className="text-[#2b6b49] font-medium hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                          <p className="text-sm font-medium text-[#221f1b] mt-1">
                            {formatDisplayDate(ctrl.selectedDate)}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#221f1b]/12 bg-[#f4efe2] p-3">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[#7a7062]">
                              <Clock className="w-3.5 h-3.5" strokeWidth={1.6} />
                              Kickoff
                            </span>
                            <button
                              type="button"
                              onClick={() => goToSlide(2)}
                              className="text-[#2b6b49] font-medium hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                          <p className="font-wc-mono text-sm font-medium text-[#221f1b] mt-1">
                            {formatMinuteRange(ctrl.startMinute, ctrl.durationMinutes)}
                          </p>
                          <p className="font-wc-mono text-[11px] text-[#7a7062] mt-0.5">
                            {formatDurationLabel(ctrl.durationMinutes)}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#221f1b]/12 bg-[#f4efe2] p-3">
                          <span className="inline-flex items-center gap-1 text-[#7a7062]">
                            <MapPin className="w-3.5 h-3.5" strokeWidth={1.6} />
                            Pitch &amp; squad
                          </span>
                          <p className="text-sm font-medium text-[#221f1b] mt-1 truncate">
                            {activePitch.name}
                          </p>
                          <p className="font-wc-mono text-[11px] text-[#7a7062] mt-0.5">
                            {ctrl.squadFormat} · {formatINR(ctrl.perPlayerSplit)}/player
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#221f1b]/12 bg-[#f4efe2] p-3">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[#7a7062]">
                              <Users className="w-3.5 h-3.5" strokeWidth={1.6} />
                              Team
                            </span>
                            <button
                              type="button"
                              onClick={() => goToSlide(3)}
                              className="text-[#2b6b49] font-medium hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                          <p className="text-sm font-medium text-[#221f1b] mt-1 truncate">
                            {ctrl.teamName.trim() || ctrl.customerName.trim()}
                          </p>
                          <p className="font-wc-mono text-[11px] text-[#7a7062] mt-0.5 truncate">
                            {ctrl.teamName.trim() ? `${ctrl.customerName.trim()} · ` : ''}
                            +91 {ctrl.customerPhone.trim()}
                          </p>
                        </div>
                      </div>

                      {ctrl.customerNotes.trim() && (
                        <div className="rounded-xl border border-[#221f1b]/10 bg-[#f4efe2] px-3 py-2 text-xs text-[#5c5347]">
                          <span className="font-medium text-[#221f1b]">Note: </span>
                          {ctrl.customerNotes.trim()}
                        </div>
                      )}

                      <div className="flex items-center gap-2 rounded-xl border border-[#2b6b49]/25 bg-[#2b6b49]/[0.08] px-3.5 py-2.5 text-xs text-[#221f1b]">
                        <Banknote className="w-4 h-4 text-[#2b6b49] shrink-0" strokeWidth={1.6} />
                        <span>
                          Pay{' '}
                          <span className="font-wc-mono font-semibold">
                            {formatINR(ctrl.totalAmount)}
                          </span>{' '}
                          at the turf counter on arrival · ₹0 online fee
                        </span>
                      </div>
                    </div>
                  )}

                  {ctrl.errorMsg && (
                    <div className="shrink-0 mt-2.5 flex items-start gap-2 rounded-xl border border-[#c8442a]/35 bg-[#c8442a]/[0.08] p-2.5 text-xs text-[#9c2f1b]">
                      <AlertCircle
                        className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#c8442a]"
                        strokeWidth={1.6}
                      />
                      <span>{ctrl.errorMsg}</span>
                    </div>
                  )}
                </div>

                {/* Slim Slide Footer Controls */}
                <div className="shrink-0 flex items-center justify-between gap-3 border-t border-[#221f1b]/10 bg-[#f4efe2]/85 px-4 py-2.5">
                  {slide > 1 ? (
                    <button
                      type="button"
                      onClick={handleBack}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#221f1b]/18 bg-[#f8f4ea] hover:bg-[#e8e0ce] px-3.5 text-xs font-medium text-[#221f1b] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Back</span>
                    </button>
                  ) : (
                    <span className="font-wc-mono text-xs text-[#7a7062]">
                      Est. {formatINR(ctrl.totalAmount)}+
                    </span>
                  )}

                  {slide < 4 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      disabled={slide === 2 && ctrl.startMinute === null}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#221f1b] hover:bg-[#35302a] disabled:bg-[#dfd7c5] disabled:text-[#8c8172] px-4 text-xs font-medium text-[#f4efe2] transition-colors cursor-pointer disabled:cursor-not-allowed active:scale-[0.98]"
                    >
                      <span>
                        {slide === 1
                          ? 'Next: Kickoff'
                          : slide === 2
                          ? 'Next: Team'
                          : 'Next: Review'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={ctrl.submitting}
                      onClick={() => ctrl.handleConfirmBooking(undefined, { redirectOnErrorStep: false })}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#2b6b49] hover:bg-[#23593c] disabled:bg-[#dfd7c5] disabled:text-[#8c8172] px-5 text-xs font-medium text-[#f4efe2] shadow-[0_4px_14px_rgba(43,107,73,0.22)] transition-colors cursor-pointer disabled:cursor-not-allowed active:scale-[0.98]"
                    >
                      {ctrl.submitting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.8} />
                          <span>Locking...</span>
                        </>
                      ) : (
                        <span className="font-wc-mono">
                          Confirm · {formatINR(ctrl.totalAmount)}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DesktopBookingView;
