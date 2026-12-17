import { useMemo } from 'react';
import { Loader2, X } from 'lucide-react';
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
  reservationByMinute: Map<number, SlotReservation>;
  isSlotPast: (slotMinute: number) => boolean;
  canStartAt: (slotMinute: number) => boolean;
  canExtendTo: (slotMinute: number) => boolean;
  loading: boolean;
  sessionFilter: SessionFilter;
  onSessionFilterChange: (filter: SessionFilter) => void;
  onSelectSlot: (slotMinute: number) => void;
  onClearSelection: () => void;
  /** Optional class override for the scrollable slot list container */
  listHeightClass?: string;
  /** Render borderless inside a parent card wrapper */
  embedded?: boolean;
}

export function SlotGrid({
  venue,
  pitch,
  selectedDate,
  slotMinutes,
  startMinute,
  durationMinutes,
  reservationByMinute,
  isSlotPast,
  canStartAt,
  canExtendTo,
  loading,
  sessionFilter,
  onSessionFilterChange,
  onSelectSlot,
  onClearSelection,
  listHeightClass,
  embedded = false,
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
    { id: 'golden', label: 'Golden' },
    { id: 'night', label: 'Night' },
  ];

  return (
    <div
      className={
        embedded
          ? 'flex flex-col flex-1 min-h-0 space-y-2.5'
          : 'rounded-2xl border border-[#221f1b]/14 bg-[#f8f4ea]/92 p-3 sm:p-4 space-y-3 shadow-[0_10px_28px_rgba(34,31,27,0.05)]'
      }
    >
      {/* Clean Single-Row Lighting Session Tabs */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 py-0.5">
          {sessionTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSessionFilterChange(tab.id)}
              className={`h-7 shrink-0 rounded-full px-3 text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
                sessionFilter === tab.id
                  ? 'bg-[#221f1b] text-[#f4efe2]'
                  : 'bg-[#f4efe2] text-[#5c5347] border border-[#221f1b]/14 hover:border-[#221f1b]/35 hover:text-[#221f1b]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading && (
          <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin text-[#7a7062]" strokeWidth={1.6} />
        )}
      </div>

      {/* Compact Selected Range Pill (only when a kickoff is active) */}
      {startMinute !== null && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#2b6b49]/30 bg-[#2b6b49]/[0.09] px-3.5 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 rounded-full bg-[#2b6b49] shrink-0" />
            <span className="font-wc-mono text-xs font-medium text-[#221f1b] truncate">
              {formatMinuteRange(startMinute, durationMinutes)}
            </span>
            <span className="font-wc-mono text-xs text-[#2b6b49] shrink-0">
              · {formatDurationLabel(durationMinutes)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClearSelection}
            className="inline-flex items-center gap-1 text-xs text-[#5c5347] hover:text-[#221f1b] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>Clear</span>
          </button>
        </div>
      )}

      {/* Scrollable Photo-Backed Small Timeslot Cards */}
      <div
        className={`${
          listHeightClass || 'max-h-[44dvh] sm:max-h-[360px] lg:max-h-[400px]'
        } overflow-y-auto overscroll-contain pr-0.5 -mr-0.5 desktop-scroll`}
      >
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
            let dotClass = 'bg-[#4ade80]';
            let btnClass =
              'border-[#221f1b]/22 hover:border-[#221f1b]/55 bg-[#1b221e] text-[#faf6ec] cursor-pointer';

            if (past) {
              rightLabel = 'Past';
              dotClass = 'bg-[#bdb3a1]';
              btnClass = 'border-[#221f1b]/08 bg-[#ece4d3] text-[#9b907e] cursor-not-allowed';
            } else if (res?.reservation_type === 'pending') {
              rightLabel = 'Held';
              dotClass = 'bg-[#c9842c]';
              btnClass = 'border-[#c9842c]/30 bg-[#efe5d0] text-[#7c6138] cursor-not-allowed';
            } else if (res?.reservation_type === 'confirmed' || res?.reservation_type === 'blocked') {
              rightLabel = res.reservation_type === 'blocked' ? 'Reserved' : 'Booked';
              dotClass = 'bg-[#a69b89]';
              btnClass = 'border-[#221f1b]/10 bg-[#e9e0cd] text-[#847968] cursor-not-allowed';
            } else if (orphanGap) {
              rightLabel = '30m gap';
              dotClass = 'bg-[#bdb3a1]';
              btnClass = 'border-[#221f1b]/08 bg-[#ece4d3] text-[#9b907e] cursor-not-allowed';
            } else if (isStart) {
              rightLabel = 'Kickoff';
              dotClass = 'bg-[#f4efe2]';
              btnClass =
                'border-[#1f5237] bg-[#2b6b49] text-[#f4efe2] shadow-[0_6px_16px_rgba(43,107,73,0.28)] cursor-pointer active:scale-[0.98]';
            } else if (inRange) {
              rightLabel = 'Included';
              dotClass = 'bg-[#7ee0a8]';
              btnClass =
                'border-[#2b6b49] bg-[#1e4b33] text-[#f4efe2] ring-1 ring-[#2b6b49]/40 cursor-pointer active:scale-[0.98]';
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
                        inRange ? 'opacity-45' : 'opacity-72 group-hover:opacity-85'
                      }`}
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: inRange
                          ? 'linear-gradient(180deg, rgba(22,58,39,0.58) 0%, rgba(22,58,39,0.88) 100%)'
                          : 'linear-gradient(180deg, rgba(22,20,17,0.34) 0%, rgba(22,20,17,0.84) 100%)',
                      }}
                    />
                  </>
                )}

                <div className="relative z-10 flex w-full items-center justify-between gap-2">
                  <span
                    className={`font-wc-mono text-[13px] font-medium ${
                      disabled ? '' : 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]'
                    }`}
                  >
                    {formatMinuteOfDay(slotMin)}
                  </span>
                  <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotClass}`} />
                </div>

                <div className="relative z-10 mt-2 flex w-full items-center justify-between gap-1 text-[11px]">
                  <span
                    className={`font-wc-mono ${
                      isStart
                        ? 'font-medium text-[#f4efe2]'
                        : inRange
                        ? 'font-medium text-[#a8ecc5]'
                        : disabled
                        ? ''
                        : 'font-medium text-[#faf6ec]'
                    }`}
                  >
                    {rightLabel}
                  </span>
                  {!disabled && (
                    <span
                      className={`truncate ${
                        isStart
                          ? 'text-[#f4efe2]/80'
                          : inRange
                          ? 'text-[#d5e8dd]'
                          : 'text-[#dfd9cc]'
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
