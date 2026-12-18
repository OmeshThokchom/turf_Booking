import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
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
  openNativeNotificationSettings,
  playBookingChime,
  registerNativeNotificationTapListener,
  requestNotificationPermission,
  type NotificationPermissionState,
} from '../lib/notifications';
import {
  stopBackgroundMonitor,
  subscribeBackgroundMonitorAuthSync,
  syncBackgroundMonitor,
} from '../lib/backgroundMonitor';

const PREFS_KEY = 'ilsa_admin_alert_prefs_v1';
const AUTO_ASKED_KEY = 'ilsa_admin_notif_prompted_v1';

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
  const [backgroundMonitorActive, setBackgroundMonitorActive] = useState(false);
  const [promptDismissed, setPromptDismissed] = useState(false);
  const [liveBanner, setLiveBanner] = useState<LiveBookingBanner | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const bannerTimerRef = useRef<number | null>(null);

  const onOpenBookingsRef = useRef(onOpenBookings);
  onOpenBookingsRef.current = onOpenBookings;

  const shouldMonitorRunRef = useRef(false);
  shouldMonitorRunRef.current = enabled && prefs.enabled && permission === 'granted';

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [prefs]);

  const refreshPermission = useCallback(async () => {
    const state = await getNotificationPermissionState();
    setPermission(state);
    return state;
  }, []);

  // Keep Android 24/7 standalone background monitor in sync with auth, permission & toggle
  useEffect(() => {
    if (!enabled) {
      stopBackgroundMonitor();
      setBackgroundMonitorActive(false);
      return;
    }

    let active = true;
    const shouldRun = prefs.enabled && permission === 'granted';
    syncBackgroundMonitor(shouldRun).then((running) => {
      if (active) setBackgroundMonitorActive(running);
    });

    const unsubAuth = subscribeBackgroundMonitorAuthSync(
      () => shouldMonitorRunRef.current,
      (running) => {
        if (active) setBackgroundMonitorActive(running);
      }
    );

    return () => {
      active = false;
      unsubAuth();
    };
  }, [enabled, prefs.enabled, permission]);

  // Init channel, auto-prompt on first Android launch, and re-check permission on app resume
  useEffect(() => {
    if (!enabled) return;
    let active = true;

    const bootstrap = async () => {
      await initNotificationChannel();
      const current = await getNotificationPermissionState();
      if (!active) return;
      setPermission(current);

      // On Android 13+ native APK, proactively request notification permission on first open
      if (Capacitor.isNativePlatform() && current === 'prompt') {
        try {
          const alreadyAsked = window.localStorage.getItem(AUTO_ASKED_KEY) === '1';
          if (!alreadyAsked) {
            window.localStorage.setItem(AUTO_ASKED_KEY, '1');
            const after = await requestNotificationPermission();
            if (active) setPermission(after);
          }
        } catch {
          // Ignore storage errors
        }
      }
    };

    bootstrap();

    const removeTap = registerNativeNotificationTapListener(() => {
      onOpenBookingsRef.current();
    });

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshPermission();
      }
    };
    const onFocus = () => {
      refreshPermission();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);

    let appStateHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) refreshPermission();
      })
        .then((h) => {
          if (active) appStateHandle = h;
          else h.remove().catch(() => {});
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      removeTap();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
      appStateHandle?.remove().catch(() => {});
    };
  }, [enabled, refreshPermission]);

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

  const openDeviceSettings = useCallback(async () => {
    hapticTap(true);
    return openNativeNotificationSettings();
  }, []);

  const enableNotifications = useCallback(async () => {
    // If already denied on Android, jump straight to Android App Notification Settings
    if (permission === 'denied' && Capacitor.isNativePlatform()) {
      await openNativeNotificationSettings();
      return 'denied' as NotificationPermissionState;
    }

    const next = await requestNotificationPermission();
    setPermission(next);
    if (next === 'granted') {
      setPrefs((p) => ({ ...p, enabled: true }));
    } else if (next === 'denied' && Capacitor.isNativePlatform()) {
      // Android permanently denied or suppressed system dialog -> open App Notification Settings
      await openNativeNotificationSettings();
    }
    return next;
  }, [permission]);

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
    backgroundMonitorActive,
    promptDismissed,
    dismissPrompt: () => setPromptDismissed(true),
    liveBanner,
    dismissBanner,
    refreshPermission,
    enableNotifications,
    openDeviceSettings,
    setEnabled,
    setSound,
    handleIncomingBooking,
    sendTestNotification,
  };
}

export type BookingAlertsState = ReturnType<typeof useBookingAlerts>;
