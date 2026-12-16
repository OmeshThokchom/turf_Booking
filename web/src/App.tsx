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
import { HeroSection } from './features/hero/HeroSection';
import { BookingSection } from './features/booking/BookingSection';
import { TrainingSection } from './features/training/TrainingSection';
import { LocationSection } from './features/location/LocationSection';
import { TrackBookingModal } from './features/tracking/TrackBookingModal';

export default function App() {
  const { venue, pitches, programs, loading, error, refresh } = useVenueData();
  const [trackOpen, setTrackOpen] = useState(false);
  const [recentBookings, setRecentBookings] = useState<SavedRecentBooking[]>(loadRecentBookings);

  const handleBookingCreated = (receipt: PublicBookingReceipt, phone: string) => {
    setRecentBookings((prev) => saveRecentBooking(prev, receipt, phone));
  };

  if (loading) return <LoadingScreen />;
  if (error || !venue) {
    return <ErrorScreen error={error || 'Venue settings not found'} onRetry={refresh} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#111214] text-[#ededee]">
      <Navbar venue={venue} onOpenTrack={() => setTrackOpen(true)} />
      <main className="flex-1">
        <HeroSection venue={venue} />
        <TrustStrip venue={venue} pitches={pitches} />
        <BookingSection
          venue={venue}
          pitches={pitches}
          onBookingCreated={handleBookingCreated}
        />
        <TrainingSection venue={venue} programs={programs} />
        <LocationSection venue={venue} />
      </main>
      <Footer venue={venue} />

      <TrackBookingModal
        open={trackOpen}
        onClose={() => setTrackOpen(false)}
        recentBookings={recentBookings}
      />
    </div>
  );
}
