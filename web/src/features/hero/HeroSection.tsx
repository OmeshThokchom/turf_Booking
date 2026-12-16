import { ArrowDown, MapPin } from 'lucide-react';
import { formatHour, type VenueSettings } from '@shared';

interface HeroSectionProps {
  venue: VenueSettings;
}

export function HeroSection({ venue }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#111214] min-h-[540px] sm:min-h-[600px] flex items-center"
    >
      {/* Full-bleed twilight football pitch scene faded seamlessly into #111214 */}
      <div className="pointer-events-none absolute inset-0">
        <img
          src="/images/ilsa-hero-pitch.jpg"
          alt="Floodlit artificial football turf pitch at twilight at Ima Lairembi Sports Arena"
          fetchPriority="high"
          className="h-full w-full object-cover object-right"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #111214 0%, rgba(17,18,20,0.86) 36%, rgba(17,18,20,0.22) 64%, rgba(17,18,20,0.06) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(17,18,20,0.25) 0%, transparent 25%, rgba(17,18,20,0.68) 84%, #111214 100%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 py-20 sm:py-28">
        <div className="max-w-xl enter-rise">
          <div className="inline-flex items-center gap-2 text-xs text-[#a1a3a8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2bb673]" />
            <span className="font-mono-num">
              Mayang Imphal · {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
            </span>
          </div>

          <h1 className="mt-4 text-4xl sm:text-[56px] font-medium tracking-[-0.03em] text-[#ededee] leading-[1.06]">
            Book floodlit football turf at {venue.name}
          </h1>

          <p className="mt-5 text-base sm:text-lg text-[#a1a3a8] leading-relaxed max-w-lg">
            Check open hourly slots in real time, lock your kickoff with direct UPI or cash at the turf, and confirm on WhatsApp with zero booking fee.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#book"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#ededee] hover:bg-white px-5 text-sm font-medium text-[#111214] transition-colors duration-150 active:scale-[0.98]"
            >
              <span>Book a slot</span>
              <ArrowDown className="w-4 h-4" strokeWidth={1.5} />
            </a>
            <a
              href={venue.maps_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/[0.12] bg-[#17181b]/90 hover:bg-[#202226] px-5 text-sm font-medium text-[#ededee] transition-colors duration-150 btn-highlight"
            >
              <MapPin className="w-4 h-4 text-[#a1a3a8]" strokeWidth={1.5} />
              <span>Directions</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
