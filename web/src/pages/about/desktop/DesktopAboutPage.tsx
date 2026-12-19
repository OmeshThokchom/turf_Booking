import { ArrowRight, Clock, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { formatHour, formatINR, type Pitch, type VenueSettings } from '@shared';
import { ArenaShowcase } from '../../../features/gallery/ArenaShowcase';
import { LocationSection } from '../../../features/location/LocationSection';
import { SocialLinksRow } from '../../../components/ui/SocialLinksRow';

interface DesktopAboutPageProps {
  venue: VenueSettings;
  pitches: Pitch[];
  onOpenBooking: () => void;
}

export function DesktopAboutPage({ venue, pitches, onOpenBooking }: DesktopAboutPageProps) {
  const primaryPitch = pitches[0];

  return (
    <div className="wc-sheet wc-paper-grain min-h-screen">
      {/* Editorial Widescreen About Hero */}
      <section className="border-b border-[#221f1b]/12">
        <div className="mx-auto max-w-7xl px-8 pt-24 pb-16">
          <div className="grid grid-cols-12 gap-12 items-center">
            <div className="col-span-7 space-y-6 wc-wash-enter">
              <div className="flex items-center gap-3">
                <span className="wc-stamp inline-flex items-center gap-1.5 rounded-sm px-2.5 py-0.5 font-wc-mono text-[11px] font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c8442a]" />
                  {venue.city} · ESTD 2026
                </span>
                <span className="font-wc-mono text-xs text-[#6d6356]">
                  Plus Code · {venue.plus_code}
                </span>
              </div>

              <div className="space-y-2.5">
                <h1 className="font-wc-serif text-[52px] xl:text-[60px] font-semibold tracking-[-0.02em] text-[#221f1b] leading-[1.02]">
                  {venue.name}
                </h1>
                <p className="font-wc-hand text-2xl text-[#2b6b49]">
                  — floodlit artificial football turf built for Mayang Imphal
                </p>
              </div>

              <p className="text-[15.5px] text-[#4c443a] leading-relaxed max-w-xl">
                {venue.short_name} pairs a FIFA-grade playing surface with four-tower evening
                floodlights and 30-minute flexible scheduling — giving local squads, academies, and
                tournaments a reliable pitch every day of the week.
              </p>

              <div className="grid grid-cols-3 gap-3.5 pt-1 max-w-xl">
                <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea] p-4">
                  <Clock className="w-4 h-4 text-[#2b6b49]" strokeWidth={1.6} />
                  <p className="mt-2.5 font-wc-mono text-xs font-medium text-[#221f1b]">
                    {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#7a7062]">Open every day</p>
                </div>

                <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea] p-4">
                  <Sparkles className="w-4 h-4 text-[#2b6b49]" strokeWidth={1.6} />
                  <p className="mt-2.5 font-wc-mono text-xs font-medium text-[#221f1b]">
                    From {formatHour(venue.floodlight_start_hour)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#7a7062]">4-tower LED floodlights</p>
                </div>

                <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea] p-4">
                  <ShieldCheck className="w-4 h-4 text-[#2b6b49]" strokeWidth={1.6} />
                  <p className="mt-2.5 font-wc-mono text-xs font-medium text-[#221f1b]">
                    {primaryPitch ? `From ${formatINR(primaryPitch.day_price)}/hr` : 'Pay at turf'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#7a7062]">Zero online fee</p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="inline-flex h-11 items-center gap-2 hud-cut hud-sheen bg-[#221f1b] hover:bg-[#35302a] px-6 text-sm font-medium text-[#f4efe2] transition-colors cursor-pointer active:scale-[0.98]"
                >
                  <span>Book a kickoff slot</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
                <a
                  href={venue.maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center gap-2 hud-cut hud-outline hud-border-ink bg-[#f8f4ea] hover:bg-[#eae2cf] px-5 text-sm font-medium text-[#221f1b] transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[#5c5347]" strokeWidth={1.6} />
                  <span>Open in Google Maps</span>
                </a>
              </div>

              <SocialLinksRow venue={venue} paperTheme className="pt-1" />
            </div>

            <div className="col-span-5 wc-wash-enter wc-delay-1">
              <div className="overflow-hidden hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea] p-2.5">
                <div className="relative aspect-[4/3] overflow-hidden hud-card-sm bg-[#e5dcc6]">
                  <img
                    src="/images/ilsa-hero-pitch.jpg"
                    alt={`${venue.name} floodlit pitch`}
                    className="h-full w-full object-cover sepia-[0.1] contrast-[0.98]"
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(244,239,226,0) 64%, rgba(248,244,234,0.85) 100%)',
                    }}
                  />
                </div>
                <div className="px-2 pt-3 pb-1 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-wc-hand text-lg text-[#221f1b] leading-none">{venue.city}</p>
                    <p className="text-xs text-[#6d6356] mt-1">{venue.address}</p>
                  </div>
                  <span className="shrink-0 font-wc-mono text-xs text-[#2b6b49]">ESTD 2026</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Surface & Floodlight Gallery */}
      <ArenaShowcase venue={venue} />

      {/* Full Location, Amenities & Embedded Map */}
      <LocationSection venue={venue} />
    </div>
  );
}

export default DesktopAboutPage;
