import { buildWhatsAppUrl, type VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { IlsaLogo } from '../ui/IlsaLogo';

interface NavbarProps {
  venue: VenueSettings;
  route: AppRoute;
  onNavigate: (route: AppRoute, sectionHash?: string) => void;
  onOpenBooking: () => void;
  onOpenTrack: () => void;
}

export function Navbar({
  venue,
  route,
  onNavigate,
  onOpenBooking,
  onOpenTrack,
}: NavbarProps) {
  const whatsappLink = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}, I have a question about booking a turf slot.`
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#111214]/92 backdrop-blur-md safe-top">
      <div className="mx-auto flex h-12 sm:h-[52px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="flex items-center gap-2 min-w-0"
        >
          <IlsaLogo variant="mark" className="h-7 w-7 shrink-0" />
          <span className="text-[13px] sm:text-sm font-medium tracking-[-0.01em] text-[#ededee] truncate">
            {venue.name}
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-5 text-[13px] text-[#a1a3a8] shrink-0">
          <a
            href="/book"
            onClick={(e) => {
              e.preventDefault();
              onOpenBooking();
            }}
            className={`transition-colors duration-150 ${
              route === '/book' ? 'text-[#2bb673] font-medium' : 'hover:text-[#ededee]'
            }`}
          >
            Book a slot
          </a>
          <a
            href="/#arena"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', 'arena');
            }}
            className="hover:text-[#ededee] transition-colors duration-150"
          >
            Arena
          </a>
          <a
            href="/#programs"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', 'programs');
            }}
            className="hover:text-[#ededee] transition-colors duration-150"
          >
            Training
          </a>
          <a
            href="/#location"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', 'location');
            }}
            className="hover:text-[#ededee] transition-colors duration-150"
          >
            Location
          </a>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenTrack}
            className="hidden sm:inline-block text-[13px] text-[#a1a3a8] hover:text-[#ededee] transition-colors duration-150 cursor-pointer"
          >
            Track booking
          </button>
          <a
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center rounded-lg bg-[#ededee] hover:bg-white px-3 text-xs font-medium text-[#111214] transition-colors duration-150"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </header>
  );
}
