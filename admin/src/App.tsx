import { startTransition, useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { getIstNow } from '@shared';
import { initNativeChrome } from './lib/native';
import { useAdminAuth } from './hooks/useAdminAuth';
import { useAdminData } from './hooks/useAdminData';
import { useBookingAlerts } from './hooks/useBookingAlerts';
import { useOtaUpdater } from './hooks/useOtaUpdater';
import { useViewport } from './hooks/useViewport';
import type { AdminTabKey } from './components/layout/BottomNavBar';
import { DesktopAdminShell } from './layouts/desktop/DesktopAdminShell';
import { MobileAdminShell } from './layouts/mobile/MobileAdminShell';
import { BootScreen } from './components/ui/BootScreen';
import { DialogProvider } from './components/ui/DialogProvider';
import { AuthGate } from './features/auth/AuthGate';
import { DashboardTab } from './features/dashboard/DashboardTab';
import { BookingsTab } from './features/bookings/BookingsTab';
import { CalendarTab } from './features/calendar/CalendarTab';
import { SlotsTab } from './features/slots/SlotsTab';
import { AddonsTab } from './features/addons/AddonsTab';
import { RevenueTab } from './features/revenue/RevenueTab';
import { ProfileTab } from './features/profile/ProfileTab';
import { SettingsTab } from './features/settings/SettingsTab';
import { QrCheckInModal } from './features/scanner/QrCheckInModal';

const ADMIN_TAB_STORAGE_KEY = 'ilsa_admin_active_tab_v1';

function loadInitialAdminTab(): AdminTabKey {
  try {
    const raw = window.localStorage.getItem(ADMIN_TAB_STORAGE_KEY);
    if (
      raw === 'home' ||
      raw === 'bookings' ||
      raw === 'calendar' ||
      raw === 'slots' ||
      raw === 'addons' ||
      raw === 'revenue' ||
      raw === 'profile' ||
      raw === 'settings'
    ) {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'home';
}

export default function App() {
  const { isDesktop } = useViewport();
  const { checked, authenticated, markAuthenticated, logout } = useAdminAuth();
  const [tab, setTab] = useState<AdminTabKey>(loadInitialAdminTab);
  const [contentTab, setContentTab] = useState<AdminTabKey>(tab);
  const [mountedTabs, setMountedTabs] = useState<Record<AdminTabKey, boolean>>(() => ({
    home: tab === 'home',
    bookings: tab === 'bookings',
    calendar: tab === 'calendar',
    slots: tab === 'slots',
    addons: tab === 'addons',
    revenue: tab === 'revenue',
    profile: tab === 'profile',
    settings: tab === 'settings',
  }));

  const handleSelectTab = useCallback((next: AdminTabKey) => {
    // Urgent update so the GPU sliding pill starts moving on frame 1 (< 1ms)
    setTab(next);
    // Deferred transition for first-time heavy tab mounts so nav animation stays 60fps
    startTransition(() => {
      setMountedTabs((prev) => (prev[next] ? prev : { ...prev, [next]: true }));
      setContentTab(next);
    });
  }, []);

  const alerts = useBookingAlerts(authenticated, () => handleSelectTab('bookings'));
  const { venue, pitches, programs, addons, bookings, loading, refresh } = useAdminData(
    authenticated,
    alerts.handleIncomingBooking
  );
  const ota = useOtaUpdater();
  const [slotTargetDate, setSlotTargetDate] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [minBootDone, setMinBootDone] = useState(false);
  const [bootDismissed, setBootDismissed] = useState(false);

  useEffect(() => {
    initNativeChrome();
    const t = window.setTimeout(() => setMinBootDone(true), 600);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(ADMIN_TAB_STORAGE_KEY, tab);
    } catch {
      // Ignore storage access errors
    }
  }, [tab]);

  const appReady = checked && (!authenticated || Boolean(venue));
  const bootFadingOut = !bootDismissed && minBootDone && appReady;

  useEffect(() => {
    if (!bootFadingOut) return;
    const t = window.setTimeout(() => setBootDismissed(true), 320);
    return () => window.clearTimeout(t);
  }, [bootFadingOut]);

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'pending').length,
    [bookings]
  );

  const todayCount = useMemo(() => {
    const today = getIstNow().dateStr;
    return bookings.filter(
      (b) => b.booking_date === today && b.status !== 'cancelled' && b.status !== 'no_show'
    ).length;
  }, [bookings]);

  const bootMessage = !checked ? 'Starting ILSA Admin' : 'Syncing bookings & slots';
  const Shell = isDesktop ? DesktopAdminShell : MobileAdminShell;

  return (
    <DialogProvider>
      {/* Single persistent boot overlay — never unmounts/remounts across auth & data states */}
      {!bootDismissed && <BootScreen message={bootMessage} fadingOut={bootFadingOut} />}

      {!checked ? (
        <div className="min-h-screen bg-[#111214]" />
      ) : !authenticated ? (
        <AuthGate
          onAuthenticated={() => {
            markAuthenticated();
            refresh();
          }}
        />
      ) : (
        <Shell
          venue={venue}
          activeTab={tab}
          pendingCount={pendingCount}
          todayCount={todayCount}
          loading={loading}
          ota={ota}
          onSelectTab={handleSelectTab}
          onRefresh={refresh}
          onOpenScanner={() => setScannerOpen(true)}
          onLogout={logout}
        >
          {/* One-tap Notification Permission Bar (when alerts are not yet allowed) */}
          {alerts.enabled &&
            !alerts.promptDismissed &&
            (alerts.permission === 'prompt' || alerts.permission === 'denied') && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#d99b38]/30 bg-[#1c1912] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <BellRing className="w-4 h-4 shrink-0 text-[#eab354]" strokeWidth={1.7} />
                  <p className="text-[#ededed] truncate">
                    {alerts.permission === 'denied'
                      ? 'Notifications are off — enable in settings for instant booking alerts'
                      : 'Allow notifications to get instant lock-screen alerts for new bookings'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => alerts.enableNotifications()}
                    className="h-7 rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-2.5 text-[11px] font-semibold text-[#0e1411] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {alerts.permission === 'denied' ? 'Settings' : 'Allow'}
                  </button>
                  <button
                    type="button"
                    onClick={alerts.dismissPrompt}
                    aria-label="Dismiss notification prompt"
                    className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-[#85858b] hover:bg-white/[0.06] hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.7} />
                  </button>
                </div>
              </div>
            )}

          {venue && (
            <>
              {mountedTabs.home && (
                <div className={contentTab === 'home' ? 'block' : 'hidden'}>
                  <DashboardTab
                    venue={venue}
                    pitches={pitches}
                    bookings={bookings}
                    onNavigate={handleSelectTab}
                    onRefresh={refresh}
                  />
                </div>
              )}
              {mountedTabs.bookings && (
                <div className={contentTab === 'bookings' ? 'block' : 'hidden'}>
                  <BookingsTab
                    venue={venue}
                    pitches={pitches}
                    bookings={bookings}
                    onRefresh={refresh}
                  />
                </div>
              )}
              {mountedTabs.calendar && (
                <div className={contentTab === 'calendar' ? 'block' : 'hidden'}>
                  <CalendarTab
                    venue={venue}
                    pitches={pitches}
                    bookings={bookings}
                    onOpenInSlots={(dateStr) => {
                      setSlotTargetDate(dateStr);
                      handleSelectTab('slots');
                    }}
                    onRefresh={refresh}
                  />
                </div>
              )}
              {mountedTabs.slots && (
                <div className={contentTab === 'slots' ? 'block' : 'hidden'}>
                  <SlotsTab
                    venue={venue}
                    pitches={pitches}
                    bookings={bookings}
                    initialDate={slotTargetDate}
                    onRefresh={refresh}
                  />
                </div>
              )}
              {mountedTabs.addons && (
                <div className={contentTab === 'addons' ? 'block' : 'hidden'}>
                  <AddonsTab addons={addons} bookings={bookings} onRefresh={refresh} />
                </div>
              )}
              {mountedTabs.revenue && (
                <div className={contentTab === 'revenue' ? 'block' : 'hidden'}>
                  <RevenueTab bookings={bookings} />
                </div>
              )}
              {mountedTabs.profile && (
                <div className={contentTab === 'profile' ? 'block' : 'hidden'}>
                  <ProfileTab
                    venue={venue}
                    onRefresh={refresh}
                    onOpenSecurity={() => handleSelectTab('settings')}
                    onLogout={logout}
                  />
                </div>
              )}
              {mountedTabs.settings && (
                <div className={contentTab === 'settings' ? 'block' : 'hidden'}>
                  <SettingsTab
                    venue={venue}
                    pitches={pitches}
                    programs={programs}
                    addons={addons}
                    ota={ota}
                    alerts={alerts}
                    onRefresh={refresh}
                    onLogout={logout}
                  />
                </div>
              )}
            </>
          )}
        </Shell>
      )}

      {/* Live Realtime New-Booking Heads-Up Alert Banner */}
      {authenticated && alerts.liveBanner && (
        <div className="fixed top-4 inset-x-4 z-[75] flex justify-center pointer-events-none safe-top">
          <div className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border border-[#2bb673]/40 bg-[#112018]/96 px-4 py-3 shadow-[0_18px_44px_rgba(0,0,0,0.65)] backdrop-blur-xl">
            <div className="flex items-center gap-3 min-w-0">
              <span className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2bb673]/18 text-[#4cc38a]">
                <BellRing className="w-4 h-4" strokeWidth={1.9} />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#2bb673] animate-ping" />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#2bb673]" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-semibold text-white truncate">
                    New Booking · {alerts.liveBanner.amountLabel}
                  </p>
                </div>
                <p className="text-xs font-medium text-[#58d294] truncate">
                  {alerts.liveBanner.title}
                </p>
                <p className="font-mono-num text-[10.5px] text-[#9eb0a5] truncate">
                  {alerts.liveBanner.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  handleSelectTab('bookings');
                  alerts.dismissBanner();
                }}
                className="h-8 rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-3 text-xs font-semibold text-[#0e1411] transition-colors cursor-pointer"
              >
                Review
              </button>
              <button
                type="button"
                onClick={alerts.dismissBanner}
                aria-label="Dismiss booking alert"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#8ea095] hover:bg-white/[0.08] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.8} />
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Admin-Only Live QR Check-In Scanner (Mark Paid & Complete) */}
      {authenticated && (
        <QrCheckInModal
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onCompleted={refresh}
        />
      )}
    </DialogProvider>
  );
}
