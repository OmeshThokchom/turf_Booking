import { ArrowRight } from 'lucide-react';
import { formatHour, type Pitch, type TrainingProgram, type VenueSettings } from '@shared';
import type { AppRoute } from '../../../hooks/useRoute';
import { ArenaChronicleSection } from '../../../features/stats/ArenaChronicleSection';
import { ArenaFaqSection } from '../../../features/faq/ArenaFaqSection';
import { MobileHero } from './MobileHero';

interface MobileHomePageProps {
  venue: VenueSettings;
  pitches: Pitch[];
  programs: TrainingProgram[];
  onNavigate: (route: AppRoute) => void;
  onStartBooking: (preset?: {
    dateStr?: string;
    startMinute?: number;
    durationMinutes?: number;
    pitchId?: string;
  }) => void;
}

export function MobileHomePage({
  venue,
  pitches,
  programs,
  onNavigate,
  onStartBooking,
}: MobileHomePageProps) {
  return (
    <div className="wc-sheet wc-paper-grain">
      <MobileHero venue={venue} pitches={pitches} onStartBooking={onStartBooking} />

      {/* Compact Ruled Arena Facts */}
      <section className="px-4 py-6">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea]/85 p-3.5">
            <p className="font-wc-mono text-[10px] text-[#7a7062]">Floodlights</p>
            <p className="font-wc-serif text-lg font-semibold text-[#221f1b] mt-0.5">
              From {formatHour(venue.floodlight_start_hour)}
            </p>
          </div>
          <div className="hud-card-sm hud-frame hud-border-forest bg-[#f8f4ea]/85 p-3.5">
            <p className="font-wc-mono text-[10px] text-[#7a7062]">Settlement</p>
            <p className="font-wc-serif text-lg font-semibold text-[#2b6b49] mt-0.5">
              Pay at turf
            </p>
          </div>
        </div>
      </section>

      {/* Live Painted Arena Chronicle: Hours Played, Teams Booked & Animated Watercolor Graph */}
      <ArenaChronicleSection
        compact
        arenaShortName={venue.short_name}
        onStartBooking={() => onStartBooking()}
      />

      {/* Painted Journal Chapters leading to /about and /training */}
      <section className="border-t border-[#221f1b]/12 bg-[#eee7d6]/65 px-4 py-10 space-y-3">
        <p className="font-wc-hand text-lg text-[#c8442a]">Field Chapters</p>

        <a
          href="/about"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/about');
          }}
          className="flex items-center justify-between gap-3.5 hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea] p-3.5 active:scale-[0.99]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/images/ilsa-hero-pitch.jpg"
              alt=""
              loading="lazy"
              className="h-14 w-16 shrink-0 hud-cell object-cover sepia-[0.14]"
            />
            <div className="min-w-0">
              <p className="font-wc-serif text-lg font-semibold text-[#221f1b] leading-tight">
                About {venue.short_name} &amp; map
              </p>
              <p className="text-xs text-[#5c5347] mt-0.5 truncate">
                Turf gallery, amenities &amp; directions
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 shrink-0 text-[#5c5347]" strokeWidth={1.75} />
        </a>

        <a
          href="/training"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/training');
          }}
          className="flex items-center justify-between gap-3.5 hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea] p-3.5 active:scale-[0.99]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/images/ilsa-training-session.jpg"
              alt=""
              loading="lazy"
              className="h-14 w-16 shrink-0 hud-cell object-cover sepia-[0.14]"
            />
            <div className="min-w-0">
              <p className="font-wc-serif text-lg font-semibold text-[#221f1b] leading-tight">
                Training &amp; academy{programs.length > 0 ? ` (${programs.length})` : ''}
              </p>
              <p className="text-xs text-[#5c5347] mt-0.5 truncate">
                Youth batches &amp; conditioning
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 shrink-0 text-[#5c5347]" strokeWidth={1.75} />
        </a>
      </section>

      <ArenaFaqSection
        compact
        venue={venue}
        primaryPitch={pitches[0]}
        onNavigate={onNavigate}
        onStartBooking={() => onStartBooking()}
      />
    </div>
  );
}

export default MobileHomePage;
