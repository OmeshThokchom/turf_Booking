import { useEffect, useState } from 'react';
import type { PublicBookingReceipt } from '@shared';
import { useVenueData } from './hooks/useVenueData';
import { useRoute } from './hooks/useRoute';
import { useRouteSeo } from './hooks/useRouteSeo';
import { useViewport } from './hooks/useViewport';
import {
  loadRecentBookings,
  saveRecentBooking,
  type SavedRecentBooking,
} from './services/bookingService';
import { ErrorScreen, LoadingScreen } from './components/ui/LoadingScreen';
import { DesktopShell } from './layouts/desktop/DesktopShell';
import { MobileShell } from './layouts/mobile/MobileShell';
import { HomePage } from './pages/home/HomePage';
import { BookingPage, type BookingPreset } from './pages/booking/BookingPage';
import { AboutPage } from './pages/about/AboutPage';
import { TrainingPage } from './pages/training/TrainingPage';
import { TrackBookingModal } from './features/tracking/TrackBookingModal';

export default function App() {
  const { venue, pitches, programs, addons, loading, error, refresh } = useVenueData();
  const { route, navigate } = useRoute();
  const { isDesktop } = useViewport();
  useRouteSeo(route, venue, pitches);
  const [trackOpen, setTrackOpen] = useState(false);
  const [recentBookings, setRecentBookings] = useState<SavedRecentBooking[]>(loadRecentBookings);
  const [bookingPreset, setBookingPreset] = useState<BookingPreset | null>(null);
  const [minBootDone, setMinBootDone] = useState(false);
  const [bootDismissed, setBootDismissed] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setMinBootDone(true), 650);
    return () => window.clearTimeout(t);
  }, []);

  const hasError = Boolean(error) || (!loading && !venue);
  const bootFadingOut = !bootDismissed && (hasError || (minBootDone && !loading && Boolean(venue)));

  useEffect(() => {
    if (!bootFadingOut) return;
    const t = window.setTimeout(() => setBootDismissed(true), 320);
    return () => window.clearTimeout(t);
  }, [bootFadingOut]);

  const handleBookingCreated = (receipt: PublicBookingReceipt, phone: string) => {
    setRecentBookings((prev) => saveRecentBooking(prev, receipt, phone));
  };

  const handleStartBooking = (preset?: Omit<BookingPreset, 'nonce'>) => {
    if (preset) {
      setBookingPreset({ ...preset, nonce: Date.now() });
    }
    navigate('/book');
  };

  const Shell = isDesktop ? DesktopShell : MobileShell;

  const renderPage = () => {
    if (!venue) return null;
    switch (route) {
      case '/book':
        return (
          <BookingPage
            venue={venue}
            pitches={pitches}
            addons={addons}
            preset={bookingPreset}
            onBackToArena={() => navigate('/')}
            onBookingCreated={handleBookingCreated}
          />
        );
      case '/about':
        return (
          <AboutPage
            venue={venue}
            pitches={pitches}
            onOpenBooking={() => handleStartBooking()}
          />
        );
      case '/training':
        return (
          <TrainingPage
            venue={venue}
            programs={programs}
            onOpenBooking={() => handleStartBooking()}
          />
        );
      case '/':
      default:
        return (
          <HomePage
            venue={venue}
            pitches={pitches}
            programs={programs}
            onNavigate={navigate}
            onStartBooking={handleStartBooking}
          />
        );
    }
  };

  return (
    <>
      {/* Single persistent boot overlay — never remounts when venue data arrives */}
      {!bootDismissed && <LoadingScreen fadingOut={bootFadingOut} />}

      {hasError ? (
        <ErrorScreen error={error || 'Venue settings not found'} onRetry={refresh} />
      ) : !venue ? (
        <div className="min-h-screen bg-[#071019]" />
      ) : (
        <>
          <Shell
            venue={venue}
            route={route}
            onNavigate={navigate}
            onOpenBooking={() => handleStartBooking()}
            onOpenTrack={() => setTrackOpen(true)}
          >
            {renderPage()}
          </Shell>

          <TrackBookingModal
            open={trackOpen}
            onClose={() => setTrackOpen(false)}
            venue={venue}
            pitches={pitches}
            recentBookings={recentBookings}
          />
        </>
      )}
    </>
  );
}
