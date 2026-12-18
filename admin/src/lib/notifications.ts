import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export type NotificationPermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

interface NotificationSettingsBridge {
  open(): Promise<void>;
}

const NotificationSettingsNative = registerPlugin<NotificationSettingsBridge>('NotificationSettings');

const BOOKING_CHANNEL_ID = 'ilsa-bookings-v2';
let channelInitialized = false;

export async function initNotificationChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform() || channelInitialized) return;
  try {
    await LocalNotifications.createChannel({
      id: BOOKING_CHANNEL_ID,
      name: 'New Turf Bookings',
      description: 'High-priority lock-screen & status-bar alerts when a slot is booked at ILSA Arena',
      importance: 5, // IMPORTANCE_HIGH -> heads-up banner, sound, status bar & lock screen
      visibility: 1, // VISIBILITY_PUBLIC -> full booking details visible on Android lock screen
      vibration: true,
      lights: true,
      lightColor: '#2bb673',
    });
    channelInitialized = true;
  } catch {
    // Ignore on unsupported Android versions
  }
}

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.checkPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'unsupported';
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return 'prompt';
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (Capacitor.isNativePlatform()) {
    try {
      await initNotificationChannel();
      const res = await LocalNotifications.requestPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'unsupported';
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }

  try {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') return 'granted';
    if (perm === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'unsupported';
  }
}

/**
 * Opens Android's exact App Notification Settings page (ILSA Turf Admin -> Notifications)
 * so the user can toggle notifications ON in one tap if previously denied.
 */
export async function openNativeNotificationSettings(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    await NotificationSettingsNative.open();
    return true;
  } catch {
    return false;
  }
}

/** Crisp 2-tone stadium bell chime via Web Audio API (no external audio assets required). */
export function playBookingChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 659.25, start: 0, dur: 0.16 }, // E5
      { freq: 880.0, start: 0.12, dur: 0.28 }, // A5
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.22, now + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 650);
  } catch {
    // AudioContext may be blocked until first user gesture
  }
}

export async function dispatchSystemBookingNotification(params: {
  title: string;
  body: string;
  bookingCode: string;
  onWebClick?: () => void;
}): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      await initNotificationChannel();
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') return false;

      const numericId = Math.floor((Date.now() % 2_000_000_000) + Math.random() * 1000);
      // Omit `schedule` so Capacitor calls NotificationManager.notify() immediately
      // (avoids Android 12–15 SCHEDULE_EXACT_ALARM SecurityException from allowWhileIdle).
      await LocalNotifications.schedule({
        notifications: [
          {
            id: numericId,
            title: params.title,
            body: params.body,
            largeBody: `${params.body}\nTap to review and approve in ILSA Admin.`,
            summaryText: 'ILSA Arena',
            channelId: BOOKING_CHANNEL_ID,
            smallIcon: 'ic_stat_ilsa',
            iconColor: '#2bb673',
            extra: { bookingCode: params.bookingCode },
            autoCancel: true,
          },
        ],
      });
      return true;
    } catch (err) {
      console.warn('[ILSA Notifications] Failed to dispatch native notification:', err);
      return false;
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    const n = new Notification(params.title, {
      body: params.body,
      icon: '/brand/ilsa-official-logo.svg',
      badge: '/brand/ilsa-official-logo.svg',
      tag: `ilsa-booking-${params.bookingCode}`,
    });
    n.onclick = () => {
      window.focus();
      params.onWebClick?.();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function registerNativeNotificationTapListener(onTap: () => void): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  let removed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  LocalNotifications.addListener('localNotificationActionPerformed', () => {
    onTap();
  })
    .then((listener) => {
      if (removed) {
        listener.remove().catch(() => {});
      } else {
        handle = listener;
      }
    })
    .catch(() => {});

  return () => {
    removed = true;
    handle?.remove().catch(() => {});
  };
}
