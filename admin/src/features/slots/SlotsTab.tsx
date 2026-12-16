import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  addDaysToDateStr,
  formatDisplayDate,
  formatShortDay,
  getHourlyPrice,
  getIstNow,
  type Booking,
  type Pitch,
  type SlotReservation,
  type VenueSettings,
} from '@shared';
import { hapticTap } from '../../lib/native';
import {
  createWalkInBooking,
  fetchDaySlotReservations,
  toggleSlotBlock,
} from '../../services/adminService';
import { SlotRow } from './SlotRow';
import { WalkInBookingModal } from './WalkInBookingModal';

type SessionFilter = 'all' | 'morning' | 'afternoon' | 'evening';

interface SlotsTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  bookings: Booking[];
  onRefresh: () => Promise<void>;
}

export function SlotsTab({ venue, pitches, bookings, onRefresh }: SlotsTabProps) {
  const istNow = useMemo(() => getIstNow(), []);
  const dateStrip = useMemo(
    () => Array.from({ length: 14 }, (_, i) => addDaysToDateStr(istNow.dateStr, i)),
    [istNow.dateStr]
  );

  const [selectedPitchId, setSelectedPitchId] = useState(pitches[0]?.id ?? '');
  const [selectedDate, setSelectedDate] = useState(istNow.dateStr);
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('all');
  const [reservations, setReservations] = useState<SlotReservation[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [walkInMinute, setWalkInMinute] = useState<number | null>(null);
  const [savingWalkIn, setSavingWalkIn] = useState(false);

  useEffect(() => {
    if (!selectedPitchId && pitches.length > 0) setSelectedPitchId(pitches[0].id);
  }, [pitches, selectedPitchId]);

  const activePitch = pitches.find((p) => p.id === selectedPitchId) ?? pitches[0];

  const loadDaySlots = async () => {
    if (!activePitch) return;
    setLoadingSlots(true);
    try {
      const data = await fetchDaySlotReservations(activePitch.id, selectedDate);
      setReservations(data);
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    loadDaySlots();
  }, [activePitch?.id, selectedDate, bookings]);

  const floodlightMinute = venue.floodlight_start_hour * 60;

  const slotMinutes = useMemo(() => {
    const arr: number[] = [];
    for (let m = venue.open_hour * 60; m < venue.close_hour * 60; m += 30) {
      arr.push(m);
    }
    return arr;
  }, [venue.open_hour, venue.close_hour]);

  const filteredSlots = useMemo(() => {
    return slotMinutes.filter((m) => {
      if (sessionFilter === 'morning') return m < 12 * 60;
      if (sessionFilter === 'afternoon') return m >= 12 * 60 && m < floodlightMinute;
      if (sessionFilter === 'evening') return m >= floodlightMinute;
      return true;
    });
  }, [slotMinutes, sessionFilter, floodlightMinute]);

  const resByMinute = useMemo(() => {
    const m = new Map<number, SlotReservation>();
    for (const r of reservations) {
      const key = typeof r.slot_minute === 'number' ? r.slot_minute : r.slot_hour * 60;
      m.set(key, r);
    }
    return m;
  }, [reservations]);

  const bookingById = useMemo(() => {
    const m = new Map<string, Booking>();
    for (const b of bookings) m.set(b.id, b);
    return m;
  }, [bookings]);

  const handleToggleBlock = async (slotMinute: number) => {
    if (!activePitch) return;
    hapticTap(true);
    const existing = resByMinute.get(slotMinute);
    let reason = 'Maintenance or training';
    if (!existing) {
      const input = window.prompt('Block reason (e.g. Academy training, Maintenance):', reason);
      if (input === null) return;
      reason = input || reason;
    }

    try {
      await toggleSlotBlock({
        pitchId: activePitch.id,
        slotDate: selectedDate,
        slotMinute,
        reason,
      });
      await loadDaySlots();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update slot block');
    }
  };

  if (!activePitch) {
    return (
      <div className="rounded-xl border border-white/[0.08] p-6 text-center text-sm text-[#85858b]">
        Add a pitch in Settings to manage slots.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {pitches.length > 1 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {pitches.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPitchId(p.id)}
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
                  setSelectedDate(d);
                }}
                className={`flex min-w-[56px] flex-col items-center rounded-lg border py-2 px-2 shrink-0 transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'border-[#ededed] bg-[#ededed] text-[#141415]'
                    : 'border-white/[0.08] bg-[#19191b] text-[#a1a1a6]'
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
              setSessionFilter(tab.id);
            }}
            className={`h-8 shrink-0 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 cursor-pointer ${
              sessionFilter === tab.id
                ? 'border-[#ededed] bg-[#ededed] text-[#141415]'
                : 'border-white/[0.08] bg-[#19191b] text-[#a1a1a6] hover:text-[#ededed]'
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
                setWalkInMinute(slotMin);
              }}
              onToggleBlock={() => handleToggleBlock(slotMin)}
            />
          );
        })}
      </div>

      {walkInMinute !== null && (
        <WalkInBookingModal
          venue={venue}
          pitch={activePitch}
          bookingDate={selectedDate}
          startMinute={walkInMinute}
          saving={savingWalkIn}
          onClose={() => setWalkInMinute(null)}
          onSubmit={async (payload) => {
            setSavingWalkIn(true);
            try {
              await createWalkInBooking({
                pitchId: activePitch.id,
                bookingDate: selectedDate,
                startMinute: walkInMinute,
                ...payload,
              });
              setWalkInMinute(null);
              await onRefresh();
              await loadDaySlots();
            } catch (err) {
              alert(err instanceof Error ? err.message : 'Could not create walk-in booking');
            } finally {
              setSavingWalkIn(false);
            }
          }}
        />
      )}
    </div>
  );
}
