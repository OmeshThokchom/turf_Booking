import { Ban, Loader2, LockOpen, Plus } from 'lucide-react';
import {
  formatDisplayDate,
  formatHour,
  formatINR,
  formatMinuteOfDay,
  formatMinuteRange,
  formatShortDay,
  getBookingDurationMinutes,
  getBookingStartMinute,
  getHourlyPrice,
  type Booking,
  type Pitch,
  type SlotReservation,
  type VenueSettings,
} from '@shared';
import type { SlotSessionFilter } from '../SlotsTab';

interface DesktopSlotsViewProps {
  venue: VenueSettings;
  pitches: Pitch[];
  activePitch: Pitch;
  dateStrip: string[];
  selectedDate: string;
  sessionFilter: SlotSessionFilter;
  slotMinutes: number[];
  filteredSlots: number[];
  resByMinute: Map<number, SlotReservation>;
  bookingById: Map<string, Booking>;
  loadingSlots: boolean;
  onSelectPitch: (pitchId: string) => void;
  onSelectDate: (dateStr: string) => void;
  onSelectSession: (filter: SlotSessionFilter) => void;
  onBookSlot: (slotMinute: number) => void;
  onToggleBlock: (slotMinute: number) => void;
}

export function DesktopSlotsView({
  venue,
  pitches,
  activePitch,
  dateStrip,
  selectedDate,
  sessionFilter,
  slotMinutes,
  filteredSlots,
  resByMinute,
  bookingById,
  loadingSlots,
  onSelectPitch,
  onSelectDate,
  onSelectSession,
  onBookSlot,
  onToggleBlock,
}: DesktopSlotsViewProps) {
  let bookedCount = 0;
  let blockedCount = 0;
  for (const m of slotMinutes) {
    const r = resByMinute.get(m);
    if (!r) continue;
    if (r.reservation_type === 'blocked') blockedCount++;
    else bookedCount++;
  }
  const openCount = Math.max(0, slotMinutes.length - bookedCount - blockedCount);
  const bookedPct =
    slotMinutes.length > 0 ? Math.round((bookedCount / slotMinutes.length) * 100) : 0;

  return (
    <div className="grid grid-cols-12 gap-5 items-start">
      {/* LEFT 9 COLS: Multi-Column 30-Min Slot Grid */}
      <div className="col-span-9 space-y-4 min-w-0">
        {/* Top Controls Toolbar */}
        <div className="admin-glass flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.09] bg-[#16171a] px-4 py-3">
          <div className="flex items-center gap-2 flex-wrap">
            {pitches.length > 1 && (
              <div className="flex items-center gap-1 pr-2 mr-1 border-r border-white/[0.08]">
                {pitches.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPitch(p.id)}
                    className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                      p.id === activePitch.id
                        ? 'bg-[#2bb673] text-[#111214]'
                        : 'text-[#8e9098] hover:text-white'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}

            {(
              [
                { id: 'all', label: 'All day' },
                { id: 'morning', label: 'Morning' },
                { id: 'afternoon', label: 'Afternoon' },
                { id: 'evening', label: 'Evening lights' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectSession(tab.id)}
                className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                  sessionFilter === tab.id
                    ? 'bg-[#ededed] text-[#111214]'
                    : 'text-[#8e9098] hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#85858b]">
            {loadingSlots && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2bb673]" />}
            <span className="font-mono-num">
              {formatDisplayDate(selectedDate)} · {filteredSlots.length} slots
            </span>
          </div>
        </div>

        {/* 30-Min Slot Tile Grid */}
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredSlots.map((slotMin) => {
            const res = resByMinute.get(slotMin);
            const booking = res?.booking_id ? bookingById.get(res.booking_id) : undefined;
            const hourlyRate = getHourlyPrice(
              activePitch,
              selectedDate,
              Math.floor(slotMin / 60),
              venue.floodlight_start_hour
            );
            const isFloodlight = Math.floor(slotMin / 60) >= venue.floodlight_start_hour;

            const statusBorder =
              res?.reservation_type === 'confirmed'
                ? 'border-[#2bb673]/30 bg-[#161f1a]'
                : res?.reservation_type === 'pending'
                  ? 'border-[#d99b38]/35 bg-[#1d1a14]'
                  : res?.reservation_type === 'blocked'
                    ? 'border-white/[0.06] bg-[#141518] opacity-80'
                    : 'admin-glass border-white/[0.09] bg-[#16171a] hover:border-white/[0.18]';

            const dotClass =
              res?.reservation_type === 'confirmed'
                ? 'bg-[#2bb673]'
                : res?.reservation_type === 'pending'
                  ? 'bg-[#d99b38]'
                  : res?.reservation_type === 'blocked'
                    ? 'bg-[#74767e]'
                    : 'bg-[#2bb673]/45';

            return (
              <div
                key={slotMin}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${statusBorder}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                      <span className="font-mono-num text-sm font-semibold text-[#ededed]">
                        {formatMinuteOfDay(slotMin)}
                      </span>
                    </div>
                    <p className="font-mono-num text-[11px] text-[#7c7e86] mt-0.5">
                      {formatINR(hourlyRate)}/hr · {isFloodlight ? 'Lights' : 'Day'}
                    </p>
                  </div>

                  {!res && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onBookSlot(slotMin)}
                        className="h-7 inline-flex items-center gap-1 rounded-lg bg-[#ededed] hover:bg-white px-2.5 text-[11px] font-medium text-[#111214] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" strokeWidth={1.8} />
                        <span>Book</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBlock(slotMin)}
                        title="Block 30-min slot"
                        className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#111214] hover:bg-[#23252a] text-[#85858b] hover:text-white transition-colors cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" strokeWidth={1.6} />
                      </button>
                    </div>
                  )}

                  {res?.reservation_type === 'blocked' && (
                    <button
                      type="button"
                      onClick={() => onToggleBlock(slotMin)}
                      className="h-7 inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-[#222429] hover:bg-[#2c2f36] px-2.5 text-[11px] font-medium text-[#ededed] transition-colors cursor-pointer"
                    >
                      <LockOpen className="w-3 h-3 text-[#a1a1a6]" strokeWidth={1.6} />
                      <span>Unblock</span>
                    </button>
                  )}
                </div>

                <div className="min-w-0 pt-2 border-t border-white/[0.06] text-xs">
                  {res ? (
                    res.reservation_type === 'blocked' ? (
                      <p className="text-[#8e9098] truncate">Blocked · {res.block_reason}</p>
                    ) : booking ? (
                      <div className="min-w-0">
                        <p className="font-medium text-[#ededed] truncate">
                          {booking.team_name?.trim()
                            ? `${booking.team_name.trim()} · ${booking.customer_name}`
                            : booking.customer_name}
                        </p>
                        <p className="font-mono-num text-[11px] text-[#85858b] truncate mt-0.5">
                          {formatMinuteRange(
                            getBookingStartMinute(booking),
                            getBookingDurationMinutes(booking)
                          )}{' '}
                          · {booking.status}
                        </p>
                      </div>
                    ) : (
                      <p className="text-[#a1a1a6] capitalize">{res.reservation_type}</p>
                    )
                  ) : (
                    <p className="text-[#4cc38a]/80">Available for walk-in</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT 3 COLS: Sticky Day Calendar & Occupancy Sidebar */}
      <div className="col-span-3 sticky top-[76px] space-y-4">
        {/* Date Selector Grid */}
        <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#e4e4e7]">Select date</p>
            <span className="font-mono-num text-[11px] text-[#74767e]">14 days</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {dateStrip.map((d, i) => {
              const { weekday, day } = formatShortDay(d);
              const active = d === selectedDate;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onSelectDate(d)}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-[#ededed] bg-[#ededed] text-[#111214] font-medium'
                      : 'border-white/[0.07] bg-[#121316] text-[#a1a1a6] hover:border-white/[0.16] hover:text-white'
                  }`}
                >
                  <span className={active ? 'text-[#111214]/75' : 'text-[#74767e]'}>
                    {i === 0 ? 'Today' : weekday}
                  </span>
                  <span className="font-mono-num font-semibold">{day}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Day Utilization Summary */}
        <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#e4e4e7]">Day utilization</span>
            <span className="font-mono-num text-[#4cc38a]">{bookedPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#24262b]">
            <div className="h-full bg-[#2bb673]" style={{ width: `${bookedPct}%` }} />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="rounded-lg bg-[#121316] border border-white/[0.06] py-2">
              <p className="font-mono-num text-sm font-semibold text-[#4cc38a]">{openCount}</p>
              <p className="text-[10px] text-[#74767e]">Open</p>
            </div>
            <div className="rounded-lg bg-[#121316] border border-white/[0.06] py-2">
              <p className="font-mono-num text-sm font-semibold text-white">{bookedCount}</p>
              <p className="text-[10px] text-[#74767e]">Booked</p>
            </div>
            <div className="rounded-lg bg-[#121316] border border-white/[0.06] py-2">
              <p className="font-mono-num text-sm font-semibold text-[#85858b]">{blockedCount}</p>
              <p className="text-[10px] text-[#74767e]">Blocked</p>
            </div>
          </div>

          <p className="font-mono-num text-[11px] text-[#74767e] pt-1 border-t border-white/[0.06]">
            Floodlights start {formatHour(venue.floodlight_start_hour)}
          </p>
        </div>
      </div>
    </div>
  );
}
