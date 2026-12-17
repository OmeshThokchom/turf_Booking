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

const MOOD_OPTIONS: Array<{ key: WatercolorMood; label: string; swatch: string }> = [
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
  const [mood, setMood] = useState<WatercolorMood>('morning');
  const primaryPitch = pitches[0];
  const nextOpen = useNextOpenSlot(venue, primaryPitch);

  return (
    <section
      id="top"
      className="relative overflow-hidden min-h-[660px] flex items-center border-b border-[#221f1b]/12"
    >
      {/* Full-Bleed Live Hand-Painted Watercolor Pitch & Animated Players */}
      <div className="absolute inset-0">
        <WatercolorPitchCanvas mood={mood} />
      </div>

      {/* Left-Aligned Editorial Field-Journal Copy — Right Side Open for the Live Painting */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-8 pt-24 pb-16">
        <div className="max-w-xl space-y-6">
          <div className="flex flex-wrap items-center gap-3 wc-wash-enter">
            <span className="wc-stamp inline-flex items-center gap-1.5 rounded-sm px-2.5 py-0.5 font-wc-mono text-[11px] font-medium tracking-wide">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c8442a]" />
              Mayang Imphal · ESTD 2026
            </span>
            <span className="font-wc-mono text-xs text-[#5c5347]">
              {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)} daily
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="font-wc-serif text-[58px] xl:text-[68px] font-semibold tracking-[-0.02em] text-[#221f1b] leading-[1.0] wc-wash-enter wc-delay-1">
              {venue.name}
            </h1>
            <p className="font-wc-hand text-2xl text-[#2b6b49] wc-reveal-ink wc-delay-2">
              — painted in Manipur valley mist, lit by four floodlight towers after dusk
            </p>
          </div>

          <p className="text-[15.5px] text-[#4c443a] leading-relaxed max-w-lg wc-wash-enter wc-delay-2">
            Book floodlit 5v5, 6v6, and 7v7 sessions in 30-minute intervals. Check live
            availability, choose your kickoff, and settle directly at the arena.
          </p>

          {/* Primary Action + Quiet Next Open Slot Shortcut */}
          <div className="flex flex-wrap items-center gap-3.5 pt-1 wc-wash-enter wc-delay-3">
            <button
              type="button"
              onClick={() => onStartBooking()}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#221f1b] hover:bg-[#342f29] px-6 text-sm font-medium text-[#f4efe2] shadow-[0_6px_20px_rgba(34,31,27,0.16)] transition-all duration-200 active:scale-[0.98] cursor-pointer"
            >
              <span>Open 3D booking studio</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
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
                className="inline-flex h-12 items-center gap-2.5 rounded-full border border-[#2b6b49]/30 bg-[#f8f4ea]/85 hover:bg-[#f8f4ea] backdrop-blur-sm px-4 text-xs text-[#221f1b] transition-colors cursor-pointer"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#2b6b49]" />
                <span className="font-wc-mono font-medium">
                  Next: {nextOpen.dayLabel} · {formatMinuteOfDay(nextOpen.startMinute)}
                </span>
                <span className="font-wc-mono text-[#2b6b49]">
                  {formatINR(nextOpen.price)}/hr
                </span>
              </button>
            )}
          </div>

          {/* Interactive Pigment Mood Palette (Repaints the Canvas Live!) */}
          <div className="pt-4 space-y-2 wc-wash-enter wc-delay-3">
            <div className="flex items-center gap-2.5">
              {MOOD_OPTIONS.map((opt) => {
                const active = mood === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setMood(opt.key)}
                    className={`inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-all duration-200 cursor-pointer ${
                      active
                        ? 'border-[#221f1b] bg-[#221f1b] text-[#f4efe2]'
                        : 'border-[#221f1b]/16 bg-[#f4efe2]/82 text-[#4c443a] hover:border-[#221f1b]/40 hover:text-[#221f1b]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="font-wc-mono text-[11px] text-[#6d6356] pl-1">
              {WATERCOLOR_MOODS[mood].caption}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
