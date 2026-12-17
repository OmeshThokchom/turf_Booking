import { useState } from 'react';
import { Bell, BellOff, BellRing, Check, Volume2, VolumeX } from 'lucide-react';
import type { BookingAlertsState } from '../../hooks/useBookingAlerts';
import { hapticTap } from '../../lib/native';
import { useDialog } from '../../components/ui/DialogProvider';

interface NotificationsCardProps {
  alerts: BookingAlertsState;
}

export function NotificationsCard({ alerts }: NotificationsCardProps) {
  const { toast } = useDialog();
  const [testing, setTesting] = useState(false);

  const handleEnable = async () => {
    hapticTap(true);
    const perm = await alerts.enableNotifications();
    if (perm === 'granted') {
      toast({ message: 'Realtime booking notifications enabled', tone: 'success' });
    } else if (perm === 'denied') {
      toast({
        message: 'Notification permission blocked — allow it in device or browser settings',
        tone: 'error',
      });
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await alerts.sendTestNotification();
      if (!res.deliveredOs && res.permission === 'denied') {
        toast({
          message: 'In-app alert played; enable OS notifications in browser/phone settings for tray alerts',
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
        : { label: 'Permission needed', cls: 'border-[#d99b38]/30 bg-[#d99b38]/12 text-[#eab354]' };

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-5 space-y-4">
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
          alerts.permission !== 'granted' && alerts.permission !== 'unsupported'
            ? 'grid-cols-2'
            : 'grid-cols-1'
        }`}
      >
        {alerts.permission !== 'granted' && alerts.permission !== 'unsupported' && (
          <button
            type="button"
            onClick={handleEnable}
            className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2bb673] hover:bg-[#34c780] px-3.5 text-xs font-semibold text-[#0e1411] transition-colors cursor-pointer whitespace-nowrap"
          >
            <BellRing className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
            <span>Enable alerts</span>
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
