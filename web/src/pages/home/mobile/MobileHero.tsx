import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  formatHour,
  formatINR,
  formatMinuteOfDay,
  type Pitch,
  type VenueSettings,
} from '@shared';
import { useNextOpenSlot } from '../../../hooks/useNextOpenSlot';
import {
  WATERCOLOR_MOODS,
  WatercolorPitchCanvas,
  type WatercolorMood,
} from '../../../features/watercolor/WatercolorPitchCanvas';
import { AnimeActionBackdrop } from '../../../components/ui/AnimeActionBackdrop';
import { HeroGamingSeam } from '../../../components/ui/HeroGamingSeam';

type HeroStageMode = 'anime' | WatercolorMood;

const STAGE_OPTIONS: Array<{ key: HeroStageMode; label: string; swatch: string }> = [
  { key: 'anime', label: 'Anime', swatch: '#2be08c' },
  { key: 'morning', label: 'Morning', swatch: '#8ab07c' },
  { key: 'golden', label: 'Golden hr', swatch: '#d9763b' },
  { key: 'floodlights', label: 'Lights', swatch: '#5f7688' },
];

interface MobileHeroProps {
  venue: VenueSettings;
  pitches: Pitch[];
  onStartBooking: (preset?: {
    dateStr?: string;
    startMinute?: number;
    durationMinutes?: number;
    pitchId?: string;
  }) => void;
}

