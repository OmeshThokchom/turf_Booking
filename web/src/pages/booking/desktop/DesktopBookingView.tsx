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
import { BookingCalendar } from '../../../features/booking/BookingCalendar';
import { AddonsStepPicker } from '../../../features/booking/AddonsStepPicker';
import { TeamContactFields } from '../../../features/booking/TeamContactFields';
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
  { id: 3, numeral: 'III', label: 'Add-ons' },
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
    if (!ctrl.receipt && !ctrl.loadingSlots && ctrl.startMinute === null && slide >= 3) {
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
      setSlide(ctrl.addons.length > 0 ? 3 : 4);
      return;
    }
    if (slide === 3) {
      setSlide(4);
      return;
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
    if (target === 3 || target === 4) return ctrl.startMinute !== null;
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
            <div className="h-full min-h-0 flex flex-col hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea]/95 p-2.5 gap-2">
              {/* Compact 1-Line Top Bar */}
              <div className="shrink-0 flex items-center justify-between gap-2 px-1">
                <span className="font-wc-mono text-xs font-medium text-[#221f1b] truncate">
                  {ctrl.startMinute !== null
                    ? formatMinuteRange(ctrl.startMinute, ctrl.durationMinutes)
                    : activePitch.name}
                </span>

                <div className="inline-flex hud-cut-sm hud-outline hud-border-ink-soft bg-[#f4efe2] p-0.5 gap-0.5 shrink-0">
                  {(['5v5', '6v6', '7v7'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      disabled={Boolean(ctrl.receipt)}
                      onClick={() => ctrl.setSquadFormat(fmt)}
                      className={`h-6 px-2.5 hud-cut-sm font-wc-mono text-[11px] font-medium transition-colors cursor-pointer disabled:cursor-default ${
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
              <div className="flex-1 min-h-0 overflow-hidden hud-card-sm hud-frame hud-border-ink-soft">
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
              <div className="shrink-0 flex items-center justify-between gap-3 hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] px-3 py-1.5 text-[11px]">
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
                    className="h-9 hud-cut-sm hud-outline hud-border-ink bg-[#f8f4ea] hover:bg-[#221f1b] hover:text-[#f4efe2] px-4 text-xs font-medium text-[#221f1b] transition-colors cursor-pointer"
                  >
                    Back to {venue.name}
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-0 flex flex-col hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea]/95 overflow-hidden">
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
                          className={`inline-flex h-6 items-center gap-1 hud-cut-sm px-2.5 text-[11.5px] font-medium transition-colors ${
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

                        <div className="inline-flex items-center hud-cut-sm hud-outline hud-border-ink bg-[#f4efe2]">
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
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-[#5c5347]">Match date</p>
                          <span className="font-wc-mono text-[11px] font-medium text-[#221f1b]">
                            {formatDisplayDate(ctrl.selectedDate)}
                          </span>
                        </div>
                        <BookingCalendar
                          compact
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
                                className={`hud-cut hud-outline px-3 py-2.5 text-left transition-all cursor-pointer active:scale-[0.98] ${
                                  active
                                    ? 'hud-border-forest bg-[#2b6b49] text-[#f4efe2]'
                                    : 'hud-border-ink-soft bg-[#f4efe2] text-[#4c443a]'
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

                  {/* SLIDE 3: Airline-Style Matchday Gear Add-ons (Optional) */}
                  {slide === 3 && ctrl.startMinute !== null && (
                    <div
                      key="slide-3"
                      className="flex-1 min-h-0 overflow-y-auto desktop-scroll enter-rise pr-0.5"
                    >
                      <AddonsStepPicker
                        compact
                        addons={ctrl.addons}
                        quantities={ctrl.addonQuantities}
                        addonsAmount={ctrl.addonsAmount}
                        onChangeQty={ctrl.setAddonQuantity}
                        onClearAll={ctrl.clearAddons}
                      />
                    </div>
                  )}

                  {/* SLIDE 4 (Last Step): Team, Contact & Final Confirm */}
                  {slide === 4 && ctrl.startMinute !== null && (
                    <form
                      key="slide-4"
                      id="desktop-slide-4-form"
                      onSubmit={(e) => ctrl.handleConfirmBooking(e, { redirectOnErrorStep: false })}
                      className="flex-1 min-h-0 overflow-y-auto desktop-scroll space-y-3.5 enter-rise pr-0.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="font-wc-serif text-xl font-semibold text-[#221f1b]">
                          Team details &amp; confirm
                        </h2>
                        <span className="font-wc-serif text-2xl font-semibold text-[#2b6b49]">
                          {formatINR(ctrl.totalAmount)}
                        </span>
                      </div>

                      {/* Compact 3-column Match Summary */}
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] p-2.5">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[#7a7062]">
                              <CalendarDays className="w-3 h-3" strokeWidth={1.6} />
                              Date
                            </span>
                            <button
                              type="button"
                              onClick={() => goToSlide(1)}
                              className="text-[#2b6b49] text-[11px] font-medium hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                          <p className="text-xs font-medium text-[#221f1b] mt-1 truncate">
                            {formatDisplayDate(ctrl.selectedDate)}
                          </p>
                        </div>

                        <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] p-2.5">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[#7a7062]">
                              <Clock className="w-3 h-3" strokeWidth={1.6} />
                              Kickoff
                            </span>
                            <button
                              type="button"
                              onClick={() => goToSlide(2)}
                              className="text-[#2b6b49] text-[11px] font-medium hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                          <p className="font-wc-mono text-xs font-medium text-[#221f1b] mt-1 truncate">
                            {formatMinuteRange(ctrl.startMinute, ctrl.durationMinutes)}
                          </p>
                        </div>

                        <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] p-2.5">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[#7a7062]">
                              <MapPin className="w-3 h-3" strokeWidth={1.6} />
                              Add-ons
                            </span>
                            <button
                              type="button"
                              onClick={() => goToSlide(3)}
                              className="text-[#2b6b49] text-[11px] font-medium hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                          <p className="font-wc-mono text-xs font-medium text-[#221f1b] mt-1 truncate">
                            {ctrl.addonsAmount > 0 ? `+${formatINR(ctrl.addonsAmount)}` : 'None'}
                          </p>
                        </div>
                      </div>

                      {ctrl.selectedAddons.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {ctrl.selectedAddons.map((item) => (
                            <span
                              key={item.addon_id}
                              className="inline-flex items-center gap-1 hud-cut-sm hud-outline hud-border-forest bg-[#2b6b49]/[0.08] px-2.5 py-0.5 text-[#221f1b]"
                            >
                              <span className="font-wc-mono font-semibold text-[#2b6b49]">
                                {item.qty}×
                              </span>
                              <span>{item.name}</span>
                              <span className="font-wc-mono text-[#5c5347]">
                                ({formatINR(item.subtotal)})
                              </span>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Team & Contact Inputs */}
                      <div className="pt-2 border-t border-[#221f1b]/10 space-y-2.5">
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5347]">
                          <Users className="w-3.5 h-3.5 text-[#2b6b49]" strokeWidth={1.6} />
                          <span>Squad &amp; contact details</span>
                        </p>
                        <TeamContactFields
                          idPrefix="desk"
                          twoColumn
                          teamName={ctrl.teamName}
                          onTeamNameChange={ctrl.setTeamName}
                          customerName={ctrl.customerName}
                          onCustomerNameChange={ctrl.setCustomerName}
                          customerPhone={ctrl.customerPhone}
                          onCustomerPhoneChange={ctrl.setCustomerPhone}
                          customerNotes={ctrl.customerNotes}
                          onCustomerNotesChange={ctrl.setCustomerNotes}
                        />
                      </div>

                      <div className="flex items-center gap-2 hud-card-sm hud-frame hud-border-forest bg-[#2b6b49]/[0.08] px-3.5 py-2.5 text-xs text-[#221f1b]">
                        <Banknote className="w-4 h-4 text-[#2b6b49] shrink-0" strokeWidth={1.6} />
                        <span>
                          Pay{' '}
                          <span className="font-wc-mono font-semibold">
                            {formatINR(ctrl.totalAmount)}
                          </span>{' '}
                          at the turf counter on arrival · ₹0 online fee
                        </span>
                      </div>
                    </form>
                  )}

                  {ctrl.errorMsg && (
                    <div className="shrink-0 mt-2.5 flex items-start gap-2 hud-card-sm hud-frame hud-border-rust bg-[#c8442a]/[0.08] p-2.5 text-xs text-[#9c2f1b]">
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
                      className="inline-flex h-8 items-center gap-1.5 hud-cut-sm hud-outline hud-border-ink bg-[#f8f4ea] hover:bg-[#e8e0ce] px-3.5 text-xs font-medium text-[#221f1b] transition-colors cursor-pointer"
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
                      className="inline-flex h-8 items-center gap-1.5 hud-cut-sm hud-sheen bg-[#221f1b] hover:bg-[#35302a] disabled:bg-[#dfd7c5] disabled:text-[#8c8172] px-4 text-xs font-medium text-[#f4efe2] transition-colors cursor-pointer disabled:cursor-not-allowed active:scale-[0.98]"
                    >
                      <span>
                        {slide === 1
                          ? 'Next: Kickoff'
                          : slide === 2
                          ? 'Next: Add-ons'
                          : ctrl.addonsAmount > 0
                          ? 'Next: Confirm'
                          : 'Skip to Confirm'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      form="desktop-slide-4-form"
                      disabled={ctrl.submitting}
                      className="inline-flex h-8 items-center gap-1.5 hud-cut-sm hud-sheen bg-[#2b6b49] hover:bg-[#23593c] disabled:bg-[#dfd7c5] disabled:text-[#8c8172] px-5 text-xs font-medium text-[#f4efe2] transition-colors cursor-pointer disabled:cursor-not-allowed active:scale-[0.98]"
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
