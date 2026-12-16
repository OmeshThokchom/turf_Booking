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
        slotHour: hour,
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
            {formatDisplayDate(selectedDate)}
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
