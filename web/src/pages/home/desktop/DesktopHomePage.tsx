import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { formatHour, formatINR, type Pitch, type TrainingProgram, type VenueSettings } from '@shared';
import type { AppRoute } from '../../../hooks/useRoute';
import { ArenaChronicleSection } from '../../../features/stats/ArenaChronicleSection';
import { ArenaFaqSection } from '../../../features/faq/ArenaFaqSection';
import { DesktopHero } from './DesktopHero';

interface DesktopHomePageProps {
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

const SQUAD_PRESETS = [
  { key: '5v5', label: '5 v 5', players: 10, note: 'Fast cages, tight first touch' },
  { key: '6v6', label: '6 v 6', players: 12, note: 'Balanced box-to-box tempo' },
  { key: '7v7', label: '7 v 7', players: 14, note: 'Full arena width & wing play' },
] as const;

export function DesktopHomePage({
  venue,
  pitches,
  programs,
  onNavigate,
  onStartBooking,
}: DesktopHomePageProps) {
  const primaryPitch = pitches[0];
  const [squadIdx, setSquadIdx] = useState(2);
  const activeSquad = SQUAD_PRESETS[squadIdx];

  const baseNightPrice = primaryPitch?.night_price ?? 1200;
  const baseDayPrice = primaryPitch?.day_price ?? 900;
  const perPlayerNight = Math.ceil(baseNightPrice / activeSquad.players);
  const perPlayerDay = Math.ceil(baseDayPrice / activeSquad.players);

  return (
    <div className="wc-sheet wc-paper-grain">
      <DesktopHero venue={venue} pitches={pitches} onStartBooking={onStartBooking} />

      {/* Field-Journal Ruled Measurements Strip */}
      <section className="border-b border-[#221f1b]/12">
        <div className="mx-auto max-w-7xl px-8 py-8 grid grid-cols-4 divide-x divide-[#221f1b]/12">
          <div className="pr-6">
            <p className="font-wc-mono text-[11px] text-[#7a7062]">Match hours</p>
            <p className="font-wc-serif text-2xl font-semibold text-[#221f1b] mt-1">
              {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
            </p>
            <p className="font-wc-hand text-base text-[#5c5347]">Open every day of the week</p>
          </div>

          <div className="px-6">
            <p className="font-wc-mono text-[11px] text-[#7a7062]">Day &amp; floodlight rates</p>
            <p className="font-wc-serif text-2xl font-semibold text-[#221f1b] mt-1">
              {formatINR(baseDayPrice)} – {formatINR(baseNightPrice)}
              <span className="font-wc-mono text-xs font-normal text-[#7a7062]"> /hr</span>
            </p>
            <p className="font-wc-hand text-base text-[#5c5347]">
              Lights on from {formatHour(venue.floodlight_start_hour)}
            </p>
          </div>

          <div className="px-6">
            <p className="font-wc-mono text-[11px] text-[#7a7062]">Flexible scheduling</p>
            <p className="font-wc-serif text-2xl font-semibold text-[#221f1b] mt-1">
              30-min increments
            </p>
            <p className="font-wc-hand text-base text-[#5c5347]">Book 1 hr up to 6 hrs straight</p>
          </div>

          <div className="pl-6">
            <p className="font-wc-mono text-[11px] text-[#7a7062]">Counter settlement</p>
            <p className="font-wc-serif text-2xl font-semibold text-[#2b6b49] mt-1">
              Pay at the turf
            </p>
            <p className="font-wc-hand text-base text-[#5c5347]">Zero online booking fee</p>
          </div>
        </div>
      </section>

      {/* Live Painted Arena Chronicle: Hours Played, Teams Booked & Animated Watercolor Graph */}
      <ArenaChronicleSection
        arenaShortName={venue.short_name}
        onStartBooking={() => onStartBooking()}
      />

      {/* Specimen Plate: Squad Size & Per-Player Cost Ledger */}
      <section className="mx-auto max-w-7xl px-8 py-20">
        <div className="grid grid-cols-12 gap-12 items-center">
          <div className="col-span-5 space-y-5">
            <p className="font-wc-hand text-xl text-[#2b6b49]">Plate I — Squad Ledger</p>
            <h2 className="font-wc-serif text-4xl font-semibold tracking-[-0.02em] text-[#221f1b] leading-[1.08]">
              Split the pitch cleanly across your squad
            </h2>
            <p className="text-sm text-[#5c5347] leading-relaxed">
              Choose your match format to see the exact per-player share before you step onto the
              turf, then orbit the full 360° 3D stadium on the booking page.
            </p>

            <div className="flex items-center gap-2 pt-1">
              {SQUAD_PRESETS.map((sq, idx) => (
                <button
                  key={sq.key}
                  type="button"
                  onClick={() => setSquadIdx(idx)}
                  className={`h-10 hud-cut-sm hud-outline px-4 font-wc-mono text-xs font-medium transition-colors cursor-pointer ${
                    idx === squadIdx
                      ? 'hud-border-ink bg-[#221f1b] text-[#f4efe2]'
                      : 'hud-border-ink-soft bg-[#f8f4ea] text-[#4c443a] hover:text-[#221f1b]'
                  }`}
                >
                  {sq.label}
                </button>
              ))}
            </div>
          </div>

          <div className="col-span-7">
            <div className="hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea]/90 p-7 space-y-6">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#221f1b]/10">
                <div>
                  <p className="font-wc-mono text-xs text-[#7a7062]">
                    {activeSquad.players} players on the turf
                  </p>
                  <h3 className="font-wc-serif text-3xl font-semibold text-[#221f1b] mt-1">
                    {activeSquad.label} Formation
                  </h3>
                  <p className="font-wc-hand text-lg text-[#5c5347] mt-0.5">{activeSquad.note}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartBooking()}
                  className="inline-flex h-10 items-center gap-1.5 hud-cut hud-sheen bg-[#2b6b49] hover:bg-[#23593c] px-5 text-xs font-medium text-[#f4efe2] transition-colors cursor-pointer"
                >
                  <span>Preview in 3D</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] p-4">
                  <p className="font-wc-mono text-[11px] text-[#7a7062]">Daylight session (1 hr)</p>
                  <p className="font-wc-serif text-3xl font-semibold text-[#221f1b] mt-1">
                    {formatINR(perPlayerDay)}
                    <span className="font-wc-mono text-xs font-normal text-[#7a7062]">
                      {' '}
                      / player
                    </span>
                  </p>
                  <p className="font-wc-mono text-[11px] text-[#5c5347] mt-1">
                    {formatINR(baseDayPrice)} total ÷ {activeSquad.players}
                  </p>
                </div>

                <div className="hud-card-sm hud-frame hud-border-forest bg-[#2b6b49]/[0.07] p-4">
                  <p className="font-wc-mono text-[11px] text-[#2b6b49]">
                    Evening floodlights (1 hr)
                  </p>
                  <p className="font-wc-serif text-3xl font-semibold text-[#221f1b] mt-1">
                    {formatINR(perPlayerNight)}
                    <span className="font-wc-mono text-xs font-normal text-[#5c5347]">
                      {' '}
                      / player
                    </span>
                  </p>
                  <p className="font-wc-mono text-[11px] text-[#5c5347] mt-1">
                    {formatINR(baseNightPrice)} total ÷ {activeSquad.players}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Painted Journal Chapters: Dedicated Pages (/about & /training) */}
      <section className="border-t border-[#221f1b]/12 bg-[#eee7d6]/65">
        <div className="mx-auto max-w-7xl px-8 py-20 space-y-8">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="font-wc-hand text-xl text-[#c8442a]">Field Chapters</p>
              <h2 className="font-wc-serif text-4xl font-semibold tracking-[-0.02em] text-[#221f1b] mt-1">
                Explore the arena &amp; coaching desk
              </h2>
            </div>
            <p className="font-wc-mono text-xs text-[#7a7062]">{venue.address}</p>
          </div>

