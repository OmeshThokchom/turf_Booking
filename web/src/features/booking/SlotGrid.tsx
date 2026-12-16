import { useMemo } from 'react';
import { Loader2, Minus, Plus, X } from 'lucide-react';
import {
  formatDurationLabel,
  formatINR,
  formatMinuteOfDay,
  formatMinuteRange,
  getHourlyPrice,
  type Pitch,
  type SlotReservation,
  type VenueSettings,
} from '@shared';

export type SessionKey = 'sunrise' | 'daylight' | 'golden' | 'night';
export type SessionFilter = 'all' | SessionKey;

interface SessionMeta {
  key: SessionKey;
  label: string;
  image: string;
}

const SESSION_META: Record<SessionKey, SessionMeta> = {
  sunrise: {
    key: 'sunrise',
    label: 'Sunrise',
    image: '/images/slot-sunrise.jpg',
  },
  daylight: {
    key: 'daylight',
    label: 'Daylight',
    image: '/images/slot-daylight.jpg',
  },
  golden: {
    key: 'golden',
    label: 'Golden hr',
    image: '/images/slot-golden-hour.jpg',
  },
  night: {
    key: 'night',
    label: 'Night lights',
    image: '/images/slot-night-lights.jpg',
  },
};

export function getSessionMeta(slotMinute: number, floodlightMinute: number): SessionMeta {
  const goldenStart = Math.max(15 * 60, floodlightMinute - 60);
  const nightStart = Math.max(18 * 60, floodlightMinute + 60);

  if (slotMinute < 12 * 60) return SESSION_META.sunrise;
  if (slotMinute < goldenStart) return SESSION_META.daylight;
  if (slotMinute < nightStart) return SESSION_META.golden;
  return SESSION_META.night;
}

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
  sessionFilter: SessionFilter;
  onSessionFilterChange: (filter: SessionFilter) => void;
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
  sessionFilter,
  onSessionFilterChange,
  onSelectSlot,
  onChangeDuration,
  onClearSelection,
}: SlotGridProps) {
  const floodlightMinute = venue.floodlight_start_hour * 60;

  const filteredSlots = useMemo(() => {
    return slotMinutes.filter((m) => {
      if (sessionFilter === 'all') return true;
      return getSessionMeta(m, floodlightMinute).key === sessionFilter;
    });
  }, [slotMinutes, sessionFilter, floodlightMinute]);

  const sessionTabs: Array<{ id: SessionFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'sunrise', label: 'Sunrise' },
    { id: 'daylight', label: 'Day' },
    { id: 'golden', label: 'Golden hr' },
    { id: 'night', label: 'Night' },
  ];

  const canDecreaseDuration = durationMinutes > 60;
  const canIncreaseDuration =
    startMinute !== null
      ? durationMinutes + 30 <= Math.min(360, maxAvailableDuration)
      : durationMinutes + 30 <= 360;

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#17181b] p-4 sm:p-5 space-y-4">
      {/* Compact Top Controls: Lighting Filter + Quick Duration Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {sessionTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSessionFilterChange(tab.id)}
              className={`h-8 shrink-0 rounded-lg px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                sessionFilter === tab.id
                  ? 'bg-[#ededee] text-[#111214]'
                  : 'bg-[#111214] text-[#a1a3a8] border border-white/[0.08] hover:text-[#ededee]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {loading && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7c7f87]" strokeWidth={1.5} />
          )}
          <div className="inline-flex items-center rounded-lg border border-white/[0.1] bg-[#111214]">
            <button
              type="button"
              disabled={!canDecreaseDuration}
              onClick={() => onChangeDuration(durationMinutes - 30)}
              aria-label="Decrease duration by 30 minutes"
              className="h-8 w-7 inline-flex items-center justify-center text-[#a1a3a8] hover:text-[#ededee] disabled:text-[#3e4047] cursor-pointer disabled:cursor-not-allowed"
            >
              <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <span className="px-2 font-mono-num text-xs font-medium text-[#ededee] min-w-[54px] text-center">
              {formatDurationLabel(durationMinutes)}
            </span>
            <button
              type="button"
              disabled={!canIncreaseDuration}
              onClick={() => onChangeDuration(durationMinutes + 30)}
              aria-label="Increase duration by 30 minutes"
              className="h-8 w-7 inline-flex items-center justify-center text-[#a1a3a8] hover:text-[#ededee] disabled:text-[#3e4047] cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      {/* Compact Selected Range Pill (only when a kickoff is active) */}
      {startMinute !== null && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#2bb673]/30 bg-[#2bb673]/10 px-3.5 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 rounded-full bg-[#2bb673] shrink-0" />
            <span className="font-mono-num text-xs font-medium text-[#ededee] truncate">
              {formatMinuteRange(startMinute, durationMinutes)}
            </span>
            <span className="font-mono-num text-xs text-[#2bb673] shrink-0">
              · {formatDurationLabel(durationMinutes)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClearSelection}
            className="inline-flex items-center gap-1 text-xs text-[#a1a3a8] hover:text-[#ededee] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Clear</span>
          </button>
        </div>
      )}

      {/* Scrollable Photo-Backed Small Timeslot Cards (keeps 3D stadium pinned in view on mobile & balanced on desktop!) */}
      <div className="max-h-[38dvh] sm:max-h-[340px] lg:max-h-[400px] overflow-y-auto overscroll-contain pr-0.5 -mr-0.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pb-1">
        {filteredSlots.map((slotMin) => {
          const res = reservationByMinute.get(slotMin);
          const past = isSlotPast(slotMin);
          const inRange =
            startMinute !== null &&
            slotMin >= startMinute &&
            slotMin < startMinute + durationMinutes;
          const isStart = startMinute === slotMin;
          const session = getSessionMeta(slotMin, floodlightMinute);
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
            'border-white/[0.12] hover:border-white/[0.28] bg-[#16181b] text-[#ffffff] cursor-pointer';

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
              'border-[#2bb673] bg-[#16271e] text-[#ededee] ring-1 ring-[#2bb673]/35 cursor-pointer active:scale-[0.98]';
          }

          const showPhoto = !disabled && !isStart;

          return (
            <button
              key={slotMin}
              type="button"
              disabled={disabled}
              onClick={() => onSelectSlot(slotMin)}
              className={`group relative overflow-hidden flex flex-col justify-between rounded-xl border px-3 py-2.5 min-h-[66px] text-left transition-all duration-150 ${btnClass}`}
            >
              {showPhoto && (
                <>
                  <img
                    src={session.image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                      inRange ? 'opacity-45' : 'opacity-65 group-hover:opacity-80'
                    }`}
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: inRange
                        ? 'linear-gradient(180deg, rgba(16,40,28,0.62) 0%, rgba(16,38,27,0.88) 100%)'
                        : 'linear-gradient(180deg, rgba(14,15,18,0.42) 0%, rgba(14,15,18,0.88) 100%)',
                    }}
                  />
                </>
              )}

              <div className="relative z-10 flex w-full items-center justify-between gap-2">
                <span className="font-mono-num text-[13px] font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                  {formatMinuteOfDay(slotMin)}
                </span>
                <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotClass}`} />
              </div>

              <div className="relative z-10 mt-2 flex w-full items-center justify-between gap-1 text-[11px]">
                <span
                  className={`font-mono-num ${
                    isStart
                      ? 'font-medium text-[#111214]'
                      : inRange
                      ? 'font-medium text-[#2bb673]'
                      : disabled
                      ? ''
                      : 'font-medium text-[#ededee]'
                  }`}
                >
                  {rightLabel}
                </span>
                {!disabled && (
                  <span
                    className={`truncate ${
                      isStart
                        ? 'text-[#111214]/75'
                        : inRange
                        ? 'text-[#c9d3ce]'
                        : 'text-[#c4c8cf]'
                    }`}
                  >
                    {session.label}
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
