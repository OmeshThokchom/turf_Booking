import { lazy, Suspense } from 'react';
import type { BookingAddon, Pitch, PublicBookingReceipt, VenueSettings } from '@shared';
import { useViewport } from '../../hooks/useViewport';
import { useBookingController, type BookingPreset } from '../../hooks/useBookingController';

export type { BookingPreset };

const DesktopBookingView = lazy(() => import('./desktop/DesktopBookingView'));
const MobileBookingView = lazy(() => import('./mobile/MobileBookingView'));

interface BookingPageProps {
  venue: VenueSettings;
  pitches: Pitch[];
  addons: BookingAddon[];
  preset: BookingPreset | null;
  onBackToArena: () => void;
  onBookingCreated: (receipt: PublicBookingReceipt, phone: string) => void;
}

export function BookingPage({
  venue,
  pitches,
  addons,
  preset,
  onBackToArena,
  onBookingCreated,
}: BookingPageProps) {
  const { isDesktop } = useViewport();
  const ctrl = useBookingController({ venue, pitches, addons, preset, onBookingCreated });

  if (!ctrl.activePitch) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
        <div className="rounded-xl border border-white/[0.08] bg-[#17181b] p-8 text-center text-sm text-[#a1a3a8]">
          No active turf pitches available right now.
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#f4efe2]" />}>
      {isDesktop ? (
        <DesktopBookingView
          venue={venue}
          pitches={pitches}
          ctrl={ctrl}
          onBackToArena={onBackToArena}
        />
      ) : (
        <MobileBookingView
          venue={venue}
          pitches={pitches}
          ctrl={ctrl}
          onBackToArena={onBackToArena}
        />
      )}
    </Suspense>
  );
}
