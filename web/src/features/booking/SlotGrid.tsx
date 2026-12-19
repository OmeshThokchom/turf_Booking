import { useMemo } from 'react';
import {
  Clock,
  CloudRain,
  Dumbbell,
  Loader2,
  Lock,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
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
import { resolveSlotVisual, type SlotVisualKind } from './slotStatus';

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

function renderStatusIcon(kind: SlotVisualKind) {
  switch (kind) {
    case 'booked':
      return <Lock className="w-3 h-3 shrink-0 text-[#c8442a]" strokeWidth={2} />;
    case 'training':
      return <Dumbbell className="w-3 h-3 shrink-0 text-[#2c5aa0]" strokeWidth={2} />;
    case 'pending':
      return <Clock className="w-3 h-3 shrink-0 text-[#c9842c]" strokeWidth={2} />;
    case 'weather':
      return <CloudRain className="w-3 h-3 shrink-0 text-[#5c5347]" strokeWidth={2} />;
    case 'maintenance':
    case 'blocked':
      return <Wrench className="w-3 h-3 shrink-0 text-[#6d6356]" strokeWidth={2} />;
    case 'event':
      return <Sparkles className="w-3 h-3 shrink-0 text-[#7a428f]" strokeWidth={2} />;
    default:
      return null;
  }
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
          : 'hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea]/92 p-3 sm:p-4 space-y-3'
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
              className={`h-7 shrink-0 hud-cut-sm hud-outline px-3 text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
                sessionFilter === tab.id
                  ? 'hud-border-ink bg-[#221f1b] text-[#f4efe2]'
                  : 'hud-border-ink-soft bg-[#f4efe2] text-[#5c5347] hover:text-[#221f1b]'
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
        <div className="flex items-center justify-between gap-2 hud-cut-sm hud-outline hud-border-forest bg-[#2b6b49]/[0.09] px-3.5 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 rotate-45 bg-[#2b6b49] shrink-0" />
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

      {/* Scrollable Photo-Backed Small Timeslot Cards (chains scroll to page at top/bottom) */}
      <div
        className={`${
          listHeightClass || 'max-h-[44dvh] sm:max-h-[360px] lg:max-h-[400px]'
        } overflow-y-auto overscroll-y-auto pr-0.5 -mr-0.5 desktop-scroll`}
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

            const spec = resolveSlotVisual({
              res,
              past,
              isStart,
              inRange,
              orphanGap,
              hourlyLabel: `${formatINR(hourlyRate)}/hr`,
              sessionLabel: session.label,
            });
            const statusIcon = renderStatusIcon(spec.kind);

            return (
              <button
                key={slotMin}
                type="button"
                disabled={spec.disabled}
                onClick={() => onSelectSlot(slotMin)}
                style={spec.stripeCss ? { backgroundImage: spec.stripeCss } : undefined}
                className={`group relative overflow-hidden flex flex-col justify-between hud-card-sm hud-frame px-3 py-2.5 min-h-[66px] text-left transition-all duration-150 ${spec.cardClass}`}
              >
                {spec.showPhoto && (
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
                  <span className={`font-wc-mono text-[13px] font-medium ${spec.timeClass}`}>
                    {formatMinuteOfDay(slotMin)}
                  </span>
                  {statusIcon ?? (
                    <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${spec.dotClass}`} />
                  )}
                </div>

                <div className="relative z-10 mt-2 flex w-full items-center justify-between gap-1 text-[11px]">
                  <span className={`font-wc-mono truncate ${spec.badgeClass}`}>
                    {spec.badgeLabel}
                  </span>
                  <span className={`truncate text-[10.5px] ${spec.subClass}`}>
                    {spec.subLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Smart Legend Strip */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#221f1b]/10 pt-2 font-wc-mono text-[10px] text-[#6d6356]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#4ade80]" />
          Open
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-[#c8442a]" />
          Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-[#2c5aa0]" />
          Training
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-[#d48b28]" />
          On hold
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-[#6d6356]" />
          Arena block
        </span>
      </div>
    </div>
  );
}
