import type { Booking, Pitch, VenueSettings } from '@shared';
import type { AdminTabKey } from '../../components/layout/BottomNavBar';
import { useViewport } from '../../hooks/useViewport';
import { useDashboardMetrics } from './useDashboardMetrics';
import { DesktopDashboardView } from './desktop/DesktopDashboardView';
import { MobileDashboardView } from './mobile/MobileDashboardView';

interface DashboardTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  bookings: Booking[];
  onNavigate: (tab: AdminTabKey) => void;
  onRefresh: () => Promise<void>;
}

export function DashboardTab({
  venue,
  pitches,
  bookings,
  onNavigate,
  onRefresh,
}: DashboardTabProps) {
  const { isDesktop } = useViewport();
  const metrics = useDashboardMetrics(venue, pitches, bookings, onRefresh);

  return isDesktop ? (
    <DesktopDashboardView metrics={metrics} onNavigate={onNavigate} />
  ) : (
    <MobileDashboardView
      venue={venue}
      pitches={pitches}
      metrics={metrics}
      onNavigate={onNavigate}
    />
  );
}
