import { useEffect, useState } from 'react';
import {
  addDaysToDateStr,
  getHourlyPrice,
  getIstNow,
  type Pitch,
  type VenueSettings,
} from '@shared';
import { fetchSlotReservations } from '../services/bookingService';

export interface NextOpenSlotInfo {
  dateStr: string;
  dayLabel: string;
  startMinute: number;
  price: number;
}

/**
 * Finds the nearest available 60-minute kickoff slot today or tomorrow
 * for the primary pitch, shared by both Desktop and Mobile hero experiences.
 */
export function useNextOpenSlot(
  venue: VenueSettings,
  primaryPitch: Pitch | undefined
): NextOpenSlotInfo | null {
  const [nextOpen, setNextOpen] = useState<NextOpenSlotInfo | null>(null);

  useEffect(() => {
    if (!primaryPitch) return;
    let active = true;

    const findNextSlot = async () => {
      const ist = getIstNow();
      const openMinute = venue.open_hour * 60;
      const closeMinute = venue.close_hour * 60;

      for (const offset of [0, 1]) {
        const dateStr = addDaysToDateStr(ist.dateStr, offset);
        try {
          const taken = await fetchSlotReservations(primaryPitch.id, dateStr);
          const takenMinutes = new Set(
            taken.map((r) => (typeof r.slot_minute === 'number' ? r.slot_minute : r.slot_hour * 60))
          );

          const nextHalfHourToday = Math.ceil((ist.totalMinutes + 1) / 30) * 30;
          const minMinute = offset === 0 ? Math.max(openMinute, nextHalfHourToday) : openMinute;

          for (let m = minMinute; m <= closeMinute - 60; m += 30) {
            if (!takenMinutes.has(m) && !takenMinutes.has(m + 30)) {
              if (active) {
                setNextOpen({
                  dateStr,
                  dayLabel: offset === 0 ? 'Today' : 'Tomorrow',
                  startMinute: m,
                  price: getHourlyPrice(
                    primaryPitch,
                    dateStr,
                    Math.floor(m / 60),
                    venue.floodlight_start_hour
                  ),
                });
              }
              return;
            }
          }
        } catch {
          // Ignore transient fetch errors in hero badge
        }
      }
    };

    findNextSlot();
    return () => {
      active = false;
    };
  }, [primaryPitch, venue.open_hour, venue.close_hour, venue.floodlight_start_hour]);

  return nextOpen;
}