export function MobileHero({ venue, pitches, onStartBooking }: MobileHeroProps) {
  const [stageMode, setStageMode] = useState<HeroStageMode>('anime');
  const primaryPitch = pitches[0];
  const nextOpen = useNextOpenSlot(venue, primaryPitch);
  const isAnime = stageMode === 'anime';

  const stageCaption = isAnime
    ? 'High-action floodlit 7v7 anime matchday reel'
    : WATERCOLOR_MOODS[stageMode].caption;

  return (
    <section
      id="top"
      data-header-tone={isAnime ? 'dark' : 'paper'}
      className="relative overflow-hidden min-h-[656px] flex flex-col justify-between"
    >
      {/* Full-Bleed High-Action Anime Background Video OR Live Hand-Painted Watercolor Canvas */}
      <div className="absolute inset-0">
        {isAnime ? (
          <AnimeActionBackdrop compact />
        ) : (
          <>
            <WatercolorPitchCanvas mood={stageMode} compact />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(244,239,226,0.22) 0%, rgba(244,239,226,0.08) 28%, rgba(244,239,226,0.72) 58%, rgba(244,239,226,0.95) 86%, rgba(244,239,226,0.98) 100%)',
              }}
            />
          </>
        )}
      </div>

      {/* Top Metadata Strip Floating Cleanly Below the Adaptive Header */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-16">
        <span
          className={`inline-flex items-center gap-1.5 hud-cut-sm hud-outline px-2.5 py-1 font-wc-mono text-[10px] font-medium tracking-wide ${
            isAnime
              ? 'hud-border-emerald bg-[#07141d]/72 text-[#e8f7ef] backdrop-blur-md'
              : 'hud-border-rust bg-[#f8f4ea]/85 text-[#c8442a]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rotate-45 ${
              isAnime ? 'bg-[#2be08c] shadow-[0_0_8px_#2be08c]' : 'bg-[#c8442a]'
            }`}
          />
          Mayang Imphal · ESTD 2026
        </span>
        <span
          className={`font-wc-mono text-[11px] ${
            isAnime
              ? 'text-[#dce5e0] drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]'
              : 'text-[#5c5347]'
          }`}
        >
          {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
        </span>
      </div>

      {/* Open Action Window — Leaves the Upper-Middle Frame Clear for the Anime Strikers */}
      <div aria-hidden="true" className="min-h-[168px] shrink-0" />

      {/* Editorial Copy, Actions & Stage Switcher Layered Over the Full-Bleed Backdrop */}
      <div className="relative z-10 px-4 pb-12 space-y-4">
        <div className="space-y-1.5">
          <h1
            className={`font-wc-serif text-[36px] font-semibold tracking-[-0.02em] leading-[1.04] ${
              isAnime
                ? 'text-[#f7f3e8] drop-shadow-[0_4px_20px_rgba(0,0,0,0.65)]'
                : 'text-[#221f1b]'
            }`}
          >
            {venue.name}
          </h1>
          <p
            className={`font-wc-hand text-xl ${
              isAnime
                ? 'text-[#67f2b0] drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]'
                : 'text-[#2b6b49]'
            }`}
          >
            {stageCaption}
          </p>
        </div>

        <p
          className={`text-sm leading-relaxed ${
            isAnime ? 'text-[#e2e7e4]/92' : 'text-[#4c443a]'
          }`}
        >
          Book floodlit 5v5 to 7v7 sessions in 30-minute intervals, and settle directly at the
          arena.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onStartBooking()}
            className={`inline-flex w-full h-11 items-center justify-center gap-2 hud-cut hud-sheen px-5 text-xs font-semibold tracking-wide transition-all active:scale-[0.985] cursor-pointer ${
              isAnime
                ? 'bg-[#2be08c] hover:bg-[#3bf09c] text-[#07141d]'
                : 'bg-[#221f1b] text-[#f4efe2]'
            }`}
          >
            <span>Book a slot</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.1} />
          </button>

          {nextOpen && (
            <button
              type="button"
              onClick={() =>
                onStartBooking({
                  dateStr: nextOpen.dateStr,
                  startMinute: nextOpen.startMinute,
                  durationMinutes: 60,
                  pitchId: primaryPitch?.id,
                })
              }
              className={`flex w-full items-center justify-between gap-2 hud-cut hud-outline px-4 py-3 text-left backdrop-blur-md cursor-pointer active:scale-[0.99] transition-colors ${
                isAnime
                  ? 'hud-border-dark bg-[#0b1822]/74 hover:bg-[#0b1822]/88'
                  : 'hud-border-forest bg-[#f8f4ea]/88'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`font-wc-mono text-[10px] uppercase tracking-wider ${
                    isAnime ? 'text-[#67f2b0]' : 'text-[#2b6b49]'
                  }`}
                >
                  Next open kickoff
                </p>
                <p
                  className={`font-wc-mono text-xs font-medium mt-0.5 truncate ${
                    isAnime ? 'text-[#f4f7f5]' : 'text-[#221f1b]'
                  }`}
                >
                  {nextOpen.dayLabel} · {formatMinuteOfDay(nextOpen.startMinute)} ·{' '}
                  {formatINR(nextOpen.price)}/hr
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${
                  isAnime ? 'text-[#67f2b0]' : 'text-[#2b6b49]'
                }`}
              >
                <span>Select</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
            </button>
          )}
        </div>

        {/* Stage Switcher Pills (Anime Action + Hand-Painted Moods) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {STAGE_OPTIONS.map((opt) => {
            const active = stageMode === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStageMode(opt.key)}
                className={`inline-flex h-7 items-center gap-1.5 hud-cut-sm hud-outline px-3 text-[11px] font-medium backdrop-blur-md transition-colors cursor-pointer ${
                  isAnime
                    ? active
                      ? 'hud-border-emerald bg-[#2be08c]/18 text-[#f7f3e8]'
                      : 'hud-border-dark bg-[#07141d]/64 text-[#d2dcd8]'
                    : active
                    ? 'hud-border-ink bg-[#221f1b] text-[#f4efe2]'
                    : 'hud-border-ink-soft bg-[#f4efe2]/88 text-[#4c443a]'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rotate-45"
                  style={{ backgroundColor: opt.swatch }}
                />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <HeroGamingSeam tone={isAnime ? 'dark' : 'paper'} compact />
    </section>
  );
}
