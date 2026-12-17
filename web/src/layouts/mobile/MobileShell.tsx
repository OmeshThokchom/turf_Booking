import type { ReactNode } from 'react';
import type { VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { MobileHeader } from './MobileHeader';
import { MobileFooter } from './MobileFooter';
import './mobile.css';

interface MobileShellProps {
  venue: VenueSettings;
  route: AppRoute;
  onNavigate: (route: AppRoute, sectionHash?: string) => void;
  onOpenBooking: () => void;
  onOpenTrack: () => void;
  children: ReactNode;
}

export function MobileShell({
  venue,
  route,
  onNavigate,
  onOpenBooking,
  onOpenTrack,
  children,
}: MobileShellProps) {
  const isPaper = true;

  return (
    <div
      className={`mobile-shell w-full max-w-full overflow-x-clip flex flex-col ${
        isPaper ? 'bg-[#f4efe2] text-[#221f1b]' : 'bg-[#111214] text-[#ededee]'
      }`}
    >
      <MobileHeader
        venue={venue}
        route={route}
        onNavigate={onNavigate}
        onOpenBooking={onOpenBooking}
        onOpenTrack={onOpenTrack}
      />

      <main className="flex-1 w-full min-w-0">{children}</main>

      {route !== '/book' && (
        <MobileFooter
          venue={venue}
          paperTheme={isPaper}
          onNavigate={onNavigate}
          onOpenBooking={onOpenBooking}
          onOpenTrack={onOpenTrack}
        />
      )}
    </div>
  );
}
