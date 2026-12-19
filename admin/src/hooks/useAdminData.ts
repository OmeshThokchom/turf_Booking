import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import type { Booking, BookingAddon, Pitch, TrainingProgram, VenueSettings } from '@shared';
import { syncMonitorCursor } from '../lib/backgroundMonitor';
import { fetchAdminBundle, subscribeToAdminRealtime } from '../services/adminService';

export function useAdminData(
  enabled: boolean,
  onNewBooking?: (booking: Booking) => void
) {
  const [venue, setVenue] = useState<VenueSettings | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [addons, setAddons] = useState<BookingAddon[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);

  const onNewBookingRef = useRef(onNewBooking);
  onNewBookingRef.current = onNewBooking;

  // Track known booking IDs after first fetch so missed WebSocket inserts still trigger alerts
  const initializedRef = useRef(false);
  const knownBookingIdsRef = useRef<Set<string>>(new Set());

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const bundle = await fetchAdminBundle();
      setVenue(bundle.venue);
      setPitches(bundle.pitches);
      setPrograms(bundle.programs);
      setAddons(bundle.addons);
      setBookings(bundle.bookings);

      // Keep Android background monitor cursor synced with bookings already seen on screen
      let latestIso = '';
      for (const b of bundle.bookings) {
        if (b.created_at && b.created_at > latestIso) latestIso = b.created_at;
      }
      if (latestIso) syncMonitorCursor(latestIso);

      if (!initializedRef.current) {
        for (const b of bundle.bookings) {
          knownBookingIdsRef.current.add(b.id);
        }
        initializedRef.current = true;
      } else {
        for (const b of bundle.bookings) {
          if (!knownBookingIdsRef.current.has(b.id)) {
            knownBookingIdsRef.current.add(b.id);
            onNewBookingRef.current?.(b);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      initializedRef.current = false;
      knownBookingIdsRef.current.clear();
      return;
    }

    refresh();
    const unsubRealtime = subscribeToAdminRealtime(refresh, (booking) => {
      if (booking.id) knownBookingIdsRef.current.add(booking.id);
      if (booking.created_at) syncMonitorCursor(booking.created_at);
      onNewBookingRef.current?.(booking);
    });

    // Lightweight 20s heartbeat sync + immediate sync on Android resume / tab focus
    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, 20000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisibility);

    let active = true;
    let appStateHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) refresh();
      })
        .then((h) => {
          if (active) appStateHandle = h;
          else h.remove().catch(() => {});
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      unsubRealtime();
      window.clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      appStateHandle?.remove().catch(() => {});
    };
  }, [enabled, refresh]);

  return { venue, pitches, programs, addons, bookings, loading, refresh };
}
