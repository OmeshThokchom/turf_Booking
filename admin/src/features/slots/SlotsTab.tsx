import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addDaysToDateStr,
  formatMinuteOfDay,
  getIstNow,
  type Booking,
  type Pitch,
  type SlotReservation,
  type VenueSettings,
} from '@shared';
import { useViewport } from '../../hooks/useViewport';
import { useDialog } from '../../components/ui/DialogProvider';
import { hapticTap } from '../../lib/native';
import {
  createWalkInBooking,
  fetchDaySlotReservations,
  toggleSlotBlock,
} from '../../services/adminService';
import { WalkInBookingModal } from './WalkInBookingModal';
import { DesktopSlotsView } from './desktop/DesktopSlotsView';
import { MobileSlotsView } from './mobile/MobileSlotsView';

export type SlotSessionFilter = 'all' | 'morning' | 'afternoon' | 'evening';

interface SlotsTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  bookings: Booking[];
  initialDate?: string | null;
  onRefresh: () => Promise<void>;
}

export function SlotsTab({ venue, pitches, bookings, initialDate, onRefresh }: SlotsTabProps) {
  const { isDesktop } = useViewport();
  const { prompt, toast } = useDialog();
  const istNow = useMemo(() => getIstNow(), []);

  const [selectedPitchId, setSelectedPitchId] = useState(pitches[0]?.id ?? '');
  const [selectedDate, setSelectedDate] = useState(initialDate || istNow.dateStr);
  const [sessionFilter, setSessionFilter] = useState<SlotSessionFilter>('all');
  const [reservations, setReservations] = useState<SlotReservation[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [walkInMinute, setWalkInMinute] = useState<number | null>(null);
  const [savingWalkIn, setSavingWalkIn] = useState(false);
  const slotCacheRef = useRef<Map<string, SlotReservation[]>>(new Map());

  useEffect(() => {
    if (initialDate) {
      setSelectedDate(initialDate);
    }
  }, [initialDate]);

  const dateStrip = useMemo(() => {
    const base = Array.from({ length: 14 }, (_, i) => addDaysToDateStr(istNow.dateStr, i));
    if (selectedDate && !base.includes(selectedDate)) {
      return [selectedDate, ...base];
    }
    return base;
  }, [istNow.dateStr, selectedDate]);

  useEffect(() => {
    if (!selectedPitchId && pitches.length > 0) setSelectedPitchId(pitches[0].id);
  }, [pitches, selectedPitchId]);

  const activePitch = pitches.find((p) => p.id === selectedPitchId) ?? pitches[0];

  const loadDaySlots = async (silent = false) => {
    if (!activePitch) return;
    const cacheKey = `${activePitch.id}_${selectedDate}`;
    const cached = slotCacheRef.current.get(cacheKey);
    if (cached) {
      setReservations(cached);
    } else if (!silent) {
      setLoadingSlots(true);
    }

    try {
      const data = await fetchDaySlotReservations(activePitch.id, selectedDate);
      slotCacheRef.current.set(cacheKey, data);
      setReservations(data);
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    const cacheKey = activePitch ? `${activePitch.id}_${selectedDate}` : '';
    const hasCache = Boolean(cacheKey && slotCacheRef.current.has(cacheKey));
    loadDaySlots(hasCache);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      const input = await prompt({
        title: `Block ${formatMinuteOfDay(slotMinute)} slot`,
        description: `Customers will not be able to book this 30-minute block on ${activePitch.name}.`,
        label: 'Block reason',
        placeholder: 'e.g. Academy training, Maintenance',
        defaultValue: 'Academy training',
        presets: ['Academy training', 'Turf maintenance', 'Private event', 'Weather / Wet pitch'],
        confirmLabel: 'Block slot',
      });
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
      toast({
        message: existing ? 'Slot unblocked and reopened' : `Blocked ${formatMinuteOfDay(slotMinute)}`,
        tone: 'success',
      });
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Failed to update slot block',
        tone: 'error',
      });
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
    <>
      {isDesktop ? (
        <DesktopSlotsView
          venue={venue}
          pitches={pitches}
          activePitch={activePitch}
          dateStrip={dateStrip}
          selectedDate={selectedDate}
          sessionFilter={sessionFilter}
          slotMinutes={slotMinutes}
          filteredSlots={filteredSlots}
          resByMinute={resByMinute}
          bookingById={bookingById}
          loadingSlots={loadingSlots}
          onSelectPitch={setSelectedPitchId}
          onSelectDate={setSelectedDate}
          onSelectSession={setSessionFilter}
          onBookSlot={setWalkInMinute}
          onToggleBlock={handleToggleBlock}
        />
      ) : (
        <MobileSlotsView
          venue={venue}
          pitches={pitches}
          activePitch={activePitch}
          dateStrip={dateStrip}
          selectedDate={selectedDate}
          sessionFilter={sessionFilter}
          filteredSlots={filteredSlots}
          resByMinute={resByMinute}
          bookingById={bookingById}
          loadingSlots={loadingSlots}
          onSelectPitch={setSelectedPitchId}
          onSelectDate={setSelectedDate}
          onSelectSession={setSessionFilter}
          onBookSlot={setWalkInMinute}
          onToggleBlock={handleToggleBlock}
        />
      )}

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
              toast({
                message: err instanceof Error ? err.message : 'Could not create walk-in booking',
                tone: 'error',
              });
            } finally {
              setSavingWalkIn(false);
            }
          }}
        />
      )}
    </>
  );
}
