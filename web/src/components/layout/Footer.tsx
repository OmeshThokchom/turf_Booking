import type { VenueSettings } from '@shared';

export function Footer({ venue }: { venue: VenueSettings }) {
  return (
    <footer className="border-t border-white/[0.08] bg-[#0c0d0f] py-8">
      <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-3 px-6 text-xs text-[#7c7f87]">
        <p>
          {venue.name} ({venue.short_name}) · {venue.address}
        </p>
        <p className="font-mono-num">{venue.plus_code}</p>
      </div>
    </footer>
  );
}
