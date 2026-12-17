import { lazy, Suspense } from 'react';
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
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  type Pitch,
  type VenueSettings,
} from '@shared';
import {
  BOOKING_DURATION_PRESETS,
  type BookingController,
  type BookingStep,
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

interface MobileBookingViewProps {
  venue: VenueSettings;
  pitches: Pitch[];
  ctrl: BookingController;
  onBackToArena: () => void;
}

export function MobileBookingView({
  venue,
  pitches,
  ctrl,
  onBackToArena,
}: MobileBookingViewProps) {
  const activePitch = ctrl.activePitch;
  if (!activePitch) return null;

  return (
    <div className="wc-sheet wc-paper-grain min-h-dvh">
      <div className="mx-auto w-full max-w-2xl px-3 pt-14 pb-28 space-y-3">
        {/* Minimal Mobile Back Bar */}
        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => {
              if (ctrl.step === 1 || ctrl.receipt) onBackToArena();
              else ctrl.goToStep((ctrl.step - 1) as BookingStep);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5347] hover:text-[#221f1b] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>{ctrl.step === 1 || ctrl.receipt ? venue.short_name : 'Back'}</span>
          </button>

          {ctrl.step >= 2 && (
            <button
              type="button"
              disabled={Boolean(ctrl.receipt)}
              onClick={() => ctrl.goToStep(1)}
              className="font-wc-mono text-[11px] text-[#5c5347] truncate cursor-pointer disabled:cursor-default"
            >
              {ctrl.teamName.trim() ? `${ctrl.teamName.trim()} · ` : ''}
              {formatDisplayDate(ctrl.selectedDate)} · {formatDurationLabel(ctrl.durationMinutes)}
            </button>
          )}
        </div>

        {/* =============================================================== */}
        {/* STEP 1 (Mobile): Date + Duration + Team & Contact               */}
        {/* =============================================================== */}
        {ctrl.step === 1 && (
          <form onSubmit={ctrl.handleContinueFromStep1} className="space-y-4 enter-rise">
            <div className="px-1">
              <p className="font-wc-hand text-lg text-[#2b6b49]">Matchday Dispatch</p>
              <h1 className="font-wc-serif text-3xl font-semibold text-[#221f1b] leading-tight">
                Reserve the Pitch
              </h1>
            </div>

            <PitchSelector
              pitches={pitches}
              activePitchId={activePitch.id}
              onSelect={ctrl.selectPitch}
            />

            <div className="rounded-2xl border border-[#221f1b]/14 bg-[#f8f4ea]/92 p-4 space-y-5 shadow-[0_10px_28px_rgba(34,31,27,0.06)]">
              <div>
                <p className="text-xs font-medium text-[#5c5347] mb-2.5">Match date</p>
                <DateStrip
                  dateOptions={ctrl.dateOptions}
                  selectedDate={ctrl.selectedDate}
                  onSelectDate={ctrl.selectDate}
                />
              </div>

              <div className="pt-4 border-t border-[#221f1b]/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#5c5347]">Duration</p>
                  <div className="inline-flex items-center rounded-full border border-[#221f1b]/16 bg-[#f4efe2]">
                    <button
                      type="button"
                      disabled={ctrl.durationMinutes <= 60}
                      onClick={() => ctrl.handleChangeDuration(ctrl.durationMinutes - 30)}
                      aria-label="Decrease duration"
                      className="h-8 w-8 inline-flex items-center justify-center text-[#5c5347] disabled:text-[#bdb3a1] cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Minus className="w-3.5 h-3.5" strokeWidth={1.6} />
                    </button>
                    <span className="px-2.5 font-wc-mono text-xs font-medium text-[#221f1b] min-w-[60px] text-center">
                      {formatDurationLabel(ctrl.durationMinutes)}
                    </span>
                    <button
                      type="button"
                      disabled={ctrl.durationMinutes >= 360}
                      onClick={() => ctrl.handleChangeDuration(ctrl.durationMinutes + 30)}
                      aria-label="Increase duration"
                      className="h-8 w-8 inline-flex items-center justify-center text-[#5c5347] disabled:text-[#bdb3a1] cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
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
                            ? 'border-[#2b6b49] bg-[#2b6b49] text-[#f4efe2]'
                            : 'border-[#221f1b]/14 bg-[#f4efe2] text-[#4c443a]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-wc-mono text-sm font-medium ${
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
                          className={`text-[11px] mt-0.5 ${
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

              {/* Team & Contact Details right on Step 1 */}
              <div className="pt-4 border-t border-[#221f1b]/10 space-y-3.5">
                <p className="text-xs font-medium text-[#5c5347]">Team &amp; contact</p>

                <div className="space-y-3">
                  <div>
                    <label htmlFor="mob-team-name" className="block text-xs text-[#6d6356] mb-1">
                      Team or club name
                    </label>
                    <input
                      id="mob-team-name"
                      type="text"
                      placeholder="Mayang Imphal FC (optional)"
                      value={ctrl.teamName}
                      onChange={(e) => ctrl.setTeamName(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#221f1b]/16 bg-[#f4efe2] px-3.5 text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:border-[#2b6b49] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="mob-captain-name" className="block text-xs text-[#6d6356] mb-1">
                      Captain / contact name
                    </label>
                    <input
                      id="mob-captain-name"
                      type="text"
                      required
                      placeholder="Sanatomba Singh"
                      value={ctrl.customerName}
                      onChange={(e) => ctrl.setCustomerName(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#221f1b]/16 bg-[#f4efe2] px-3.5 text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:border-[#2b6b49] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="mob-whatsapp" className="block text-xs text-[#6d6356] mb-1">
                      WhatsApp number
                    </label>
                    <div className="flex">
                      <span className="inline-flex h-10 items-center rounded-l-xl border border-r-0 border-[#221f1b]/16 bg-[#e8e0ce] px-3 font-wc-mono text-xs text-[#5c5347]">
                        +91
                      </span>
                      <input
                        id="mob-whatsapp"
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

                  <div>
                    <label htmlFor="mob-notes" className="block text-xs text-[#6d6356] mb-1">
                      Notes (optional)
                    </label>
                    <input
                      id="mob-notes"
                      type="text"
                      placeholder="Extra bibs, match ball"
                      value={ctrl.customerNotes}
                      onChange={(e) => ctrl.setCustomerNotes(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#221f1b]/16 bg-[#f4efe2] px-3.5 text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:border-[#2b6b49] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {ctrl.errorMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-[#c8442a]/35 bg-[#c8442a]/[0.08] p-3 text-xs text-[#9c2f1b]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#c8442a]" strokeWidth={1.6} />
                  <span>{ctrl.errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="flex w-full h-12 items-center justify-center gap-2 rounded-full bg-[#221f1b] hover:bg-[#342f29] px-5 text-sm font-medium text-[#f4efe2] transition-colors cursor-pointer active:scale-[0.98]"
              >
                <span>Choose kickoff slot</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          </form>
        )}

        {/* =============================================================== */}
        {/* STEPS 2 & 3 (Mobile): Sticky 3D Stadium Pinned Top + Slots      */}
        {/* =============================================================== */}
        {ctrl.step >= 2 && (
          <div className="space-y-3">
            {/* Pinned 3D Stadium Vellum Card (unpins once receipt is locked so pass scrolls freely) */}
            <div className={ctrl.receipt ? '' : 'sticky top-[50px] z-20'}>
              <div className="rounded-2xl border border-[#221f1b]/16 bg-[#f8f4ea]/96 backdrop-blur-md p-2 space-y-1.5 shadow-[0_10px_28px_rgba(34,31,27,0.12)]">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-wc-mono text-[11.5px] font-medium text-[#221f1b] truncate">
                      {ctrl.startMinute !== null
                        ? formatMinuteRange(ctrl.startMinute, ctrl.durationMinutes)
                        : activePitch.name}
                    </span>
                    {ctrl.startMinute !== null && (
                      <span className="font-wc-mono text-[11.5px] text-[#2b6b49] shrink-0">
                        · {formatINR(ctrl.totalAmount)}
                      </span>
                    )}
                  </div>

                  <div className="inline-flex rounded-full border border-[#221f1b]/14 bg-[#f4efe2] p-0.5 gap-0.5 shrink-0">
                    {(['5v5', '6v6', '7v7'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        disabled={Boolean(ctrl.receipt)}
                        onClick={() => ctrl.setSquadFormat(fmt)}
                        className={`h-5 px-2 rounded-full font-wc-mono text-[10.5px] font-medium transition-colors cursor-pointer disabled:cursor-default ${
                          ctrl.squadFormat === fmt
                            ? 'bg-[#221f1b] text-[#f4efe2]'
                            : 'text-[#5c5347]'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-[#221f1b]/16">
                  <Suspense
                    fallback={
                      <div
                        className={`flex items-center justify-center bg-[#18211c] text-xs text-[#dfd9cc] ${
                          ctrl.receipt ? 'h-[168px]' : 'h-[200px]'
                        }`}
                      >
                        Loading 3D stadium...
                      </div>
                    }
                  >
                    <Pitch3DFormation
                      formatKey={ctrl.squadFormat}
                      lightingMode={ctrl.activeLightingMode}
                      heightClass={ctrl.receipt ? 'h-[168px] sm:h-[210px]' : 'h-[200px] sm:h-[240px]'}
                      celebrateNonce={ctrl.celebrateNonce}
                    />
                  </Suspense>
                </div>
              </div>
            </div>

            {/* Step 2: Scrollable Photo Timeslots */}
            {ctrl.step === 2 && (
              <div className="space-y-3 enter-rise">
                <SlotGrid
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

                {ctrl.errorMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#c8442a]/35 bg-[#c8442a]/[0.08] p-3 text-xs text-[#9c2f1b]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#c8442a]" strokeWidth={1.6} />
                    <span>{ctrl.errorMsg}</span>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Full Details + Confirm */}
            {ctrl.step === 3 && !ctrl.receipt && ctrl.startMinute !== null && (
              <form
                onSubmit={(e) => ctrl.handleConfirmBooking(e, { redirectOnErrorStep: true })}
                className="rounded-2xl border border-[#221f1b]/14 bg-[#f8f4ea] p-4 space-y-4 enter-rise shadow-[0_10px_28px_rgba(34,31,27,0.06)]"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#221f1b]/10">
                  <h2 className="font-wc-serif text-2xl font-semibold text-[#221f1b]">
                    Confirm booking
                  </h2>
                  <span className="font-wc-mono text-base font-medium text-[#2b6b49]">
                    {formatINR(ctrl.totalAmount)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-[#221f1b]/10 bg-[#f4efe2] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[#7a7062]">
                        <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Date
                      </span>
                      <button
                        type="button"
                        onClick={() => ctrl.goToStep(1)}
                        className="text-[#2b6b49] text-[11px] font-medium cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="font-medium text-[#221f1b] mt-1.5">
                      {formatDisplayDate(ctrl.selectedDate)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#221f1b]/10 bg-[#f4efe2] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[#7a7062]">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Kickoff
                      </span>
                      <button
                        type="button"
                        onClick={() => ctrl.goToStep(2)}
                        className="text-[#2b6b49] text-[11px] font-medium cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="font-wc-mono font-medium text-[#221f1b] mt-1.5">
                      {formatMinuteRange(ctrl.startMinute, ctrl.durationMinutes)}
                    </p>
                    <p className="font-wc-mono text-[11px] text-[#7a7062] mt-0.5">
                      {formatDurationLabel(ctrl.durationMinutes)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#221f1b]/10 bg-[#f4efe2] p-3">
                    <span className="inline-flex items-center gap-1 text-[#7a7062]">
                      <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Pitch &amp; squad
                    </span>
                    <p className="font-medium text-[#221f1b] mt-1.5 truncate">{activePitch.name}</p>
                    <p className="font-wc-mono text-[11px] text-[#7a7062] mt-0.5">
                      {ctrl.squadFormat} · {formatINR(ctrl.perPlayerSplit)}/player
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#221f1b]/10 bg-[#f4efe2] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[#7a7062]">
                        <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Team
                      </span>
                      <button
                        type="button"
                        onClick={() => ctrl.goToStep(1)}
                        className="text-[#2b6b49] text-[11px] font-medium cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="font-medium text-[#221f1b] mt-1.5 truncate">
                      {ctrl.teamName.trim() || ctrl.customerName.trim()}
                    </p>
                    <p className="font-wc-mono text-[11px] text-[#7a7062] mt-0.5 truncate">
                      {ctrl.teamName.trim() ? `${ctrl.customerName.trim()} · ` : ''}
                      {ctrl.customerPhone.trim()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl border border-[#2b6b49]/25 bg-[#2b6b49]/[0.08] px-3.5 py-3 text-xs text-[#221f1b]">
                  <Banknote className="w-4 h-4 text-[#2b6b49] shrink-0" strokeWidth={1.6} />
                  <span>
                    Pay <span className="font-wc-mono font-semibold">{formatINR(ctrl.totalAmount)}</span>{' '}
                    at the turf counter on arrival · ₹0 online fee
                  </span>
                </div>

                {ctrl.errorMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#c8442a]/35 bg-[#c8442a]/[0.08] p-3 text-xs text-[#9c2f1b]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#c8442a]" strokeWidth={1.6} />
                    <span>{ctrl.errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={ctrl.submitting}
                  className="flex w-full h-12 items-center justify-center gap-2 rounded-full bg-[#2b6b49] hover:bg-[#23593c] disabled:bg-[#dfd7c5] disabled:text-[#8c8172] px-5 text-sm font-medium text-[#f4efe2] transition-colors cursor-pointer disabled:cursor-not-allowed active:scale-[0.98]"
                >
                  {ctrl.submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                      <span>Locking slot</span>
                    </>
                  ) : (
                    <span className="font-wc-mono">
                      Confirm booking · {formatINR(ctrl.totalAmount)}
                    </span>
                  )}
                </button>
              </form>
            )}

            {/* Confirmed Matchday Pass */}
            {ctrl.receipt && (
              <div className="space-y-4 enter-rise">
                <BookingReceiptCard
                  venue={venue}
                  pitch={activePitch}
                  squadFormat={ctrl.squadFormat}
                  customerNotes={ctrl.customerNotes}
                  receipt={ctrl.receipt}
                  onBookAnother={ctrl.handleBookAnother}
                />
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={onBackToArena}
                    className="h-10 rounded-full border border-[#221f1b]/18 bg-[#f8f4ea] px-5 text-xs font-medium text-[#221f1b] cursor-pointer"
                  >
                    Back to {venue.name}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mobile Fixed Bottom Continue Pill (Step 2) */}
        {ctrl.step === 2 && !ctrl.receipt && (
          <div className="fixed bottom-3 inset-x-3 z-30 safe-bottom">
            <div className="mx-auto max-w-2xl flex items-center justify-between gap-3 rounded-full border border-[#221f1b]/18 bg-[#f8f4ea]/96 backdrop-blur-xl pl-5 pr-2 py-2 shadow-[0_12px_32px_rgba(34,31,27,0.18)]">
              <div className="min-w-0">
                {ctrl.startMinute !== null ? (
                  <>
                    <p className="font-wc-mono text-xs font-medium text-[#221f1b] truncate">
                      {formatMinuteRange(ctrl.startMinute, ctrl.durationMinutes)}
                    </p>
                    <p className="font-wc-mono text-[11px] text-[#2b6b49]">
                      {formatINR(ctrl.totalAmount)} · {formatDurationLabel(ctrl.durationMinutes)}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#5c5347]">Tap a kickoff slot above</p>
                )}
              </div>

              <button
                type="button"
                disabled={ctrl.startMinute === null}
                onClick={ctrl.handleContinueFromStep2}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#2b6b49] hover:bg-[#23593c] disabled:bg-[#dfd7c5] disabled:text-[#8c8172] px-4 text-xs font-medium text-[#f4efe2] transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Review</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default MobileBookingView;
