import { Capacitor, registerPlugin } from '@capacitor/core';
import { supabase } from './supabase';

interface BookingMonitorPlugin {
  syncSession(options: {
    supabaseUrl: string;
    supabaseAnonKey: string;
    accessToken: string;
    refreshToken: string;
    enabled: boolean;
  }): Promise<{ running: boolean; enabled: boolean }>;
  stop(): Promise<{ running: boolean }>;
  getStatus(): Promise<{ running: boolean; enabled: boolean; hasCredentials: boolean }>;
  getStoredSession(): Promise<{
    accessToken: string;
    refreshToken: string;
    nativeRotated: boolean;
  }>;
  markCursor(options: { lastSeenIso: string }): Promise<void>;
}

const BookingMonitor = registerPlugin<BookingMonitorPlugin>('BookingMonitor');

function isAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function syncBackgroundMonitor(enabled: boolean): Promise<boolean> {
  if (!isAndroidNative()) return false;

  try {
    const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
    const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';
    const { data } = await supabase.auth.getSession();
    const session = data.session;

    if (!enabled || !session?.access_token || !supabaseUrl || !supabaseAnonKey) {
      await BookingMonitor.syncSession({
        supabaseUrl,
        supabaseAnonKey,
        accessToken: session?.access_token ?? '',
        refreshToken: session?.refresh_token ?? '',
        enabled: false,
      });
      return false;
    }

    const res = await BookingMonitor.syncSession({
      supabaseUrl,
      supabaseAnonKey,
      accessToken: session.access_token,
      refreshToken: session.refresh_token ?? '',
      enabled: true,
    });
    return Boolean(res?.running);
  } catch {
    // Gracefully degrades on older APKs that don't yet bundle BookingMonitorPlugin
    return false;
  }
}

export async function stopBackgroundMonitor(): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await BookingMonitor.stop();
  } catch {
    // Ignore on web or older APK
  }
}

export async function getBackgroundMonitorStatus(): Promise<{ running: boolean; enabled: boolean }> {
  if (!isAndroidNative()) return { running: false, enabled: false };
  try {
    const res = await BookingMonitor.getStatus();
    return { running: Boolean(res?.running), enabled: Boolean(res?.enabled) };
  } catch {
    return { running: false, enabled: false };
  }
}

/**
 * Restores a newer session rotated by the native Android background monitor
 * (or recovers from WebView localStorage eviction) so the admin never gets
 * logged out when reopening the app.
 */
export async function hydrateSessionFromNative(): Promise<boolean> {
  if (!isAndroidNative()) return false;
  try {
    const stored = await BookingMonitor.getStoredSession();
    if (!stored?.accessToken || !stored?.refreshToken) return false;

    const { data } = await supabase.auth.getSession();
    const webSession = data.session;

    const shouldRestore =
      stored.nativeRotated ||
      !webSession ||
      !webSession.refresh_token;

    if (!shouldRestore) return false;

    const { data: restored, error } = await supabase.auth.setSession({
      access_token: stored.accessToken,
      refresh_token: stored.refreshToken,
    });
    if (error || !restored.session) return false;

    // Push the freshly hydrated tokens back to native so nativeRotated resets cleanly
    await syncBackgroundMonitor(true);
    return true;
  } catch {
    return false;
  }
}

export async function syncMonitorCursor(lastSeenIso: string | undefined): Promise<void> {
  if (!isAndroidNative() || !lastSeenIso) return;
  try {
    await BookingMonitor.markCursor({ lastSeenIso });
  } catch {
    // Ignore on older APK builds
  }
}

export function subscribeBackgroundMonitorAuthSync(
  shouldRun: () => boolean,
  onStatus?: (running: boolean) => void
): () => void {
  if (!isAndroidNative()) return () => {};

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session) {
      stopBackgroundMonitor().then(() => onStatus?.(false));
      return;
    }
    if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
      syncBackgroundMonitor(shouldRun()).then((running) => onStatus?.(running));
    }
  });

  return () => subscription.unsubscribe();
}
