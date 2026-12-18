import { Loader2 } from 'lucide-react';
import {
  formatDisplayDate,
  formatShortDay,
  getHourlyPrice,
  type Booking,
  type Pitch,
  type SlotReservation,
  type VenueSettings,
} from '@shared';
import { hapticTap } from '../../../lib/native';
import { SlotRow } from '../SlotRow';
import type { SlotSessionFilter } from '../SlotsTab';

interface MobileSlotsViewProps {
  venue: VenueSettings;
  pitches: Pitch[];
  activePitch: Pitch;
  dateStrip: string[];
  selectedDate: string;
  sessionFilter: SlotSessionFilter;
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

export function MobileSlotsView({
  venue,
  pitches,
  activePitch,
  dateStrip,
  selectedDate,
  sessionFilter,
  filteredSlots,
  resByMinute,
  bookingById,
  loadingSlots,
  onSelectPitch,
  onSelectDate,
  onSelectSession,
  onBookSlot,
  onToggleBlock,
}: MobileSlotsViewProps) {
  return (
    <div className="space-y-4">
      {pitches.length > 1 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {pitches.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                hapticTap();
                onSelectPitch(p.id);
              }}
              className={`shrink-0 h-8 rounded-lg border px-3 text-xs font-medium cursor-pointer ${
                p.id === activePitch.id
                  ? 'border-[#ededed] bg-[#ededed] text-[#141415]'
                  : 'border-white/[0.08] bg-[#19191b] text-[#a1a1a6]'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-[#a1a1a6]">
            {formatDisplayDate(selectedDate)} · 30-min grid
          </span>
          {loadingSlots && <Loader2 className="w-4 h-4 animate-spin text-[#85858b]" strokeWidth={1.5} />}
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {dateStrip.map((d, i) => {
            const { weekday, day } = formatShortDay(d);
            const active = d === selectedDate;
            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  hapticTap();
                  onSelectDate(d);
                }}
                className={`flex min-w-[56px] flex-col items-center rounded-lg border py-2 px-2 shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#ededed] bg-[#ededed] text-[#141415]'
                    : 'admin-glass-subtle border-white/[0.09] bg-[#19191b] text-[#a1a1a6]'
                }`}
              >
                <span className={`text-[11px] ${active ? 'text-[#141415]/70' : 'text-[#85858b]'}`}>
                  {i === 0 ? 'Today' : weekday}
                </span>
                <span className="font-mono-num text-base font-medium leading-tight mt-0.5">
                  {day}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Session jump filter */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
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
            onClick={() => {
              hapticTap();
              onSelectSession(tab.id);
            }}
            className={`h-8 shrink-0 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
              sessionFilter === tab.id
                ? 'border-[#ededed] bg-[#ededed] text-[#141415]'
                : 'border-white/[0.08] bg-[#19191b] text-[#a1a1a6]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filteredSlots.map((slotMin) => {
          const res = resByMinute.get(slotMin);
          const booking = res?.booking_id ? bookingById.get(res.booking_id) : undefined;
          const hourlyRate = getHourlyPrice(
            activePitch,
            selectedDate,
            Math.floor(slotMin / 60),
            venue.floodlight_start_hour
          );
          return (
            <SlotRow
              key={slotMin}
              slotMinute={slotMin}
              hourlyRate={hourlyRate}
              reservation={res}
              booking={booking}
              onBook={() => {
                hapticTap();
                onBookSlot(slotMin);
              }}
              onToggleBlock={() => onToggleBlock(slotMin)}
            />
          );
        })}
      </div>
    </div>
  );
}
