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
      <div className="mx-auto w-full max-w-2xl px-3 pt-3 pb-28 space-y-3">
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
        {/* STEP 1 (Mobile): Calendar Date + Duration                       */}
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

            <div className="hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea]/92 p-4 space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <p className="text-xs font-medium text-[#5c5347]">Match date</p>
                  <span className="font-wc-mono text-[11px] font-medium text-[#221f1b]">
                    {formatDisplayDate(ctrl.selectedDate)}
                  </span>
                </div>
                <BookingCalendar
                  dateOptions={ctrl.dateOptions}
                  selectedDate={ctrl.selectedDate}
                  onSelectDate={ctrl.selectDate}
                />
              </div>

              <div className="pt-4 border-t border-[#221f1b]/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#5c5347]">Duration</p>
                  <div className="inline-flex items-center hud-cut-sm hud-outline hud-border-ink bg-[#f4efe2]">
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
                        className={`hud-cut hud-outline px-3.5 py-2.5 text-left transition-all cursor-pointer active:scale-[0.98] ${
                          active
                            ? 'hud-border-forest bg-[#2b6b49] text-[#f4efe2]'
                            : 'hud-border-ink-soft bg-[#f4efe2] text-[#4c443a]'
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

              {ctrl.errorMsg && (
                <div className="flex items-start gap-2 hud-card-sm hud-frame hud-border-rust bg-[#c8442a]/[0.08] p-3 text-xs text-[#9c2f1b]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#c8442a]" strokeWidth={1.6} />
                  <span>{ctrl.errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="flex w-full h-12 items-center justify-center gap-2 hud-cut hud-sheen bg-[#221f1b] hover:bg-[#342f29] px-5 text-sm font-medium text-[#f4efe2] transition-colors cursor-pointer active:scale-[0.98]"
              >
                <span>Choose kickoff slot</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          </form>
        )}

        {/* =============================================================== */}
        {/* STEPS 2 & 3 (Mobile): 3D Stadium Preview + Scrollable Slots     */}
        {/* =============================================================== */}
        {ctrl.step >= 2 && (
          <div className="space-y-3">
            {/* 3D Stadium Vellum Card (scrolls naturally with page) */}
            <div className="hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea] p-2 space-y-1.5">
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

                <div className="inline-flex hud-cut-sm hud-outline hud-border-ink-soft bg-[#f4efe2] p-0.5 gap-0.5 shrink-0">
                  {(['5v5', '6v6', '7v7'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      disabled={Boolean(ctrl.receipt)}
                      onClick={() => ctrl.setSquadFormat(fmt)}
                      className={`h-5 px-2.5 hud-cut-sm font-wc-mono text-[10.5px] font-medium transition-colors cursor-pointer disabled:cursor-default ${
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

              <div className="overflow-hidden hud-card-sm hud-frame hud-border-ink-soft">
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

            {/* Step 2: Scrollable Photo Timeslots */}
            {ctrl.step === 2 && (
              <div className="space-y-3 enter-rise">
                <SlotGrid
                  listHeightClass="max-h-[66dvh] sm:max-h-[540px]"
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
                  <div className="flex items-start gap-2 hud-card-sm hud-frame hud-border-rust bg-[#c8442a]/[0.08] p-3 text-xs text-[#9c2f1b]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#c8442a]" strokeWidth={1.6} />
                    <span>{ctrl.errorMsg}</span>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Airline-Style Matchday Gear Add-ons (Optional) */}
            {ctrl.step === 3 && !ctrl.receipt && ctrl.startMinute !== null && (
              <div className="hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea] p-4 space-y-4 enter-rise">
                <AddonsStepPicker
                  addons={ctrl.addons}
                  quantities={ctrl.addonQuantities}
                  addonsAmount={ctrl.addonsAmount}
                  onChangeQty={ctrl.setAddonQuantity}
                  onClearAll={ctrl.clearAddons}
                />
              </div>
            )}

            {/* Step 4: Team & Contact + Final Confirm */}
            {ctrl.step === 4 && !ctrl.receipt && ctrl.startMinute !== null && (
              <form
                onSubmit={(e) => ctrl.handleConfirmBooking(e, { redirectOnErrorStep: true })}
                className="hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea] p-4 space-y-4 enter-rise"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#221f1b]/10">
                  <h2 className="font-wc-serif text-2xl font-semibold text-[#221f1b]">
                    Team &amp; confirm
                  </h2>
                  <span className="font-wc-mono text-base font-medium text-[#2b6b49]">
                    {formatINR(ctrl.totalAmount)}
                  </span>
                </div>

                {/* Compact Match Summary */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] p-2.5">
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
                    <p className="font-medium text-[#221f1b] mt-1">
                      {formatDisplayDate(ctrl.selectedDate)}
                    </p>
                  </div>

                  <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] p-2.5">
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
                    <p className="font-wc-mono font-medium text-[#221f1b] mt-1">
                      {formatMinuteRange(ctrl.startMinute, ctrl.durationMinutes)}
                    </p>
                    <p className="font-wc-mono text-[10.5px] text-[#7a7062] mt-0.5">
                      {formatDurationLabel(ctrl.durationMinutes)} · {formatINR(ctrl.pitchAmount)}
                    </p>
                  </div>

                  <div className="col-span-2 flex items-center justify-between gap-2 hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 text-[#5c5347] truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#7a7062] shrink-0" strokeWidth={1.5} />
                      <span className="font-medium text-[#221f1b] truncate">{activePitch.name}</span>
                    </span>
                    <span className="font-wc-mono text-[11px] text-[#7a7062] shrink-0">
                      {ctrl.squadFormat} · {formatINR(ctrl.perPlayerSplit)}/player
                    </span>
                  </div>

                  {/* Selected Add-ons Breakdown (editable back to Step 3) */}
                  <div className="col-span-2 hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] px-3 py-2 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#7a7062]">Matchday add-ons</span>
                      <button
                        type="button"
                        onClick={() => ctrl.goToStep(3)}
                        className="text-[#2b6b49] text-[11px] font-medium cursor-pointer"
                      >
                        {ctrl.selectedAddons.length > 0 ? 'Edit' : '+ Add gear'}
                      </button>
                    </div>
                    {ctrl.selectedAddons.length > 0 ? (
                      <div className="space-y-0.5">
                        {ctrl.selectedAddons.map((item) => (
                          <div key={item.addon_id} className="flex items-center justify-between gap-2">
                            <span className="text-[#221f1b] truncate">
                              <span className="font-wc-mono font-medium text-[#2b6b49]">
                                {item.qty}×
                              </span>{' '}
                              {item.name}
                            </span>
                            <span className="font-wc-mono text-[#221f1b] shrink-0">
                              +{formatINR(item.subtotal)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#857a68]">Pitch only (no rental gear)</p>
                    )}
                  </div>
                </div>

                {/* Team & Contact Details on Final Step */}
                <div className="pt-3 border-t border-[#221f1b]/10 space-y-3">
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5347]">
                    <Users className="w-3.5 h-3.5 text-[#2b6b49]" strokeWidth={1.6} />
                    <span>Team &amp; contact details</span>
                  </p>
                  <TeamContactFields
                    idPrefix="mob"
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

                <div className="flex items-center gap-2.5 hud-card-sm hud-frame hud-border-forest bg-[#2b6b49]/[0.08] px-3.5 py-3 text-xs text-[#221f1b]">
                  <Banknote className="w-4 h-4 text-[#2b6b49] shrink-0" strokeWidth={1.6} />
                  <span>
                    Pay <span className="font-wc-mono font-semibold">{formatINR(ctrl.totalAmount)}</span>{' '}
                    at the turf counter on arrival · ₹0 online fee
                  </span>
                </div>

                {ctrl.errorMsg && (
                  <div className="flex items-start gap-2 hud-card-sm hud-frame hud-border-rust bg-[#c8442a]/[0.08] p-3 text-xs text-[#9c2f1b]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#c8442a]" strokeWidth={1.6} />
                    <span>{ctrl.errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={ctrl.submitting}
                  className="flex w-full h-12 items-center justify-center gap-2 hud-cut hud-sheen bg-[#2b6b49] hover:bg-[#23593c] disabled:bg-[#dfd7c5] disabled:text-[#8c8172] px-5 text-sm font-medium text-[#f4efe2] transition-colors cursor-pointer disabled:cursor-not-allowed active:scale-[0.98]"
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
                    className="h-10 hud-cut hud-outline hud-border-ink bg-[#f8f4ea] px-5 text-xs font-medium text-[#221f1b] cursor-pointer"
                  >
                    Back to {venue.name}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mobile Fixed Bottom Continue Pill (Steps 2 & 3) */}
        {(ctrl.step === 2 || ctrl.step === 3) && !ctrl.receipt && (
          <div className="fixed bottom-3 inset-x-3 z-30 safe-bottom">
            <div className="mx-auto max-w-2xl flex items-center justify-between gap-3 hud-cut hud-outline hud-border-ink bg-[#f8f4ea]/96 backdrop-blur-xl pl-5 pr-2.5 py-2 shadow-[0_12px_32px_rgba(34,31,27,0.18)]">
              <div className="min-w-0">
                {ctrl.startMinute !== null ? (
                  <>
                    <p className="font-wc-mono text-xs font-medium text-[#221f1b] truncate">
                      {ctrl.step === 3 && ctrl.addonsAmount > 0
                        ? `Pitch ${formatINR(ctrl.pitchAmount)} + Gear ${formatINR(ctrl.addonsAmount)}`
                        : formatMinuteRange(ctrl.startMinute, ctrl.durationMinutes)}
                    </p>
                    <p className="font-wc-mono text-[11px] text-[#2b6b49]">
                      Total {formatINR(ctrl.totalAmount)} · {formatDurationLabel(ctrl.durationMinutes)}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#5c5347]">Tap a kickoff slot above</p>
                )}
              </div>

              {ctrl.step === 2 ? (
                <button
                  type="button"
                  disabled={ctrl.startMinute === null}
                  onClick={ctrl.handleContinueFromStep2}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 hud-cut-sm hud-sheen bg-[#2b6b49] hover:bg-[#23593c] disabled:bg-[#dfd7c5] disabled:text-[#8c8172] px-4 text-xs font-medium text-[#f4efe2] transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={ctrl.handleContinueFromStep3}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 hud-cut-sm hud-sheen bg-[#2b6b49] hover:bg-[#23593c] px-4 text-xs font-medium text-[#f4efe2] transition-colors cursor-pointer"
                >
                  <span>{ctrl.addonsAmount > 0 ? 'Continue' : 'Skip'}</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default MobileBookingView;
