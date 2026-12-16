import { useEffect, useMemo, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { initNativeChrome } from './lib/native';
import { useAdminAuth } from './hooks/useAdminAuth';
import { useAdminData } from './hooks/useAdminData';
import { useOtaUpdater } from './hooks/useOtaUpdater';
import { TopAppBar } from './components/layout/TopAppBar';
import { BottomNavBar, type AdminTabKey } from './components/layout/BottomNavBar';
import { AuthGate } from './features/auth/AuthGate';
import { DashboardTab } from './features/dashboard/DashboardTab';
import { BookingsTab } from './features/bookings/BookingsTab';
import { SlotsTab } from './features/slots/SlotsTab';
import { RevenueTab } from './features/revenue/RevenueTab';
import { SettingsTab } from './features/settings/SettingsTab';

export default function App() {
  const { checked, authenticated, markAuthenticated, logout } = useAdminAuth();
  const { venue, pitches, programs, bookings, loading, refresh } = useAdminData(authenticated);
  const ota = useOtaUpdater();
  const [tab, setTab] = useState<AdminTabKey>('home');

  useEffect(() => {
    initNativeChrome();
  }, []);

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'pending').length,
    [bookings]
  );

  if (!checked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#141415]">
        <Loader2 className="w-5 h-5 animate-spin text-[#85858b]" strokeWidth={1.5} />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <AuthGate
        onAuthenticated={() => {
          markAuthenticated();
          refresh();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#141415] text-[#ededed] flex flex-col">
      <TopAppBar
        venue={venue}
        pendingCount={pendingCount}
        loading={loading}
        onRefresh={refresh}
        onLogout={logout}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 sm:px-6 pt-5 pb-28 min-w-0">
        {ota.status === 'ready' && ota.readyBundleId && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#2bb673]/30 bg-[#2bb673]/10 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 shrink-0 text-[#2bb673]" strokeWidth={1.6} />
              <span className="text-[#ededed] truncate">
                Update <span className="font-mono-num">v{ota.latestVersion}</span> ready (auto-applies next launch)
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
        {!venue ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-5 h-5 animate-spin text-[#85858b]" strokeWidth={1.5} />
          </div>
        ) : (
          <>
            {tab === 'home' && (
              <DashboardTab
                venue={venue}
                pitches={pitches}
                bookings={bookings}
                onNavigate={setTab}
                onRefresh={refresh}
              />
            )}
            {tab === 'bookings' && (
              <BookingsTab
                venue={venue}
                pitches={pitches}
                bookings={bookings}
                onRefresh={refresh}
              />
            )}
            {tab === 'slots' && (
              <SlotsTab
                venue={venue}
                pitches={pitches}
                bookings={bookings}
                onRefresh={refresh}
              />
            )}
            {tab === 'revenue' && <RevenueTab bookings={bookings} />}
            {tab === 'settings' && (
              <SettingsTab
                venue={venue}
                pitches={pitches}
                programs={programs}
                ota={ota}
                onRefresh={refresh}
              />
            )}
          </>
        )}
      </main>

      <BottomNavBar activeTab={tab} pendingCount={pendingCount} onSelectTab={setTab} />
    </div>
  );
}
