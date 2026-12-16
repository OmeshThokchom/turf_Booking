import { useMemo, useState } from 'react';
import { Loader2, Minus, Plus, X } from 'lucide-react';
import {
  calculateMinuteRangeTotal,
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteOfDay,
  formatMinuteRange,
  getHourlyPrice,
  type Pitch,
  type SlotReservation,
  type VenueSettings,
} from '@shared';

type SessionFilter = 'all' | 'morning' | 'afternoon' | 'evening';

const DURATION_PRESETS = [
  { minutes: 60, label: '1 hr', hint: '1 match' },
  { minutes: 90, label: '1.5 hrs', hint: '2 quick matches' },
  { minutes: 120, label: '2 hrs', hint: '2 matches' },
  { minutes: 150, label: '2.5 hrs', hint: 'Extended' },
  { minutes: 180, label: '3 hrs', hint: '3 matches' },
  { minutes: 240, label: '4 hrs', hint: 'Mini league' },
] as const;

interface SlotGridProps {
  venue: VenueSettings;
  pitch: Pitch;
  selectedDate: string;
  slotMinutes: number[];
  startMinute: number | null;
  durationMinutes: number;
  maxAvailableDuration: number;
  reservationByMinute: Map<number, SlotReservation>;
  isSlotPast: (slotMinute: number) => boolean;
  canStartAt: (slotMinute: number) => boolean;
  canExtendTo: (slotMinute: number) => boolean;
  loading: boolean;
  onSelectSlot: (slotMinute: number) => void;
  onChangeDuration: (durationMinutes: number) => void;
  onClearSelection: () => void;
}

