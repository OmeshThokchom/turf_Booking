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
  { key: 'anime', label: 'Anime action', swatch: '#2be08c' },
  { key: 'morning', label: 'Morning mist', swatch: '#8ab07c' },
  { key: 'golden', label: 'Golden hour', swatch: '#d9763b' },
  { key: 'floodlights', label: 'Floodlights', swatch: '#5f7688' },
];

interface DesktopHeroProps {
  venue: VenueSettings;
  pitches: Pitch[];
  onStartBooking: (preset?: {
    dateStr?: string;
    startMinute?: number;
    durationMinutes?: number;
    pitchId?: string;
  }) => void;
}

export function DesktopHero({ venue, pitches, onStartBooking }: DesktopHeroProps) {
  const [stageMode, setStageMode] = useState<HeroStageMode>('anime');
  const primaryPitch = pitches[0];
  const nextOpen = useNextOpenSlot(venue, primaryPitch);
  const isAnime = stageMode === 'anime';

  const stageCaption = isAnime
    ? 'High-action Japanese anime reel · four-tower floodlit 7v7 matchday energy'
    : WATERCOLOR_MOODS[stageMode].caption;

  return (
    <section
      id="top"
      data-header-tone={isAnime ? 'dark' : 'paper'}
      className="relative overflow-hidden min-h-[700px] flex items-center"
    >
      {/* Full-Bleed High-Action Anime Background Video OR Interactive Hand-Painted Watercolor Pitch */}
      <div className="absolute inset-0">
        {isAnime ? <AnimeActionBackdrop /> : <WatercolorPitchCanvas mood={stageMode} />}
      </div>

      {/* Left-Aligned Editorial Field-Journal Copy — Right Side Open for the Live Action */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-8 pt-24 pb-24">
        <div className="max-w-xl space-y-6">
          <div className="flex flex-wrap items-center gap-3 wc-wash-enter">
            <span
              className={`inline-flex items-center gap-2 hud-cut-sm hud-outline px-3 py-1 font-wc-mono text-[11px] font-medium tracking-wide ${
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
              className={`font-wc-mono text-xs ${isAnime ? 'text-[#cfd9d4]' : 'text-[#5c5347]'}`}
            >
              {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)} daily
            </span>
          </div>

          <div className="space-y-3">
            <h1
              className={`font-wc-serif text-[58px] xl:text-[68px] font-semibold tracking-[-0.02em] leading-[1.0] wc-wash-enter wc-delay-1 ${
                isAnime
                  ? 'text-[#f7f3e8] drop-shadow-[0_4px_24px_rgba(0,0,0,0.55)]'
                  : 'text-[#221f1b]'
              }`}
            >
              {venue.name}
            </h1>
            <p
              className={`font-wc-hand text-2xl wc-reveal-ink wc-delay-2 ${
                isAnime
                  ? 'text-[#67f2b0] drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]'
                  : 'text-[#2b6b49]'
              }`}
            >
              — painted in Manipur valley mist, lit by four floodlight towers after dusk
            </p>
          </div>

          <p
            className={`text-[15.5px] leading-relaxed max-w-lg wc-wash-enter wc-delay-2 ${
              isAnime ? 'text-[#e2e7e4]/92' : 'text-[#4c443a]'
            }`}
          >
            Book floodlit 5v5, 6v6, and 7v7 sessions in 30-minute intervals. Check live
            availability, choose your kickoff, and settle directly at the arena.
          </p>

          {/* Primary Action + Quiet Next Open Slot Shortcut */}
          <div className="flex flex-wrap items-center gap-3.5 pt-1 wc-wash-enter wc-delay-3">
            <button
              type="button"
              onClick={() => onStartBooking()}
              className={`inline-flex h-12 items-center gap-2.5 hud-cut hud-sheen px-7 text-sm font-semibold tracking-wide transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                isAnime
                  ? 'bg-[#2be08c] hover:bg-[#3bf09c] text-[#07141d]'
                  : 'bg-[#221f1b] hover:bg-[#342f29] text-[#f4efe2]'
              }`}
            >
              <span>Open 3D booking studio</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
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
                className={`inline-flex h-12 items-center gap-2.5 hud-cut hud-outline backdrop-blur-md px-5 text-xs transition-colors cursor-pointer ${
                  isAnime
                    ? 'hud-border-dark bg-[#0b1822]/74 hover:bg-[#0b1822]/90 text-[#f4f7f5]'
                    : 'hud-border-forest bg-[#f8f4ea]/88 hover:bg-[#f8f4ea] text-[#221f1b]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rotate-45 ${
                    isAnime ? 'bg-[#2be08c]' : 'bg-[#2b6b49]'
                  }`}
                />
                <span className="font-wc-mono font-medium">
                  Next: {nextOpen.dayLabel} · {formatMinuteOfDay(nextOpen.startMinute)}
                </span>
                <span
                  className={`font-wc-mono ${isAnime ? 'text-[#67f2b0]' : 'text-[#2b6b49]'}`}
                >
                  {formatINR(nextOpen.price)}/hr
                </span>
              </button>
            )}
          </div>

          {/* Interactive Stage Switcher: High-Action Anime Reel + Live Watercolor Moods */}
          <div className="pt-4 space-y-2 wc-wash-enter wc-delay-3">
            <div className="flex flex-wrap items-center gap-2">
              {STAGE_OPTIONS.map((opt) => {
                const active = stageMode === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setStageMode(opt.key)}
                    className={`inline-flex h-9 items-center gap-2 hud-cut-sm hud-outline px-4 text-xs font-medium transition-all duration-200 cursor-pointer backdrop-blur-md ${
                      isAnime
                        ? active
                          ? 'hud-border-emerald bg-[#2be08c]/18 text-[#f7f3e8]'
                          : 'hud-border-dark bg-[#07141d]/64 text-[#cfd8d4] hover:text-white'
                        : active
                        ? 'hud-border-ink bg-[#221f1b] text-[#f4efe2]'
                        : 'hud-border-ink-soft bg-[#f4efe2]/84 text-[#4c443a] hover:text-[#221f1b]'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rotate-45 border border-black/20"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
            <p
              className={`font-wc-mono text-[11px] pl-1 ${
                isAnime ? 'text-[#b9c8c2]' : 'text-[#6d6356]'
              }`}
            >
              {stageCaption}
            </p>
          </div>
        </div>
      </div>

      <HeroGamingSeam tone={isAnime ? 'dark' : 'paper'} />
    </section>
  );
}
