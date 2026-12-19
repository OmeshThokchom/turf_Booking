import { ArrowRight, Clock, MapPin, ShieldCheck } from 'lucide-react';
import { formatHour, formatINR, type Pitch, type VenueSettings } from '@shared';
import { ArenaShowcase } from '../../../features/gallery/ArenaShowcase';
import { LocationSection } from '../../../features/location/LocationSection';
import { SocialLinksRow } from '../../../components/ui/SocialLinksRow';

interface MobileAboutPageProps {
  venue: VenueSettings;
  pitches: Pitch[];
  onOpenBooking: () => void;
}

export function MobileAboutPage({ venue, pitches, onOpenBooking }: MobileAboutPageProps) {
  const primaryPitch = pitches[0];

  return (
    <div className="wc-sheet wc-paper-grain min-h-dvh">
      <section className="border-b border-[#221f1b]/12 px-4 pt-5 pb-9 space-y-5 enter-rise">
        <div className="overflow-hidden hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea] p-2">
          <div className="aspect-[16/10] overflow-hidden hud-card-sm bg-[#e5dcc6]">
            <img
              src="/images/ilsa-hero-pitch.jpg"
              alt={`${venue.name} turf arena`}
              className="h-full w-full object-cover sepia-[0.1]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="wc-stamp rounded-sm px-2 py-0.5 font-wc-mono text-[10px] font-medium">
              {venue.city} · ESTD 2026
            </span>
            <span className="font-wc-mono text-[11px] text-[#6d6356]">{venue.plus_code}</span>
          </div>
          <h1 className="font-wc-serif text-4xl font-semibold tracking-[-0.02em] text-[#221f1b] leading-[1.04]">
            {venue.name}
          </h1>
          <p className="font-wc-hand text-xl text-[#2b6b49]">
            Floodlit artificial football turf in Mayang Imphal
          </p>
          <p className="text-sm text-[#4c443a] leading-relaxed">
            Built for 5v5, 6v6, and 7v7 matches, evening knockouts, and structured youth training.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea] p-3.5">
            <Clock className="w-4 h-4 text-[#2b6b49]" strokeWidth={1.6} />
            <p className="mt-2 font-wc-mono text-xs font-medium text-[#221f1b]">
              {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
            </p>
            <p className="text-[11px] text-[#7a7062] mt-0.5">Open daily</p>
          </div>

          <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea] p-3.5">
            <ShieldCheck className="w-4 h-4 text-[#2b6b49]" strokeWidth={1.6} />
            <p className="mt-2 font-wc-mono text-xs font-medium text-[#221f1b]">
              {primaryPitch ? `From ${formatINR(primaryPitch.day_price)}/hr` : 'Pay at turf'}
            </p>
            <p className="text-[11px] text-[#7a7062] mt-0.5">Zero online fee</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenBooking}
            className="inline-flex h-11 items-center justify-center gap-1.5 hud-cut hud-sheen bg-[#221f1b] px-4 text-xs font-medium text-[#f4efe2] active:scale-[0.98] cursor-pointer"
          >
            <span>Book a slot</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
          </button>
          <a
            href={venue.maps_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center justify-center gap-1.5 hud-cut hud-outline hud-border-ink bg-[#f8f4ea] px-4 text-xs font-medium text-[#221f1b]"
          >
            <MapPin className="w-3.5 h-3.5 text-[#5c5347]" strokeWidth={1.6} />
            <span>Directions</span>
          </a>
        </div>

        <SocialLinksRow venue={venue} paperTheme compact />
      </section>

      <ArenaShowcase venue={venue} />
      <LocationSection venue={venue} />
    </div>
  );
}

export default MobileAboutPage;
