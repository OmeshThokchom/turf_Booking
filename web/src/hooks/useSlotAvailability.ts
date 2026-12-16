import { useEffect, useMemo, useState } from 'react';
import type { SlotReservation } from '@shared';
import { fetchSlotReservations, subscribeToPitchSlots } from '../services/bookingService';

export function useSlotAvailability(pitchId: string | undefined, slotDate: string) {
  const [reservations, setReservations] = useState<SlotReservation[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!pitchId) return;
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchSlotReservations(pitchId, slotDate);
        if (active) setReservations(data);
      } catch {
        // Keep previous slots on transient error
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    const unsubscribe = subscribeToPitchSlots(pitchId, slotDate, load);

    return () => {
      active = false;
      unsubscribe();
    };
  }, [pitchId, slotDate]);

  const reservationByMinute = useMemo(() => {
    const map = new Map<number, SlotReservation>();
    for (const r of reservations) {
      const minuteKey = typeof r.slot_minute === 'number' ? r.slot_minute : r.slot_hour * 60;
      map.set(minuteKey, r);
    }
    return map;
  }, [reservations]);

  return { reservations, reservationByMinute, loading };
}
