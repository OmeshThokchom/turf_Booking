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
