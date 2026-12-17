import { lazy, Suspense } from 'react';
import type { TrainingProgram, VenueSettings } from '@shared';
import { useViewport } from '../../hooks/useViewport';

const DesktopTrainingPage = lazy(() => import('./desktop/DesktopTrainingPage'));
const MobileTrainingPage = lazy(() => import('./mobile/MobileTrainingPage'));

interface TrainingPageProps {
  venue: VenueSettings;
  programs: TrainingProgram[];
  onOpenBooking: () => void;
}

export function TrainingPage(props: TrainingPageProps) {
  const { isDesktop } = useViewport();

  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#f4efe2]" />}>
      {isDesktop ? <DesktopTrainingPage {...props} /> : <MobileTrainingPage {...props} />}
    </Suspense>
  );
}
