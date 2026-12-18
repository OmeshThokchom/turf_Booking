import { useState } from 'react';
import { Bell, BellOff, BellRing, Check, Radio, Settings, Volume2, VolumeX } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import type { BookingAlertsState } from '../../hooks/useBookingAlerts';
import { hapticTap } from '../../lib/native';
import { useDialog } from '../../components/ui/DialogProvider';

interface NotificationsCardProps {
  alerts: BookingAlertsState;
}

export function NotificationsCard({ alerts }: NotificationsCardProps) {
  const { toast } = useDialog();
  const [testing, setTesting] = useState(false);
  const isNative = Capacitor.isNativePlatform();

  const handleEnable = async () => {
    hapticTap(true);
    if (alerts.permission === 'denied' && isNative) {
      const opened = await alerts.openDeviceSettings();
      if (!opened) {
        toast({
          message: 'Open Phone Settings → Apps → ILSA Turf Admin → Notifications and turn ON',
          tone: 'info',
        });
      }
      return;
    }

    const perm = await alerts.enableNotifications();
    if (perm === 'granted') {
      toast({ message: 'Realtime booking notifications active', tone: 'success' });
    } else if (perm === 'denied' && !isNative) {
      toast({
        message: 'Notifications blocked — click the lock icon in your browser address bar to Allow',
        tone: 'error',
      });
    } else if (perm === 'unsupported' && isNative) {
      toast({
        message: 'Install the latest APK from App updates below to enable native Android alerts',
        tone: 'info',
      });
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await alerts.sendTestNotification();
      if (!res.deliveredOs && res.permission === 'denied') {
        toast({
          message: isNative
            ? 'Tap "Open Settings" above to turn on Android notifications'
            : 'Allow notifications from your browser address bar for system popups',
          tone: 'info',
        });
      }
    } finally {
      window.setTimeout(() => setTesting(false), 500);
    }
  };

  const permBadge =
    alerts.permission === 'granted'
      ? { label: 'Active', cls: 'border-[#2bb673]/30 bg-[#2bb673]/12 text-[#4cc38a]' }
      : alerts.permission === 'denied'
        ? { label: 'Blocked', cls: 'border-[#e5484d]/30 bg-[#e5484d]/12 text-[#f07175]' }
        : alerts.permission === 'unsupported'
          ? { label: isNative ? 'Update APK' : 'Unavailable', cls: 'border-white/[0.1] bg-[#232325] text-[#a1a1a6]' }
          : { label: 'Permission needed', cls: 'border-[#d99b38]/30 bg-[#d99b38]/12 text-[#eab354]' };

  const showPrimaryAction = alerts.permission !== 'granted';
  const primaryLabel =
    alerts.permission === 'denied'
      ? isNative
        ? 'Open Settings'
        : 'Enable in browser'
      : alerts.permission === 'unsupported' && isNative
        ? 'Needs latest APK'
        : 'Allow alerts';

  return (
    <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] text-[#2bb673]">
            <BellRing className="w-4 h-4" strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#ededed] truncate">Realtime alerts</h3>
            <p className="text-xs text-[#85858b] mt-0.5 truncate">
              Instant lock-screen, chime &amp; banner alerts
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${permBadge.cls}`}
        >
          {alerts.permission === 'granted' && <Check className="w-3 h-3" strokeWidth={2} />}
          <span>{permBadge.label}</span>
        </span>
      </div>

      {/* Helper note when blocked or on older APK */}
      {alerts.permission === 'denied' && (
        <p className="rounded-lg border border-[#e5484d]/25 bg-[#e5484d]/10 px-3 py-2 text-[11.5px] text-[#f3b0b2] leading-relaxed">
          {isNative
            ? 'Notifications are currently off in Android. Tap Open Settings below and switch Notifications ON for lock-screen alerts.'
            : 'Notifications are blocked in your browser. Click the site settings / lock icon in the address bar and allow Notifications.'}
        </p>
      )}

      {alerts.permission === 'unsupported' && isNative && (
        <p className="rounded-lg border border-[#d99b38]/25 bg-[#d99b38]/10 px-3 py-2 text-[11.5px] text-[#f0be67] leading-relaxed">
          Your installed APK needs a one-time update for native Android lock-screen alerts. Tap{' '}
          <strong className="text-white">Latest APK</strong> under App updates below.
        </p>
      )}

      {isNative && alerts.permission === 'granted' && alerts.enabled && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[11.5px] ${
            alerts.backgroundMonitorActive
              ? 'border-[#2bb673]/25 bg-[#2bb673]/10 text-[#7fe0ae]'
              : 'border-white/[0.08] bg-[#141415] text-[#9b9ba3]'
          }`}
        >
          <Radio
            className={`w-3.5 h-3.5 shrink-0 ${
              alerts.backgroundMonitorActive ? 'text-[#2bb673]' : 'text-[#74767e]'
            }`}
            strokeWidth={1.8}
          />
          <span>
            {alerts.backgroundMonitorActive
              ? '24/7 Live Desk active — alerts arrive even when app is closed'
              : 'Install the latest APK below to activate 24/7 closed-app alerts'}
          </span>
        </div>
      )}

      {/* Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            hapticTap();
            alerts.setEnabled(!alerts.enabled);
          }}
          className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#141415] px-3.5 py-3 text-left cursor-pointer hover:border-white/[0.16] transition-colors"
        >
          <span className="inline-flex items-center gap-2.5">
            {alerts.enabled ? (
              <Bell className="w-4 h-4 text-[#2bb673]" strokeWidth={1.7} />
            ) : (
              <BellOff className="w-4 h-4 text-[#74767e]" strokeWidth={1.7} />
            )}
            <span className="text-xs font-medium text-[#ededed]">New booking alerts</span>
          </span>

          <span
            className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
              alerts.enabled ? 'bg-[#2bb673] justify-end' : 'bg-[#2b2d33] justify-start'
            }`}
          >
            <span className="h-4 w-4 rounded-full bg-white shadow" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            alerts.setSound(!alerts.sound);
          }}
          className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#141415] px-3.5 py-3 text-left cursor-pointer hover:border-white/[0.16] transition-colors"
        >
          <span className="inline-flex items-center gap-2.5">
            {alerts.sound ? (
              <Volume2 className="w-4 h-4 text-[#2bb673]" strokeWidth={1.7} />
            ) : (
              <VolumeX className="w-4 h-4 text-[#74767e]" strokeWidth={1.7} />
            )}
            <span className="text-xs font-medium text-[#ededed]">Notification chime</span>
          </span>

          <span
            className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
              alerts.sound ? 'bg-[#2bb673] justify-end' : 'bg-[#2b2d33] justify-start'
            }`}
          >
            <span className="h-4 w-4 rounded-full bg-white shadow" />
          </span>
        </button>
      </div>

      {/* Balanced Action Buttons */}
      <div
        className={`grid gap-2.5 pt-2 border-t border-white/[0.06] sm:flex sm:items-center sm:justify-end ${
          showPrimaryAction ? 'grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {showPrimaryAction && (
          <button
            type="button"
            onClick={handleEnable}
            className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2bb673] hover:bg-[#34c780] px-3.5 text-xs font-semibold text-[#0e1411] transition-colors cursor-pointer whitespace-nowrap"
          >
            {alerts.permission === 'denied' ? (
              <Settings className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
            ) : (
              <BellRing className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
            )}
            <span>{primaryLabel}</span>
          </button>
        )}

        <button
          type="button"
          disabled={testing}
          onClick={handleTest}
          className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#232325] hover:bg-[#2c2d31] disabled:opacity-60 px-3.5 text-xs font-medium text-[#ededed] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Bell className="w-3.5 h-3.5 shrink-0 text-[#a1a1a6]" strokeWidth={1.7} />
          <span>{testing ? 'Sending...' : 'Test alert'}</span>
        </button>
      </div>
    </div>
  );
}
