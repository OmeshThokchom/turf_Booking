import { MessageCircle, Search, ShieldCheck } from 'lucide-react';
import { buildWhatsAppUrl, type VenueSettings } from '@shared';

interface NavbarProps {
  venue: VenueSettings;
  onOpenTrack: () => void;
}

export function Navbar({ venue, onOpenTrack }: NavbarProps) {
  const whatsappLink = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}! I have a question about booking a turf slot.`
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060d09]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <a href="#top" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-zinc-950 font-display font-bold text-sm shadow-lg shadow-emerald-500/25">
            {venue.short_name}
          </div>
          <div className="leading-tight">
            <p className="font-display font-bold text-sm sm:text-base text-white tracking-tight">
              {venue.name}
            </p>
            <p className="text-[11px] text-emerald-400/90 font-medium">{venue.tagline}</p>
          </div>
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-300">
          <a href="#book" className="hover:text-emerald-400 transition">
            Book Turf
          </a>
          <a href="#programs" className="hover:text-emerald-400 transition">
            Training & Fitness
          </a>
          <a href="#location" className="hover:text-emerald-400 transition">
            Location
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTrack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs sm:text-sm font-medium text-zinc-200 hover:bg-white/10 transition cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Track Booking</span>
            <span className="sm:hidden">Track</span>
          </button>
          <a
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3.5 py-2 text-xs sm:text-sm font-semibold text-zinc-950 transition shadow-md shadow-emerald-500/20"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        </div>
      </div>
    </header>
  );
}

export function TrustStrip() {
  return (
    <div className="border-y border-white/5 bg-white/[0.02]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-2 px-4 py-2.5 text-xs text-zinc-400 sm:px-6">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          Live Real-Time Slot Lock (Zero Double Booking)
        </span>
        <span>0% Gateway Fee · Direct UPI & Cash at Turf</span>
        <span>Instant WhatsApp Confirmation</span>
      </div>
    </div>
  );
}