          <div className="grid grid-cols-2 gap-8">
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/about');
              }}
              className="group overflow-hidden hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea] transition-all duration-200 flex flex-col"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-[#e5dcc6]">
                <img
                  src="/images/ilsa-hero-pitch.jpg"
                  alt={`Inside ${venue.name}`}
                  loading="lazy"
                  className="h-full w-full object-cover sepia-[0.14] contrast-[0.96] transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(244,239,226,0) 55%, rgba(248,244,234,0.88) 100%)',
                  }}
                />
              </div>
              <div className="p-6 flex items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="font-wc-hand text-lg text-[#2b6b49]">Chapter I · The Ground</p>
                  <h3 className="font-wc-serif text-2xl font-semibold text-[#221f1b]">
                    Inside {venue.short_name} &amp; valley map
                  </h3>
                  <p className="text-sm text-[#5c5347] max-w-md">
                    Inspect the turf surface, four-tower LED lighting, amenities, and exact route in
                    Mayang Imphal.
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center hud-cut-sm hud-outline hud-border-ink text-[#221f1b] transition-colors group-hover:bg-[#221f1b] group-hover:text-[#f4efe2]">
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </span>
              </div>
            </a>

            <a
              href="/training"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/training');
              }}
              className="group overflow-hidden hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea] transition-all duration-200 flex flex-col"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-[#e5dcc6]">
                <img
                  src="/images/ilsa-training-session.jpg"
                  alt={`Training at ${venue.name}`}
                  loading="lazy"
                  className="h-full w-full object-cover sepia-[0.14] contrast-[0.96] transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(244,239,226,0) 55%, rgba(248,244,234,0.88) 100%)',
                  }}
                />
              </div>
              <div className="p-6 flex items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="font-wc-hand text-lg text-[#2b6b49]">Chapter II · Coaching</p>
                  <h3 className="font-wc-serif text-2xl font-semibold text-[#221f1b]">
                    Training &amp; academy{programs.length > 0 ? ` (${programs.length} batches)` : ''}
                  </h3>
                  <p className="text-sm text-[#5c5347] max-w-md">
                    Morning &amp; evening youth coaching, agility conditioning, and club tactical
                    practice batches.
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center hud-cut-sm hud-outline hud-border-ink text-[#221f1b] transition-colors group-hover:bg-[#221f1b] group-hover:text-[#f4efe2]">
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </span>
              </div>
            </a>
          </div>
        </div>
      </section>

      <ArenaFaqSection
        venue={venue}
        primaryPitch={primaryPitch}
        onNavigate={onNavigate}
        onStartBooking={() => onStartBooking()}
      />
    </div>
  );
}

export default DesktopHomePage;
