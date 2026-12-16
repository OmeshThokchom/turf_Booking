import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  ClipboardList,
  Loader2,
  LogOut,
  RefreshCw,
  Settings,
} from 'lucide-react';
import type { Booking, Pitch, TrainingProgram, VenueSettings } from '@shared';
import { supabase } from './lib/supabase';
import { hapticTap, initNativeChrome } from './lib/native';
import { AuthGate } from './components/AuthGate';
import { BookingsTab } from './components/BookingsTab';
import { SlotsTab } from './components/SlotsTab';
import { RevenueTab } from './components/RevenueTab';
import { SettingsTab } from './components/SettingsTab';

type TabKey = 'bookings' | 'slots' | 'revenue' | 'settings';

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdminAuthed, setIsAdminAuthed] = useState(false);

  const [tab, setTab] = useState<TabKey>('bookings');
  const [venue, setVenue] = useState<VenueSettings | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    initNativeChrome();
  }, []);

  const verifySession = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      setIsAdminAuthed(false);
      setAuthChecked(true);
      return;
    }

    const { data: ok } = await supabase.rpc('is_admin');
    if (ok) {
      setIsAdminAuthed(true);
    } else {
      await supabase.auth.signOut();
      setIsAdminAuthed(false);
    }
    setAuthChecked(true);
  }, []);

  useEffect(() => {
    verifySession();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setIsAdminAuthed(false);
      }
    });
    return () => subscription.unsubscribe();
  }, [verifySession]);

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const [venueRes, pitchesRes, programsRes, bookingsRes] = await Promise.all([
        supabase.from('venue_settings').select('*').eq('id', 1).single(),
        supabase.from('pitches').select('*').order('sort_order', { ascending: true }),
        supabase.from('training_programs').select('*').order('sort_order', { ascending: true }),
        supabase
          .from('bookings')
          .select('*, pitches(id, name, size_label)')
          .order('booking_date', { ascending: false })
          .order('start_hour', { ascending: true })
          .limit(300),
      ]);

      if (venueRes.data) setVenue(venueRes.data as VenueSettings);
      setPitches((pitchesRes.data as Pitch[]) || []);
      setPrograms((programsRes.data as TrainingProgram[]) || []);
      setBookings((bookingsRes.data as Booking[]) || []);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdminAuthed) return;
    loadAll();

    const channel = supabase
      .channel('admin-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        loadAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'slot_reservations' }, () => {
        loadAll();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdminAuthed, loadAll]);

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'pending').length,
    [bookings]
  );

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#07100c]">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (!isAdminAuthed) {
    return (
      <AuthGate
        onAuthenticated={() => {
          setIsAdminAuthed(true);
          loadAll();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#07100c] text-zinc-100 flex flex-col">
      {/* Sticky Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07100c]/95 backdrop-blur-xl safe-top">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-zinc-950 font-display font-bold text-xs shadow-md shadow-emerald-500/20">
              {venue?.short_name || 'ILSA'}
            </div>
            <div className="leading-tight">
              <h1 className="font-display text-sm font-bold text-white">
                {venue?.name || 'ILSA Turf Admin'}
              </h1>
              <p className="text-[11px] text-emerald-400">
                {pendingCount > 0 ? `${pendingCount} pending verification` : 'Live Admin Console'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                loadAll();
              }}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-zinc-300 hover:bg-white/10 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
            <button
              type="button"
              onClick={async () => {
                if (window.confirm('Sign out of ILSA Admin?')) {
                  await supabase.auth.signOut();
                  setIsAdminAuthed(false);
                }
              }}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-zinc-400 hover:text-rose-300 cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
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
                onRefresh={loadAll}
              />
            )}
            {tab === 'slots' && (
              <SlotsTab
                venue={venue}
                pitches={pitches}
                bookings={bookings}
                onRefresh={loadAll}
              />
            )}
            {tab === 'revenue' && <RevenueTab bookings={bookings} />}
            {tab === 'settings' && (
              <SettingsTab
                venue={venue}
                pitches={pitches}
                programs={programs}
                onRefresh={loadAll}
              />
            )}
          </>
        )}
      </main>

      {/* Native-Style Bottom Tab Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#09140f]/95 backdrop-blur-xl safe-bottom">
        <div className="mx-auto grid max-w-3xl grid-cols-4 px-2 pt-2 pb-1">
          {(
            [
              { key: 'bookings', label: 'Bookings', Icon: ClipboardList, badge: pendingCount },
              { key: 'slots', label: 'Slots', Icon: CalendarClock, badge: 0 },
              { key: 'revenue', label: 'Revenue', Icon: BarChart3, badge: 0 },
              { key: 'settings', label: 'Settings', Icon: Settings, badge: 0 },
            ] as const
          ).map(({ key, label, Icon, badge }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  hapticTap();
                  setTab(key);
                }}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition cursor-pointer ${
                  active ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {badge > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-zinc-950">
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