export function SlotGrid({
  venue,
  pitch,
  selectedDate,
  slotMinutes,
  startMinute,
  durationMinutes,
  maxAvailableDuration,
  reservationByMinute,
  isSlotPast,
  canStartAt,
  canExtendTo,
  loading,
  onSelectSlot,
  onChangeDuration,
  onClearSelection,
}: SlotGridProps) {
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('all');

  const floodlightMinute = venue.floodlight_start_hour * 60;

  const filteredSlots = useMemo(() => {
    return slotMinutes.filter((m) => {
      if (sessionFilter === 'morning') return m < 12 * 60;
      if (sessionFilter === 'afternoon') return m >= 12 * 60 && m < floodlightMinute;
      if (sessionFilter === 'evening') return m >= floodlightMinute;
      return true;
    });
  }, [slotMinutes, sessionFilter, floodlightMinute]);

  const sessionTabs: Array<{ id: SessionFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'morning', label: 'Morning' },
    { id: 'afternoon', label: 'Afternoon' },
    { id: 'evening', label: 'Evening' },
  ];

  const canDecreaseDuration = durationMinutes > 60;
  const canIncreaseDuration =
    startMinute !== null
      ? durationMinutes + 30 <= Math.min(360, maxAvailableDuration)
      : durationMinutes + 30 <= 360;

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#17181b] p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
        <div className="min-w-0">
          <h3 className="text-base font-medium text-[#ededee] truncate">{pitch.name}</h3>
          <p className="text-xs text-[#7c7f87] mt-0.5">
            {formatDisplayDate(selectedDate)} · {pitch.size_label} · 30-min intervals
          </p>
        </div>
        {loading && <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[#7c7f87]" strokeWidth={1.5} />}
      </div>

      {/* Step 1: Match Duration Controls */}
      <div className="rounded-xl border border-white/[0.08] bg-[#141518] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#ededee]">
              Match duration
            </p>
            <p className="text-[11px] text-[#7c7f87] mt-0.5">
              {startMinute !== null
                ? `Kickoff ${formatMinuteOfDay(startMinute)} — choose how long your squad plays`
                : 'Pick a duration now or adjust in 30-min steps after tapping kickoff'}
            </p>
          </div>

          {/* Fine +/- 30 min stepper */}
          <div className="inline-flex items-center rounded-lg border border-white/[0.1] bg-[#111214]">
            <button
              type="button"
              disabled={!canDecreaseDuration}
              onClick={() => onChangeDuration(durationMinutes - 30)}
              aria-label="Decrease duration by 30 minutes"
              className="h-8 w-8 inline-flex items-center justify-center text-[#a1a3a8] hover:text-[#ededee] disabled:text-[#3e4047] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <span className="px-2.5 font-mono-num text-xs font-medium text-[#ededee] min-w-[62px] text-center">
              {formatDurationLabel(durationMinutes)}
            </span>
            <button
              type="button"
              disabled={!canIncreaseDuration}
              onClick={() => onChangeDuration(durationMinutes + 30)}
              aria-label="Increase duration by 30 minutes"
              className="h-8 w-8 inline-flex items-center justify-center text-[#a1a3a8] hover:text-[#ededee] disabled:text-[#3e4047] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Preset Duration Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {DURATION_PRESETS.map((preset) => {
            const active = durationMinutes === preset.minutes;
            const disabled =
              startMinute !== null && preset.minutes > maxAvailableDuration;
            const previewTotal =
              startMinute !== null && !disabled
                ? calculateMinuteRangeTotal(
                    pitch,
                    selectedDate,
                    startMinute,
                    preset.minutes,
                    venue.floodlight_start_hour
                  )
                : null;

            return (
              <button
                key={preset.minutes}
                type="button"
                disabled={disabled}
                onClick={() => onChangeDuration(preset.minutes)}
                className={`flex flex-col rounded-lg border px-3 py-2 text-left transition-colors duration-150 ${
                  disabled
                    ? 'border-white/[0.04] bg-[#111214]/60 text-[#555860] cursor-not-allowed'
                    : active
                    ? 'border-[#2bb673] bg-[#2bb673]/12 text-[#ededee] cursor-pointer'
                    : 'border-white/[0.08] bg-[#17181b] text-[#a1a3a8] hover:border-white/[0.18] hover:text-[#ededee] cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className={`font-mono-num text-xs font-medium ${
                      active ? 'text-[#2bb673]' : disabled ? 'text-[#555860]' : 'text-[#ededee]'
                    }`}
                  >
                    {preset.label}
                  </span>
                  {previewTotal !== null ? (
                    <span className="font-mono-num text-[11px] text-[#a1a3a8]">
                      {formatINR(previewTotal)}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#7c7f87] truncate">{preset.hint}</span>
                  )}
                </div>
                {startMinute !== null && (
                  <span className="font-mono-num text-[11px] text-[#7c7f87] mt-0.5">
                    {disabled
                      ? 'Slot conflict'
                      : `Ends ${formatMinuteOfDay(startMinute + preset.minutes)}`}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Range Readout */}
        {startMinute !== null && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/[0.08]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2 w-2 rounded-full bg-[#2bb673] shrink-0" />
              <span className="font-mono-num text-xs font-medium text-[#ededee]">
                {formatMinuteRange(startMinute, durationMinutes)}
              </span>
              <span className="text-xs text-[#7c7f87]">
                · {formatDurationLabel(durationMinutes)}
              </span>
            </div>
            <button
              type="button"
              onClick={onClearSelection}
              className="inline-flex items-center gap-1 text-xs text-[#a1a3a8] hover:text-[#ededee] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Clear</span>
            </button>
          </div>
        )}
      </div>

      {/* Step 2: Session Filter + Kickoff Time Grid */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-xs text-[#a1a3a8]">
            {startMinute === null
              ? 'Tap kickoff time to start'
              : 'Tap any open time to stretch end time, or tap kickoff to clear'}
          </p>

          <div className="flex flex-wrap items-center gap-1">
            {sessionTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSessionFilter(tab.id)}
                className={`h-7 shrink-0 rounded-md px-2.5 text-xs transition-colors duration-150 cursor-pointer ${
                  sessionFilter === tab.id
                    ? 'bg-[#202226] text-[#ededee] border border-white/[0.14]'
                    : 'text-[#7c7f87] hover:text-[#a1a3a8] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {filteredSlots.map((slotMin) => {
            const res = reservationByMinute.get(slotMin);
            const past = isSlotPast(slotMin);
            const inRange =
              startMinute !== null &&
              slotMin >= startMinute &&
              slotMin < startMinute + durationMinutes;
            const isStart = startMinute === slotMin;
            const isNight = slotMin >= floodlightMinute;
            const hourlyRate = getHourlyPrice(
              pitch,
              selectedDate,
              Math.floor(slotMin / 60),
              venue.floodlight_start_hour
            );

            const startable = canStartAt(slotMin);
            const extendable = canExtendTo(slotMin);
            const orphanGap = !res && !past && !inRange && !startable && !extendable;
            const disabled = Boolean(res) || past || orphanGap;

            let rightLabel = `${formatINR(hourlyRate)}/hr`;
            let dotClass = 'bg-[#2bb673]';
            let btnClass =
              'border-white/[0.08] bg-[#1c1e22] hover:border-white/[0.18] hover:bg-[#23252a] text-[#ededee] cursor-pointer';

            if (past) {
              rightLabel = 'Past';
              dotClass = 'bg-[#3e4047]';
              btnClass = 'border-white/[0.04] bg-[#141518] text-[#555860] cursor-not-allowed';
            } else if (res?.reservation_type === 'pending') {
              rightLabel = 'Held';
              dotClass = 'bg-[#d99b38]';
              btnClass = 'border-white/[0.06] bg-[#191a1d] text-[#a1a3a8] cursor-not-allowed';
            } else if (res?.reservation_type === 'confirmed' || res?.reservation_type === 'blocked') {
              rightLabel = res.reservation_type === 'blocked' ? 'Reserved' : 'Booked';
              dotClass = 'bg-[#555860]';
              btnClass = 'border-white/[0.04] bg-[#141518] text-[#6a6d75] cursor-not-allowed';
            } else if (orphanGap) {
              rightLabel = '30m gap';
              dotClass = 'bg-[#3e4047]';
              btnClass = 'border-white/[0.04] bg-[#141518] text-[#555860] cursor-not-allowed';
            } else if (isStart) {
              rightLabel = 'Kickoff';
              dotClass = 'bg-[#111214]';
              btnClass =
                'border-[#2bb673] bg-[#2bb673] text-[#111214] cursor-pointer active:scale-[0.98]';
            } else if (inRange) {
              rightLabel = 'Included';
              dotClass = 'bg-[#2bb673]';
              btnClass =
                'border-[#2bb673]/60 bg-[#2bb673]/18 text-[#ededee] cursor-pointer active:scale-[0.98]';
            }

            return (
              <button
                key={slotMin}
                type="button"
                disabled={disabled}
                onClick={() => onSelectSlot(slotMin)}
                className={`flex flex-col justify-between rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 ${btnClass}`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="font-mono-num text-[13px] font-medium">
                    {formatMinuteOfDay(slotMin)}
                  </span>
                  <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotClass}`} />
                </div>
                <div className="mt-2 flex w-full items-center justify-between text-[11px]">
                  <span
                    className={`font-mono-num ${
                      isStart
                        ? 'font-medium text-[#111214]'
                        : inRange
                        ? 'font-medium text-[#2bb673]'
                        : disabled
                        ? ''
                        : 'text-[#ededee]'
                    }`}
                  >
                    {rightLabel}
                  </span>
                  {!disabled && (
                    <span
                      className={
                        isStart
                          ? 'text-[#111214]/75'
                          : inRange
                          ? 'text-[#a1a3a8]'
                          : 'text-[#7c7f87]'
                      }
                    >
                      {isNight ? 'Lights' : 'Day'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
