import { useEffect, useMemo, useState } from 'react';
import { Calendar, Loader2 } from 'lucide-react';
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
  const [reservations, setReservations] = useState<SlotReservation[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [walkInHour, setWalkInHour] = useState<number | null>(null);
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

  const hours = useMemo(() => {
    const arr: number[] = [];
    for (let h = venue.open_hour; h < venue.close_hour; h++) arr.push(h);
    return arr;
  }, [venue.open_hour, venue.close_hour]);

  const resByHour = useMemo(() => {
    const m = new Map<number, SlotReservation>();
    for (const r of reservations) m.set(r.slot_hour, r);
    return m;
  }, [reservations]);

  const bookingById = useMemo(() => {
    const m = new Map<string, Booking>();
    for (const b of bookings) m.set(b.id, b);
    return m;
  }, [bookings]);

  const handleToggleBlock = async (hour: number) => {
    if (!activePitch) return;
    hapticTap(true);
    const existing = resByHour.get(hour);
    let reason = 'Maintenance / Training Block';
    if (!existing) {
      const input = window.prompt('Block reason (e.g. Academy Training, Maintenance):', reason);
      if (input === null) return;
      reason = input || reason;
    }

    try {
      await toggleSlotBlock({
        pitchId: activePitch.id,
        slotDate: selectedDate,
        slotHour: hour,
        reason,
      });
      await loadDaySlots();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update slot block.');
    }
  };

  if (!activePitch) {
    return (
      <div className="rounded-3xl border border-white/10 p-6 text-center text-sm text-zinc-400">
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
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                p.id === activePitch.id
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-white/10 bg-zinc-900 text-zinc-400'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>{formatDisplayDate(selectedDate)}</span>
          </span>
          {loadingSlots && <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />}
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
                className={`flex min-w-[58px] flex-col items-center rounded-2xl border py-2 px-2 shrink-0 cursor-pointer ${
                  active
                    ? 'border-emerald-400 bg-emerald-500 text-zinc-950 font-bold'
                    : 'border-white/10 bg-zinc-900/80 text-zinc-300'
                }`}
              >
                <span className="text-[10px] uppercase">{i === 0 ? 'Today' : weekday}</span>
                <span className="font-display text-lg font-bold leading-tight">{day}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        {hours.map((hour) => {
          const res = resByHour.get(hour);
          const booking = res?.booking_id ? bookingById.get(res.booking_id) : undefined;
          const price = getHourlyPrice(activePitch, selectedDate, hour, venue.floodlight_start_hour);
          return (
            <SlotRow
              key={hour}
              hour={hour}
              price={price}
              reservation={res}
              booking={booking}
              onBook={() => {
                hapticTap();
                setWalkInHour(hour);
              }}
              onToggleBlock={() => handleToggleBlock(hour)}
            />
          );
        })}
      </div>

      {walkInHour !== null && (
        <WalkInBookingModal
          venue={venue}
          pitch={activePitch}
          bookingDate={selectedDate}
          startHour={walkInHour}
          saving={savingWalkIn}
          onClose={() => setWalkInHour(null)}
          onSubmit={async (payload) => {
            setSavingWalkIn(true);
            try {
              await createWalkInBooking({
                pitchId: activePitch.id,
                bookingDate: selectedDate,
                startHour: walkInHour,
                ...payload,
              });
              setWalkInHour(null);
              await onRefresh();
              await loadDaySlots();
            } catch (err) {
              alert(err instanceof Error ? err.message : 'Could not create walk-in booking.');
            } finally {
              setSavingWalkIn(false);
            }
          }}
        />
      )}
    </div>
  );
}
