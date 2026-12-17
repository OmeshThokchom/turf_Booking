import { lazy, Suspense } from 'react';
import type { Pitch, TrainingProgram, VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { useViewport } from '../../hooks/useViewport';

const DesktopHomePage = lazy(() => import('./desktop/DesktopHomePage'));
const MobileHomePage = lazy(() => import('./mobile/MobileHomePage'));

interface HomePageProps {
  venue: VenueSettings;
  pitches: Pitch[];
  programs: TrainingProgram[];
  onNavigate: (route: AppRoute) => void;
  onStartBooking: (preset?: {
    dateStr?: string;
    startMinute?: number;
    durationMinutes?: number;
    pitchId?: string;
  }) => void;
}

export function HomePage(props: HomePageProps) {
  const { isDesktop } = useViewport();

  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#f4efe2]" />}>
      {isDesktop ? <DesktopHomePage {...props} /> : <MobileHomePage {...props} />}
    </Suspense>
  );
}
