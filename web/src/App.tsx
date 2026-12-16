import { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import {
  formatSlotRange,
  type Pitch,
  type PublicBookingReceipt,
  type TrainingProgram,
  type VenueSettings,
} from '@shared';
import { supabase } from './lib/supabase';
import { Navbar, TrustStrip } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { BookingSection } from './components/BookingSection';
import { TrainingSection } from './components/TrainingSection';
import { LocationSection } from './components/LocationSection';
import { TrackBookingModal, type SavedRecentBooking } from './components/TrackBookingModal';

const RECENT_STORAGE_KEY = 'ilsa_recent_bookings_v1';

function loadRecentBookings(): SavedRecentBooking[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as SavedRecentBooking[];
  } catch {
    return [];
  }
}

export default function App() {
  const [venue, setVenue] = useState<VenueSettings | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [trackOpen, setTrackOpen] = useState(false);
  const [recentBookings, setRecentBookings] = useState<SavedRecentBooking[]>(loadRecentBookings);

  const fetchVenueData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [venueRes, pitchesRes, programsRes] = await Promise.all([
        supabase.from('venue_settings').select('*').eq('id', 1).single(),
        supabase.from('pitches').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
        supabase
          .from('training_programs')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
      ]);

      if (venueRes.error) throw venueRes.error;
      setVenue(venueRes.data as VenueSettings);
      setPitches((pitchesRes.data as Pitch[]) || []);
      setPrograms((programsRes.data as TrainingProgram[]) || []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to venue database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVenueData();

    // Live updates whenever admin changes venue settings or pitch pricing!
    const channel = supabase
      .channel('public-venue-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'venue_settings' }, () => {
        fetchVenueData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pitches' }, () => {
        fetchVenueData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleBookingCreated = (receipt: PublicBookingReceipt, phone: string) => {
    const entry: SavedRecentBooking = {
      booking_code: receipt.booking_code,
      phone_last4: phone.slice(-4),
      booking_date: receipt.booking_date,
      slot_label: formatSlotRange(receipt.start_hour, receipt.duration_hours),
    };
    const updated = [entry, ...recentBookings.filter((r) => r.booking_code !== entry.booking_code)].slice(0, 6);
    setRecentBookings(updated);
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#060d09] text-zinc-300">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
        <p className="text-sm font-medium">Loading Ima Lairembi Sports Arena...</p>
      </div>
    );
  }

  if (loadError || !venue) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#060d09] px-4 text-center">
        <p className="text-lg font-display font-bold text-white">Connection Error</p>
        <p className="text-sm text-zinc-400 max-w-md">{loadError || 'Venue settings not found.'}</p>
        <button
          type="button"
          onClick={fetchVenueData}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-zinc-950 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar venue={venue} onOpenTrack={() => setTrackOpen(true)} />
      <main className="flex-1">
        <HeroSection venue={venue} pitches={pitches} />
        <TrustStrip />
        <BookingSection
          venue={venue}
          pitches={pitches}
          onBookingCreated={handleBookingCreated}
        />
        <TrainingSection venue={venue} programs={programs} />
        <LocationSection venue={venue} />
      </main>

      <footer className="border-t border-white/10 bg-black/50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-3 px-4 text-xs text-zinc-500 sm:px-6">
          <p>
            © {new Date().getFullYear()} {venue.name} ({venue.short_name}). All rights reserved.
          </p>
          <p>{venue.city} · Powered by ILSA Turf Booking</p>
        </div>
      </footer>

      <TrackBookingModal
        open={trackOpen}
        onClose={() => setTrackOpen(false)}
        recentBookings={recentBookings}
      />
    </div>
  );
}
