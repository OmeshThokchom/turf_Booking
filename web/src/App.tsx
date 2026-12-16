import { useState } from 'react';
import type { PublicBookingReceipt } from '@shared';
import { useVenueData } from './hooks/useVenueData';
import { useRoute } from './hooks/useRoute';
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
import { BookingLauncherSection } from './features/booking/BookingLauncherSection';
import { BookingPage, type BookingPreset } from './features/booking/BookingPage';
import { TrainingSection } from './features/training/TrainingSection';
import { LocationSection } from './features/location/LocationSection';
import { TrackBookingModal } from './features/tracking/TrackBookingModal';

export default function App() {
  const { venue, pitches, programs, loading, error, refresh } = useVenueData();
  const { route, navigate } = useRoute();
  const [trackOpen, setTrackOpen] = useState(false);
  const [recentBookings, setRecentBookings] = useState<SavedRecentBooking[]>(loadRecentBookings);
  const [bookingPreset, setBookingPreset] = useState<BookingPreset | null>(null);

  const handleBookingCreated = (receipt: PublicBookingReceipt, phone: string) => {
    setRecentBookings((prev) => saveRecentBooking(prev, receipt, phone));
  };

  const handleStartBooking = (preset?: Omit<BookingPreset, 'nonce'>) => {
    if (preset) {
      setBookingPreset({ ...preset, nonce: Date.now() });
    }
    navigate('/book');
  };

  if (loading) return <LoadingScreen />;
  if (error || !venue) {
    return <ErrorScreen error={error || 'Venue settings not found'} onRetry={refresh} />;
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#111214] text-[#ededee] pb-24 md:pb-0">
      <Navbar
        venue={venue}
        route={route}
        onNavigate={navigate}
        onOpenBooking={() => handleStartBooking()}
        onOpenTrack={() => setTrackOpen(true)}
      />

      <main className="flex-1 w-full min-w-0">
        {route === '/book' ? (
          <BookingPage
            venue={venue}
            pitches={pitches}
            preset={bookingPreset}
            onBackToArena={() => navigate('/')}
            onBookingCreated={handleBookingCreated}
          />
        ) : (
          <>
            <HeroSection
              venue={venue}
              pitches={pitches}
              onOpenBooking={() => handleStartBooking()}
              onQuickSelectSlot={(dateStr, startMinute) =>
                handleStartBooking({ dateStr, startMinute, durationMinutes: 60 })
              }
            />
            <TrustStrip venue={venue} pitches={pitches} />
            <BookingLauncherSection
              venue={venue}
              pitches={pitches}
              onStartBooking={handleStartBooking}
            />
            <ArenaShowcase venue={venue} />
            <TrainingSection venue={venue} programs={programs} />
            <LocationSection venue={venue} />
          </>
        )}
      </main>

      {route === '/' && (
        <Footer
          venue={venue}
          onNavigate={navigate}
          onOpenBooking={() => handleStartBooking()}
          onOpenTrack={() => setTrackOpen(true)}
        />
      )}

      <MobileBottomNav
        route={route}
        trackOpen={trackOpen}
        onNavigate={navigate}
        onOpenBooking={() => handleStartBooking()}
        onOpenTrack={() => setTrackOpen(true)}
      />

      <TrackBookingModal
        open={trackOpen}
        onClose={() => setTrackOpen(false)}
        recentBookings={recentBookings}
      />
    </div>
  );
}
