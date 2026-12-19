import { useCallback, useMemo, useRef } from 'react';
import { QrCode, RefreshCw, Sparkles } from 'lucide-react';
import { formatDisplayDate, getIstNow } from '@shared';
import { BottomNavBar, type AdminTabKey } from '../../components/layout/BottomNavBar';
import { IlsaLogo } from '../../components/ui/IlsaLogo';
import {
  IosScrollIndicator,
  type IosScrollIndicatorHandle,
} from '../../components/ui/IosScrollIndicator';
import { useIosRubberBand } from '../../hooks/useIosRubberBand';
import { hapticTap } from '../../lib/native';
import type { AdminShellProps } from '../types';
import './mobile.css';

const MOBILE_PAGE_TITLES: Record<AdminTabKey, string> = {
  home: 'Overview',
  bookings: 'Bookings',
  calendar: 'Calendar',
  slots: 'Slot Board',
  addons: 'Add-ons',
  revenue: 'Revenue',
  profile: 'Arena Profile',
  settings: 'Settings',
};

export function MobileAdminShell({
  venue,
  activeTab,
  pendingCount,
  todayCount,
  loading,
  ota,
  onSelectTab,
  onRefresh,
  onOpenScanner,
  children,
}: AdminShellProps) {
  const scrollIndicatorRef = useRef<IosScrollIndicatorHandle | null>(null);
  const handleOverscroll = useCallback((offsetPx: number) => {
    scrollIndicatorRef.current?.setOverscroll(offsetPx);
  }, []);
  const rubberBandRef = useIosRubberBand(handleOverscroll);
  const istNow = useMemo(() => getIstNow(), []);
  const formattedToday = useMemo(() => formatDisplayDate(istNow.dateStr), [istNow.dateStr]);
  const isArenaOpen = venue
    ? istNow.hour >= venue.open_hour && istNow.hour < venue.close_hour
    : false;
  const isFloodlightsOn = venue
    ? isArenaOpen && istNow.hour >= venue.floodlight_start_hour
    : false;

  const eyebrowText = (() => {
    if (activeTab === 'home') {
      return isArenaOpen
        ? isFloodlightsOn
          ? 'Open · Floodlights active'
          : 'Open · Daytime session'
        : 'Arena closed';
    }
    if (activeTab === 'bookings') {
      return pendingCount > 0 ? `${pendingCount} pending approval` : 'All bookings reviewed';
    }
    if (activeTab === 'calendar') {
      return `${todayCount} ${todayCount === 1 ? 'match' : 'matches'} today`;
    }
    return formattedToday;
  })();

  const eyebrowDotClass =
    activeTab === 'bookings' && pendingCount > 0
      ? 'bg-[#d99b38]'
      : isArenaOpen
        ? 'bg-[#2bb673]'
        : 'bg-[#71717a]';

  return (
    <div className="admin-mobile-shell flex flex-col">
      <div aria-hidden="true" className="admin-mobile-fog" />
      <main
        ref={rubberBandRef}
        className="relative z-10 mx-auto w-full max-w-2xl flex-1 px-5 pb-32 min-w-0"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 22px)' }}
      >
        {/* Borderless Scrollable Native Large-Title Header */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8e9098]">
              <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${eyebrowDotClass}`} />
              <span className="truncate">{eyebrowText}</span>
            </div>
            <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.03em] text-white leading-tight truncate">
              {MOBILE_PAGE_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                hapticTap(true);
                onOpenScanner();
              }}
              aria-label="Scan booking QR pass"
              title="Scan booking QR pass"
              className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-[#2bb673]/35 bg-[#2bb673]/12 active:bg-[#2bb673]/25 text-[#4cc38a] transition-colors cursor-pointer"
            >
              <QrCode className="w-4 h-4" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => {
                hapticTap();
                onRefresh();
              }}
              aria-label="Sync data"
              title="Sync data"
              className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-white/[0.08] bg-[#1a1b1f] active:bg-[#25272d] text-[#9fa1aa] active:text-white transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin text-[#2bb673]' : ''}`}
                strokeWidth={1.65}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                hapticTap();
                onSelectTab('home');
              }}
              aria-label={`${venue?.name || 'ILSA'} Admin Home`}
              className="inline-flex h-9 w-9 items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
            >
              <IlsaLogo variant="mark" className="h-9 w-9 shrink-0" />
            </button>
          </div>
        </div>

        {/* Silent OTA Ready Banner */}
        {ota.status === 'ready' && ota.readyBundleId && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#2bb673]/30 bg-[#2bb673]/10 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 shrink-0 text-[#2bb673]" strokeWidth={1.6} />
              <span className="text-[#ededed] truncate">
                Update <span className="font-mono-num">v{ota.latestVersion}</span> ready
              </span>
            </div>
            <button
              type="button"
              onClick={ota.applyNow}
              className="h-7 shrink-0 rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-2.5 text-[11px] font-medium text-[#141415] transition-colors cursor-pointer"
            >
              Restart
            </button>
          </div>
        )}

        {children}
      </main>

      <BottomNavBar activeTab={activeTab} pendingCount={pendingCount} onSelectTab={onSelectTab} />
      <IosScrollIndicator ref={scrollIndicatorRef} />
    </div>
  );
}
