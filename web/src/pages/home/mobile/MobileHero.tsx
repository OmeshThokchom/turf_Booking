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
  { key: 'morning', label: 'Morning', swatch: '#8ab07c' },
  { key: 'golden', label: 'Golden hr', swatch: '#d9763b' },
  { key: 'floodlights', label: 'Floodlights', swatch: '#5f7688' },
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
  const [mood, setMood] = useState<WatercolorMood>('morning');
  const primaryPitch = pitches[0];
  const nextOpen = useNextOpenSlot(venue, primaryPitch);

  return (
    <section id="top" className="relative overflow-hidden border-b border-[#221f1b]/12">
      {/* Live Hand-Painted Watercolor Stage on Top */}
      <div className="relative h-[285px] w-full overflow-hidden">
        <WatercolorPitchCanvas mood={mood} compact />
        <div className="absolute bottom-3 left-4 right-4 z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {MOOD_OPTIONS.map((opt) => {
              const active = mood === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setMood(opt.key)}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#221f1b] bg-[#221f1b] text-[#f4efe2]'
                      : 'border-[#221f1b]/18 bg-[#f4efe2]/88 text-[#4c443a]'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: opt.swatch }}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Editorial Copy & Actions on Warm Cotton Paper */}
      <div className="px-4 pt-3 pb-8 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="wc-stamp rounded-sm px-2 py-0.5 font-wc-mono text-[10px] font-medium">
            Mayang Imphal · ESTD 2026
          </span>
          <span className="font-wc-mono text-[11px] text-[#6d6356]">
            {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-wc-serif text-[36px] font-semibold tracking-[-0.02em] text-[#221f1b] leading-[1.04]">
            {venue.name}
          </h1>
          <p className="font-wc-hand text-xl text-[#2b6b49]">
            {WATERCOLOR_MOODS[mood].caption}
          </p>
        </div>

        <p className="text-sm text-[#4c443a] leading-relaxed">
          Book floodlit 5v5 to 7v7 sessions in 30-minute intervals, and settle directly at the
          arena.
        </p>

        <div>
          <button
            type="button"
            onClick={() => onStartBooking()}
            className="inline-flex w-full h-11 items-center justify-center gap-1.5 rounded-full bg-[#221f1b] px-4 text-xs font-medium text-[#f4efe2] active:scale-[0.98] cursor-pointer"
          >
            <span>Book a slot</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
          </button>
        </div>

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
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#2b6b49]/28 bg-[#2b6b49]/[0.08] px-3.5 py-3 text-left cursor-pointer active:scale-[0.99]"
          >
            <div className="min-w-0">
              <p className="font-wc-mono text-[10px] uppercase tracking-wider text-[#2b6b49]">
                Next open kickoff
              </p>
              <p className="font-wc-mono text-xs font-medium text-[#221f1b] mt-0.5 truncate">
                {nextOpen.dayLabel} · {formatMinuteOfDay(nextOpen.startMinute)} ·{' '}
                {formatINR(nextOpen.price)}/hr
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#2b6b49]">
              <span>Select</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
