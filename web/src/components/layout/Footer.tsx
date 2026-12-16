import type { VenueSettings } from '@shared';

export function Footer({ venue }: { venue: VenueSettings }) {
  return (
    <footer className="border-t border-white/10 bg-black/50 py-8">
      <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-3 px-4 text-xs text-zinc-500 sm:px-6">
        <p>
          © {new Date().getFullYear()} {venue.name} ({venue.short_name}). All rights reserved.
        </p>
        <p>{venue.city} · Powered by ILSA Turf Booking</p>
      </div>
    </footer>
  );
}
