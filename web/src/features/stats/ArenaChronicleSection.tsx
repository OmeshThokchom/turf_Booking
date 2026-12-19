import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useArenaStats, useCountUp } from './useArenaStats';
import { WatercolorMatchGraph } from './WatercolorMatchGraph';

interface ArenaChronicleSectionProps {
  arenaShortName: string;
  compact?: boolean;
  onStartBooking: () => void;
}

export function ArenaChronicleSection({
  arenaShortName,
  compact = false,
  onStartBooking,
}: ArenaChronicleSectionProps) {
  const { stats } = useArenaStats();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const animHours = useCountUp(stats.totalHours, revealed, 1200);
  const animBookings = useCountUp(stats.totalBookings, revealed, 1100);
  const animTeams = useCountUp(stats.uniqueTeams, revealed, 1150);

  const hoursText =
    stats.totalHours % 1 === 0
      ? Math.round(animHours).toLocaleString('en-IN')
      : animHours.toFixed(1);
  const floodlightShare =
    stats.totalBookings > 0
      ? Math.round((stats.floodlightMatches / stats.totalBookings) * 100)
      : 0;

  if (compact) {
    return (
      <section
        ref={sectionRef}
        className="border-t border-[#221f1b]/12 px-4 py-8 space-y-4"
      >
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="font-wc-hand text-lg text-[#2b6b49] leading-none">
              Live Pitch Chronicle
            </p>
            <h2 className="font-wc-serif text-2xl font-semibold text-[#221f1b] leading-tight mt-0.5">
              Matchday Pulse at {arenaShortName}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 hud-cut-sm hud-outline hud-border-forest bg-[#2b6b49]/[0.08] px-3 py-1 font-wc-mono text-[10px] text-[#2b6b49] shrink-0">
            <span className="h-1.5 w-1.5 rotate-45 bg-[#2b6b49] animate-pulse" />
            Live
          </span>
        </div>

        {/* 3-Column Animated Editorial KPI Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea]/90 p-3">
            <p className="font-wc-mono text-[9.5px] text-[#7a7062]">Hours played</p>
            <p className="font-wc-serif text-2xl font-semibold text-[#221f1b] leading-none mt-1">
              {hoursText}
              <span className="font-wc-mono text-[10px] font-normal text-[#2b6b49]"> hrs</span>
            </p>
          </div>
          <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea]/90 p-3">
            <p className="font-wc-mono text-[9.5px] text-[#7a7062]">Matches booked</p>
            <p className="font-wc-serif text-2xl font-semibold text-[#221f1b] leading-none mt-1">
              {Math.round(animBookings).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="hud-card-sm hud-frame hud-border-forest bg-[#f8f4ea]/90 p-3">
            <p className="font-wc-mono text-[9.5px] text-[#7a7062]">Squads hosted</p>
            <p className="font-wc-serif text-2xl font-semibold text-[#2b6b49] leading-none mt-1">
              {Math.round(animTeams).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <WatercolorMatchGraph
          compact
          daily={stats.daily}
          sessions={stats.sessions}
          revealed={revealed}
        />
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="border-b border-[#221f1b]/12 bg-[#f1ead9]/65"
    >
      <div className="mx-auto max-w-7xl px-8 py-20">
        <div className="grid grid-cols-12 gap-12 items-center">
          {/* Left 5 Cols: Editorial Story & Live Animated Counters */}
          <div className="col-span-5 space-y-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2">
                <p className="font-wc-hand text-xl text-[#2b6b49]">Live Arena Chronicle</p>
                <span className="inline-flex items-center gap-1.5 hud-cut-sm hud-outline hud-border-forest bg-[#2b6b49]/[0.08] px-3 py-1 font-wc-mono text-[10px] text-[#2b6b49]">
                  <span className="h-1.5 w-1.5 rotate-45 bg-[#2b6b49] animate-pulse" />
                  Synced live
                </span>
              </div>

              <h2 className="font-wc-serif text-4xl font-semibold tracking-[-0.02em] text-[#221f1b] leading-[1.08]">
                Every kickoff recorded on the valley ledger
              </h2>

              <p className="text-sm text-[#5c5347] leading-relaxed">
                From early-morning academy drills to floodlit 7v7 knockouts — track real pitch
                hours played and local teams taking the turf at {arenaShortName}.
              </p>
            </div>

            {/* 3 Sculpted Editorial Metric Blocks */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea] p-4">
                <p className="font-wc-mono text-[10.5px] text-[#7a7062]">Total hours</p>
                <p className="font-wc-serif text-3xl font-semibold text-[#221f1b] mt-1 leading-none">
                  {hoursText}
                </p>
                <p className="font-wc-hand text-sm text-[#2b6b49] mt-1">hrs on turf</p>
              </div>

              <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea] p-4">
                <p className="font-wc-mono text-[10.5px] text-[#7a7062]">Total bookings</p>
                <p className="font-wc-serif text-3xl font-semibold text-[#221f1b] mt-1 leading-none">
                  {Math.round(animBookings).toLocaleString('en-IN')}
                </p>
                <p className="font-wc-hand text-sm text-[#5c5347] mt-1">matches locked</p>
              </div>

              <div className="hud-card-sm hud-frame hud-border-forest bg-[#2b6b49]/[0.07] p-4">
                <p className="font-wc-mono text-[10.5px] text-[#2b6b49]">Teams booked</p>
                <p className="font-wc-serif text-3xl font-semibold text-[#221f1b] mt-1 leading-none">
                  {Math.round(animTeams).toLocaleString('en-IN')}
                </p>
                <p className="font-wc-hand text-sm text-[#2b6b49] mt-1">
                  {floodlightShare > 0 ? `${floodlightShare}% night play` : 'local squads'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartBooking}
              className="inline-flex h-11 items-center gap-2 hud-cut hud-sheen bg-[#221f1b] hover:bg-[#35302a] px-6 text-sm font-medium text-[#f4efe2] transition-colors cursor-pointer active:scale-[0.98]"
            >
              <span>Add your squad to the ledger</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
            </button>
          </div>

          {/* Right 7 Cols: Interactive Hand-Painted Watercolor Graph Plate */}
          <div className="col-span-7">
            <WatercolorMatchGraph
              daily={stats.daily}
              sessions={stats.sessions}
              revealed={revealed}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
