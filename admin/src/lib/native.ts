import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

export const isNativeAndroid = () => Capacitor.isNativePlatform();

export async function initNativeChrome() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#141415' });
  } catch {
    // Ignore on unsupported devices
  }
}

export async function hapticTap(heavy = false) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.impact({ style: heavy ? ImpactStyle.Medium : ImpactStyle.Light });
  } catch {
    // Ignore
  }
}

export function openExternalUrl(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Formats a customer/venue phone number into a clean E.164 `tel:` URI
 * so Android/iOS immediately launches the system default Phone call app.
 */
export function buildTelUrl(phone: string): string {
  const trimmed = (phone || '').trim();
  if (!trimmed) return '';
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';

  if (trimmed.startsWith('+')) {
    return `tel:+${digits}`;
  }
  if (digits.length === 10) {
    return `tel:+91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `tel:+91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `tel:+${digits}`;
  }
  return `tel:${digits}`;
}

/** Triggers haptic feedback and opens the device's default Phone dialer app. */
export function dialPhoneNumber(phone: string) {
  const url = buildTelUrl(phone);
  if (!url) return;
  hapticTap();
  window.location.href = url;
}
