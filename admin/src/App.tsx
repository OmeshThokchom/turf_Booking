import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { initNativeChrome } from './lib/native';
import { useAdminAuth } from './hooks/useAdminAuth';
import { useAdminData } from './hooks/useAdminData';
import { TopAppBar } from './components/layout/TopAppBar';
import { BottomNavBar, type AdminTabKey } from './components/layout/BottomNavBar';
import { AuthGate } from './features/auth/AuthGate';
import { BookingsTab } from './features/bookings/BookingsTab';
import { SlotsTab } from './features/slots/SlotsTab';
import { RevenueTab } from './features/revenue/RevenueTab';
import { SettingsTab } from './features/settings/SettingsTab';

export default function App() {
  const { checked, authenticated, markAuthenticated, logout } = useAdminAuth();
  const { venue, pitches, programs, bookings, loading, refresh } = useAdminData(authenticated);
  const [tab, setTab] = useState<AdminTabKey>('bookings');

  useEffect(() => {
    initNativeChrome();
  }, []);

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'pending').length,
    [bookings]
  );

  if (!checked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#07100c]">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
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
    <div className="min-h-screen bg-[#07100c] text-zinc-100 flex flex-col">
      <TopAppBar
        venue={venue}
        pendingCount={pendingCount}
        loading={loading}
        onRefresh={refresh}
        onLogout={logout}
      />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-24">
        {!venue ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
          </div>
        ) : (
          <>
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
