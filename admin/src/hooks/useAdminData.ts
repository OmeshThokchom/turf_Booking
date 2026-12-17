import { useCallback, useEffect, useRef, useState } from 'react';
import type { Booking, Pitch, TrainingProgram, VenueSettings } from '@shared';
import { fetchAdminBundle, subscribeToAdminRealtime } from '../services/adminService';

export function useAdminData(
  enabled: boolean,
  onNewBooking?: (booking: Booking) => void
) {
  const [venue, setVenue] = useState<VenueSettings | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);

  const onNewBookingRef = useRef(onNewBooking);
  onNewBookingRef.current = onNewBooking;

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const bundle = await fetchAdminBundle();
      setVenue(bundle.venue);
      setPitches(bundle.pitches);
      setPrograms(bundle.programs);
      setBookings(bundle.bookings);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    refresh();
    return subscribeToAdminRealtime(refresh, (booking) => {
      onNewBookingRef.current?.(booking);
    });
  }, [enabled, refresh]);

  return { venue, pitches, programs, bookings, loading, refresh };
}
