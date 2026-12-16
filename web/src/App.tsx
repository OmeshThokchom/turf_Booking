import { useState } from 'react';
import type { PublicBookingReceipt } from '@shared';
import { useVenueData } from './hooks/useVenueData';
import {
  loadRecentBookings,
  saveRecentBooking,
  type SavedRecentBooking,
} from './services/bookingService';
import { ErrorScreen, LoadingScreen } from './components/ui/LoadingScreen';
import { Navbar } from './components/layout/Navbar';
import { TrustStrip } from './components/layout/TrustStrip';
import { Footer } from './components/layout/Footer';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { HeroSection } from './features/hero/HeroSection';
import { ArenaShowcase } from './features/gallery/ArenaShowcase';
import { BookingSection } from './features/booking/BookingSection';
import { TrainingSection } from './features/training/TrainingSection';
import { LocationSection } from './features/location/LocationSection';
import { TrackBookingModal } from './features/tracking/TrackBookingModal';

export default function App() {
  const { venue, pitches, programs, loading, error, refresh } = useVenueData();
  const [trackOpen, setTrackOpen] = useState(false);
  const [recentBookings, setRecentBookings] = useState<SavedRecentBooking[]>(loadRecentBookings);
  const [quickSelect, setQuickSelect] = useState<{
    dateStr: string;
    startMinute: number;
    nonce: number;
  } | null>(null);

  const handleBookingCreated = (receipt: PublicBookingReceipt, phone: string) => {
    setRecentBookings((prev) => saveRecentBooking(prev, receipt, phone));
  };

  const handleQuickSelectSlot = (dateStr: string, startMinute: number) => {
    setQuickSelect({ dateStr, startMinute, nonce: Date.now() });
    const el = document.getElementById('book');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading) return <LoadingScreen />;
  if (error || !venue) {
    return <ErrorScreen error={error || 'Venue settings not found'} onRetry={refresh} />;
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#111214] text-[#ededee] pb-16 md:pb-0">
      <Navbar venue={venue} onOpenTrack={() => setTrackOpen(true)} />
      <main className="flex-1 w-full min-w-0">
        <HeroSection
          venue={venue}
          pitches={pitches}
          onQuickSelectSlot={handleQuickSelectSlot}
        />
        <TrustStrip venue={venue} pitches={pitches} />
        <BookingSection
          venue={venue}
          pitches={pitches}
          quickSelect={quickSelect}
          onBookingCreated={handleBookingCreated}
        />
        <ArenaShowcase venue={venue} />
        <TrainingSection venue={venue} programs={programs} />
        <LocationSection venue={venue} />
      </main>
      <Footer venue={venue} onOpenTrack={() => setTrackOpen(true)} />
      <MobileBottomNav onOpenTrack={() => setTrackOpen(true)} />

      <TrackBookingModal
        open={trackOpen}
        onClose={() => setTrackOpen(false)}
        recentBookings={recentBookings}
      />
    </div>
  );
}
