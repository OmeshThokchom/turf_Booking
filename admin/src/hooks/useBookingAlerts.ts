import { useCallback, useEffect, useRef, useState } from 'react';
import {
  formatDisplayDate,
  formatINR,
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
  type Booking,
} from '@shared';
import { hapticTap } from '../lib/native';
import {
  dispatchSystemBookingNotification,
  getNotificationPermissionState,
  initNotificationChannel,
  playBookingChime,
  registerNativeNotificationTapListener,
  requestNotificationPermission,
  type NotificationPermissionState,
} from '../lib/notifications';

const PREFS_KEY = 'ilsa_admin_alert_prefs_v1';

interface AlertPrefs {
  enabled: boolean;
  sound: boolean;
}

export interface LiveBookingBanner {
  id: string;
  bookingCode: string;
  title: string;
  subtitle: string;
  amountLabel: string;
}

function loadAlertPrefs(): AlertPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { enabled: true, sound: true };
    const parsed = JSON.parse(raw) as Partial<AlertPrefs>;
    return {
      enabled: parsed.enabled !== false,
      sound: parsed.sound !== false,
    };
  } catch {
    return { enabled: true, sound: true };
  }
}

export function useBookingAlerts(enabled: boolean, onOpenBookings: () => void) {
  const [prefs, setPrefs] = useState<AlertPrefs>(loadAlertPrefs);
  const [permission, setPermission] = useState<NotificationPermissionState>('prompt');
  const [liveBanner, setLiveBanner] = useState<LiveBookingBanner | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const bannerTimerRef = useRef<number | null>(null);

  const onOpenBookingsRef = useRef(onOpenBookings);
  onOpenBookingsRef.current = onOpenBookings;

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [prefs]);

  useEffect(() => {
    if (!enabled) return;
    initNotificationChannel();
    getNotificationPermissionState().then(setPermission);
    return registerNativeNotificationTapListener(() => {
      onOpenBookingsRef.current();
    });
  }, [enabled]);

  const showBanner = useCallback((banner: LiveBookingBanner) => {
    setLiveBanner(banner);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setLiveBanner(null);
    }, 9000);
  }, []);

  const dismissBanner = useCallback(() => {
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    setLiveBanner(null);
  }, []);

  const enableNotifications = useCallback(async () => {
    const next = await requestNotificationPermission();
    setPermission(next);
    if (next === 'granted') {
      setPrefs((p) => ({ ...p, enabled: true }));
    }
    return next;
  }, []);

  const setEnabled = useCallback((val: boolean) => {
    setPrefs((p) => ({ ...p, enabled: val }));
  }, []);

  const setSound = useCallback((val: boolean) => {
    setPrefs((p) => ({ ...p, sound: val }));
  }, []);

  const handleIncomingBooking = useCallback(
    async (booking: Booking) => {
      if (!prefs.enabled) return;
      if (booking.id && seenIdsRef.current.has(booking.id)) return;
      if (booking.id) seenIdsRef.current.add(booking.id);

      // Skip self-entered walk-in bookings on the admin desk
      if (booking.source === 'walk_in') return;

      const squad = booking.team_name?.trim()
        ? `${booking.team_name.trim()} (${booking.customer_name})`
        : booking.customer_name;
      const dateText = formatDisplayDate(booking.booking_date).replace(/, \d{4}$/, '');
      const rangeText = formatMinuteRange(
        getBookingStartMinute(booking),
        getBookingDurationMinutes(booking)
      );
      const amountLabel = formatINR(booking.total_amount);

      const title = `New Turf Booking · ${amountLabel}`;
      const body = `${squad} · ${dateText} · ${rangeText}`;

      hapticTap(true);
      if (prefs.sound) playBookingChime();

      showBanner({
        id: booking.id || booking.booking_code,
        bookingCode: booking.booking_code,
        title: squad,
        subtitle: `${dateText} · ${rangeText} · ${booking.booking_code}`,
        amountLabel,
      });

      await dispatchSystemBookingNotification({
        title,
        body,
        bookingCode: booking.booking_code,
        onWebClick: () => onOpenBookingsRef.current(),
      });
    },
    [prefs.enabled, prefs.sound, showBanner]
  );

  const sendTestNotification = useCallback(async () => {
    let perm = permission;
    if (perm === 'prompt') {
      perm = await enableNotifications();
    }
    hapticTap(true);
    if (prefs.sound) playBookingChime();

    showBanner({
      id: `test-${Date.now()}`,
      bookingCode: 'ILSA-TEST-LIVE',
      title: 'Mayang Imphal FC (Test Alert)',
      subtitle: 'Today · 6:00 PM – 7:30 PM · Instant booking alert active',
      amountLabel: formatINR(1500),
    });

    const deliveredOs = await dispatchSystemBookingNotification({
      title: 'New Turf Booking · ₹1,500',
      body: 'Mayang Imphal FC · Today · 6:00 PM – 7:30 PM (Test notification)',
      bookingCode: 'ILSA-TEST',
      onWebClick: () => onOpenBookingsRef.current(),
    });

    return { permission: perm, deliveredOs };
  }, [permission, enableNotifications, prefs.sound, showBanner]);

  return {
    enabled: prefs.enabled,
    sound: prefs.sound,
    permission,
    liveBanner,
    dismissBanner,
    enableNotifications,
    setEnabled,
    setSound,
    handleIncomingBooking,
    sendTestNotification,
  };
}

export type BookingAlertsState = ReturnType<typeof useBookingAlerts>;
