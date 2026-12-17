import type { ReactNode } from 'react';
import type { VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { DesktopHeader } from './DesktopHeader';
import { DesktopFooter } from './DesktopFooter';
import './desktop.css';

interface DesktopShellProps {
  venue: VenueSettings;
  route: AppRoute;
  onNavigate: (route: AppRoute, sectionHash?: string) => void;
  onOpenBooking: () => void;
  onOpenTrack: () => void;
  children: ReactNode;
}

export function DesktopShell({
  venue,
  route,
  onNavigate,
  onOpenBooking,
  onOpenTrack,
  children,
}: DesktopShellProps) {
  const isPaper = true;

  return (
    <div
      className={`desktop-shell w-full max-w-full overflow-x-clip flex flex-col ${
        isPaper ? 'bg-[#f4efe2] text-[#221f1b]' : 'bg-[#111214] text-[#ededee]'
      }`}
    >
      <DesktopHeader
        venue={venue}
        route={route}
        onNavigate={onNavigate}
        onOpenBooking={onOpenBooking}
        onOpenTrack={onOpenTrack}
      />

      <main className="flex-1 w-full min-w-0">{children}</main>

      {route !== '/book' && (
        <DesktopFooter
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
