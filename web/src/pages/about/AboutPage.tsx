import { lazy, Suspense } from 'react';
import type { Pitch, VenueSettings } from '@shared';
import { useViewport } from '../../hooks/useViewport';

const DesktopAboutPage = lazy(() => import('./desktop/DesktopAboutPage'));
const MobileAboutPage = lazy(() => import('./mobile/MobileAboutPage'));

interface AboutPageProps {
  venue: VenueSettings;
  pitches: Pitch[];
  onOpenBooking: () => void;
}

export function AboutPage(props: AboutPageProps) {
  const { isDesktop } = useViewport();

  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#f4efe2]" />}>
      {isDesktop ? <DesktopAboutPage {...props} /> : <MobileAboutPage {...props} />}
    </Suspense>
  );
}
