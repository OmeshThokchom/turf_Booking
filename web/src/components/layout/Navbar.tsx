import { buildWhatsAppUrl, type VenueSettings } from '@shared';

interface NavbarProps {
  venue: VenueSettings;
  onOpenTrack: () => void;
}

export function Navbar({ venue, onOpenTrack }: NavbarProps) {
  const whatsappLink = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}, I have a question about booking a turf slot.`
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#111214]/90 backdrop-blur-md safe-top">
      <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <a href="#top" className="flex items-center gap-2.5 min-w-0">
          {/* Flat pitch-touchline geometric mark in solid off-white */}
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/[0.14] bg-[#17181b] text-[#ededee]"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="2" width="12" height="10" rx="1" stroke="currentColor" strokeWidth="1.25" />
              <line x1="7" y1="2" x2="7" y2="12" stroke="currentColor" strokeWidth="1.25" />
              <circle cx="7" cy="7" r="2" stroke="#2bb673" strokeWidth="1.25" />
            </svg>
          </span>
          <span className="text-sm sm:text-[15px] font-medium tracking-[-0.01em] text-[#ededee] truncate">
            {venue.name}
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm text-[#a1a3a8] shrink-0">
          <a href="#book" className="hover:text-[#ededee] transition-colors duration-150">
            Book a slot
          </a>
          <a href="#programs" className="hover:text-[#ededee] transition-colors duration-150">
            Training
          </a>
          <a href="#location" className="hover:text-[#ededee] transition-colors duration-150">
            Location
          </a>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenTrack}
            className="hidden sm:inline-block text-sm text-[#a1a3a8] hover:text-[#ededee] transition-colors duration-150 cursor-pointer"
          >
            Track booking
          </button>
          <a
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 sm:h-9 items-center rounded-lg bg-[#ededee] hover:bg-white px-3.5 sm:px-4 text-xs sm:text-sm font-medium text-[#111214] transition-colors duration-150"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </header>
  );
}
