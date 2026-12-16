import type { VenueSettings } from '@shared';
import { IlsaLogo } from '../ui/IlsaLogo';

export function Footer({ venue }: { venue: VenueSettings }) {
  return (
    <footer className="border-t border-white/[0.08] bg-[#0c0d0f] py-8">
      <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 text-xs text-[#7c7f87]">
        <div className="flex items-center gap-3">
          <IlsaLogo variant="lockup" className="h-9 w-9 shrink-0" />
          <span className="hidden sm:inline text-white/15">|</span>
          <p className="hidden sm:block">{venue.address}</p>
        </div>
        <p className="font-mono-num">{venue.plus_code}</p>
      </div>
    </footer>
  );
}
