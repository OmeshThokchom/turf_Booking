import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, MapPin } from 'lucide-react';
import {
  addDaysToDateStr,
  formatHour,
  formatINR,
  getHourlyPrice,
  getIstNow,
  type Pitch,
  type VenueSettings,
} from '@shared';
import { fetchSlotReservations } from '../../services/bookingService';

interface HeroSectionProps {
  venue: VenueSettings;
  pitches: Pitch[];
  onQuickSelectSlot: (dateStr: string, hour: number) => void;
}

const HERO_SCENES = [
  { key: 'twilight', label: 'Floodlights', src: '/images/ilsa-hero-pitch.jpg' },
  { key: 'kickoff', label: 'Match ball', src: '/images/ilsa-night-match.jpg' },
  { key: 'morning', label: 'Morning pitch', src: '/images/ilsa-training-session.jpg' },
] as const;

export function HeroSection({ venue, pitches, onQuickSelectSlot }: HeroSectionProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [nextOpen, setNextOpen] = useState<{
    dateStr: string;
    dayLabel: string;
    hour: number;
    price: number;
  } | null>(null);

  const primaryPitch = pitches[0];

  useEffect(() => {
    if (!primaryPitch) return;
    let active = true;

    const findNextSlot = async () => {
      const ist = getIstNow();
      for (const offset of [0, 1]) {
        const dateStr = addDaysToDateStr(ist.dateStr, offset);
        try {
          const taken = await fetchSlotReservations(primaryPitch.id, dateStr);
          const takenHours = new Set(taken.map((r) => r.slot_hour));
          const minHour = offset === 0 ? Math.max(venue.open_hour, ist.hour + 1) : venue.open_hour;

          for (let h = minHour; h < venue.close_hour; h++) {
            if (!takenHours.has(h)) {
              if (active) {
                setNextOpen({
                  dateStr,
                  dayLabel: offset === 0 ? 'Today' : 'Tomorrow',
                  hour: h,
                  price: getHourlyPrice(primaryPitch, dateStr, h, venue.floodlight_start_hour),
                });
              }
              return;
            }
          }
        } catch {
          // Ignore transient fetch errors in hero badge
        }
      }
    };

    findNextSlot();
    return () => {
      active = false;
    };
  }, [primaryPitch, venue.open_hour, venue.close_hour, venue.floodlight_start_hour]);

  const currentScene = HERO_SCENES[sceneIdx];

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#111214] min-h-[520px] sm:min-h-[600px] flex items-center"
    >
      {/* Full-bleed interactive arena scene faded smoothly into #111214 */}
      <div className="pointer-events-none absolute inset-0">
        <img
          key={currentScene.src}
          src={currentScene.src}
          alt={`${venue.name} — ${currentScene.label}`}
          fetchPriority="high"
          className="h-full w-full object-cover object-right enter-rise"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #111214 0%, rgba(17,18,20,0.90) 38%, rgba(17,18,20,0.34) 68%, rgba(17,18,20,0.12) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(17,18,20,0.30) 0%, transparent 25%, rgba(17,18,20,0.72) 84%, #111214 100%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-xl enter-rise">
          <div className="inline-flex items-center gap-2 text-xs text-[#a1a3a8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2bb673]" />
            <span className="font-mono-num">
              Mayang Imphal · {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
            </span>
          </div>

          <h1 className="mt-4 text-3xl sm:text-[54px] font-medium tracking-[-0.03em] text-[#ededee] leading-[1.06]">
            Book floodlit football turf at {venue.name}
          </h1>

          <p className="mt-4 text-sm sm:text-lg text-[#a1a3a8] leading-relaxed max-w-lg">
            Check live hourly slots, split pitch fees across your squad, and lock kickoff with direct UPI or cash at the turf.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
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

          {/* Live Next Open Slot Quick-Book Card */}
          {nextOpen && (
            <div className="mt-7 inline-flex flex-wrap items-center gap-3 rounded-xl border border-white/[0.1] bg-[#17181b]/90 backdrop-blur-md px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2bb673]" />
                <span className="text-xs text-[#a1a3a8]">Next open kickoff</span>
              </div>
              <span className="font-mono-num text-xs font-medium text-[#ededee]">
                {nextOpen.dayLabel} · {formatHour(nextOpen.hour)} · {formatINR(nextOpen.price)}
              </span>
              <button
                type="button"
                onClick={() => onQuickSelectSlot(nextOpen.dateStr, nextOpen.hour)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2bb673] hover:text-[#34c780] transition-colors duration-150 cursor-pointer"
              >
                <span>Select slot</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          )}

          {/* Scene Switcher */}
          <div className="mt-6 flex items-center gap-2">
            {HERO_SCENES.map((scene, idx) => (
              <button
                key={scene.key}
                type="button"
                onClick={() => setSceneIdx(idx)}
                className={`h-7 rounded-md border px-2.5 text-xs transition-colors duration-150 cursor-pointer ${
                  idx === sceneIdx
                    ? 'border-white/[0.24] bg-[#202226]/90 text-[#ededee]'
                    : 'border-white/[0.08] bg-[#111214]/70 text-[#7c7f87] hover:text-[#a1a3a8]'
                }`}
              >
                {scene.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
