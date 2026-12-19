import { useMemo, useState } from 'react';
import type { DailyArenaPoint, SessionBreakdown } from './useArenaStats';

interface WatercolorMatchGraphProps {
  daily: DailyArenaPoint[];
  sessions: SessionBreakdown;
  revealed: boolean;
  compact?: boolean;
}

type GraphViewMode = 'pulse' | 'lighting';

interface PointXY {
  x: number;
  y: number;
}

/** Builds a smooth Catmull-Rom cubic Bezier SVG path through data points. */
function buildSmoothSpline(pts: PointXY[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function WatercolorMatchGraph({
  daily,
  sessions,
  revealed,
  compact = false,
}: WatercolorMatchGraphProps) {
  const [mode, setMode] = useState<GraphViewMode>('pulse');
  const [activeIdx, setActiveIdx] = useState<number>(() => Math.max(0, daily.length - 1));

  // Chart coordinate system
  const W = 540;
  const H = compact ? 205 : 230;
  const PAD_L = 34;
  const PAD_R = 20;
  const PAD_T = 28;
  const PAD_B = 34;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const baseY = PAD_T + plotH;

  const { hourPts, teamPts, maxHours, hasLiveDaily } = useMemo(() => {
    const livePeak = Math.max(...daily.map((d) => d.hours), 0);
    const hasLive = livePeak > 0;
    const maxH = Math.max(livePeak * 1.22, 4);
    const maxB = Math.max(...daily.map((d) => d.bookings), 2) * 1.3;
    const stepX = daily.length > 1 ? plotW / (daily.length - 1) : plotW;

    const hPts: PointXY[] = daily.map((d, i) => ({
      x: PAD_L + i * stepX,
      y: baseY - (d.hours / maxH) * plotH,
    }));

    const tPts: PointXY[] = daily.map((d, i) => ({
      x: PAD_L + i * stepX,
      y: baseY - (d.bookings / maxB) * (plotH * 0.78),
    }));

    return { hourPts: hPts, teamPts: tPts, maxHours: maxH, hasLiveDaily: hasLive };
  }, [daily, plotW, plotH, baseY]);

  const hourLinePath = useMemo(() => buildSmoothSpline(hourPts), [hourPts]);
  const teamLinePath = useMemo(() => buildSmoothSpline(teamPts), [teamPts]);
  const areaPath = useMemo(() => {
    if (hourPts.length === 0) return '';
    const first = hourPts[0];
    const last = hourPts[hourPts.length - 1];
    return `${hourLinePath} L ${last.x.toFixed(1)} ${baseY.toFixed(1)} L ${first.x.toFixed(1)} ${baseY.toFixed(1)} Z`;
  }, [hourLinePath, hourPts, baseY]);

  const clampedIdx = Math.min(activeIdx, Math.max(0, daily.length - 1));
  const selectedDay = daily[clampedIdx] ?? daily[0];
  const selectedPt = hourPts[clampedIdx];

  const lightingBars = useMemo(() => {
    const total =
      sessions.sunrise + sessions.daylight + sessions.golden + sessions.night;
    const maxVal = Math.max(sessions.sunrise, sessions.daylight, sessions.golden, sessions.night, 1);
    return [
      {
        key: 'night',
        label: '4-Tower Floodlights',
        sub: '6 PM onwards',
        hours: sessions.night,
        pct: total > 0 ? Math.round((sessions.night / total) * 100) : 0,
        widthPct: Math.max(8, Math.round((sessions.night / maxVal) * 100)),
        color: '#2b6b49',
        wash: 'rgba(43, 107, 73, 0.20)',
      },
      {
        key: 'golden',
        label: 'Golden Hour',
        sub: '3 PM – 6 PM',
        hours: sessions.golden,
        pct: total > 0 ? Math.round((sessions.golden / total) * 100) : 0,
        widthPct: Math.max(8, Math.round((sessions.golden / maxVal) * 100)),
        color: '#c8442a',
        wash: 'rgba(200, 68, 42, 0.18)',
      },
      {
        key: 'sunrise',
        label: 'Morning Sunrise',
        sub: '6 AM – 12 PM',
        hours: sessions.sunrise,
        pct: total > 0 ? Math.round((sessions.sunrise / total) * 100) : 0,
        widthPct: Math.max(8, Math.round((sessions.sunrise / maxVal) * 100)),
        color: '#c9842c',
        wash: 'rgba(201, 132, 44, 0.20)',
      },
      {
        key: 'daylight',
        label: 'Midday Turf',
        sub: '12 PM – 3 PM',
        hours: sessions.daylight,
        pct: total > 0 ? Math.round((sessions.daylight / total) * 100) : 0,
        widthPct: Math.max(8, Math.round((sessions.daylight / maxVal) * 100)),
        color: '#4e6f84',
        wash: 'rgba(78, 111, 132, 0.18)',
      },
    ];
  }, [sessions]);

  const yTicks = [0, Math.round(maxHours * 0.5), Math.round(maxHours)];

  return (
    <div className="hud-card hud-frame hud-border-ink-soft bg-[#f8f4ea]/92 p-4 sm:p-6 space-y-4">
      {/* Top Plate Header + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#221f1b]/10">
        <div>
          <p className="font-wc-hand text-base sm:text-lg text-[#2b6b49] leading-none">
            {mode === 'pulse' ? '7-Day Pitch Activity' : 'Hours by Lighting Mood'}
          </p>
          <p className="font-wc-mono text-[10.5px] text-[#7a7062] mt-1">
            {mode === 'pulse'
              ? hasLiveDaily
                ? `${selectedDay.label}: ${selectedDay.hours} hrs · ${selectedDay.bookings} ${selectedDay.bookings === 1 ? 'squad' : 'squads'}`
                : 'Live matchday hours & squad bookings'
              : 'Synced live from verified arena bookings'}
          </p>
        </div>

        <div className="inline-flex hud-cut-sm hud-outline hud-border-ink-soft bg-[#f4efe2] p-0.5 gap-0.5">
          <button
            type="button"
            onClick={() => setMode('pulse')}
            className={`h-7 hud-cut-sm px-3 font-wc-mono text-[10.5px] font-medium transition-colors cursor-pointer ${
              mode === 'pulse'
                ? 'bg-[#221f1b] text-[#f4efe2]'
                : 'text-[#5c5347] hover:text-[#221f1b]'
            }`}
          >
            Activity Curve
          </button>
          <button
            type="button"
            onClick={() => setMode('lighting')}
            className={`h-7 hud-cut-sm px-3 font-wc-mono text-[10.5px] font-medium transition-colors cursor-pointer ${
              mode === 'lighting'
                ? 'bg-[#221f1b] text-[#f4efe2]'
                : 'text-[#5c5347] hover:text-[#221f1b]'
            }`}
          >
            Lighting Split
          </button>
        </div>
      </div>

      {/* MODE 1: Hand-Painted Watercolor Area + Botanical Ink Spline Graph */}
      {mode === 'pulse' ? (
        <div className="space-y-2.5">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto overflow-visible select-none"
            role="img"
            aria-label="7-day painted matchday activity graph"
          >
            <defs>
              {/* Soft wet-edge watercolor pigment filter */}
              <filter id="wc-pigment-edge" x="-4%" y="-8%" width="108%" height="118%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.032"
                  numOctaves="3"
                  seed="7"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="3.2"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>

              <linearGradient id="wc-turf-wash" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2b6b49" stopOpacity="0.34" />
                <stop offset="55%" stopColor="#8ab07c" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#c9842c" stopOpacity="0.02" />
              </linearGradient>

              <linearGradient id="wc-ink-stroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1f5237" />
                <stop offset="55%" stopColor="#2b6b49" />
                <stop offset="100%" stopColor="#c8442a" />
              </linearGradient>
            </defs>

            {/* Ruled Cotton-Paper Horizontal Ledger Lines */}
            {yTicks.map((tick, idx) => {
              const y = baseY - (tick / maxHours) * plotH;
              return (
                <g key={idx}>
                  <line
                    x1={PAD_L}
                    x2={W - PAD_R}
                    y1={y}
                    y2={y}
                    stroke="rgba(34,31,27,0.10)"
                    strokeDasharray={idx === 0 ? undefined : '3 5'}
                    strokeWidth={idx === 0 ? 1.1 : 1}
                  />
                  <text
                    x={PAD_L - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fill="#7a7062"
                    fontSize="9.5"
                    className="font-wc-mono"
                  >
                    {tick}h
                  </text>
                </g>
              );
            })}

            {/* Watercolor Pigment Wash Under Curve */}
            {areaPath && (
              <path
                d={areaPath}
                fill="url(#wc-turf-wash)"
                filter="url(#wc-pigment-edge)"
                className={revealed ? 'wc-paint-bloom' : 'opacity-0'}
              />
            )}

            {/* Secondary Vermilion Sketch Curve: Teams Booked */}
            {teamLinePath && (
              <path
                d={teamLinePath}
                fill="none"
                stroke="#c8442a"
                strokeWidth="1.6"
                strokeDasharray="4 4"
                strokeLinecap="round"
                opacity={revealed ? 0.72 : 0}
                style={{ transition: 'opacity 900ms ease 400ms' }}
              />
            )}

            {/* Primary Hand-Drawn Ink Curve: Hours Played (self-drawing path animation) */}
            {hourLinePath && (
              <path
                d={hourLinePath}
                fill="none"
                stroke="url(#wc-ink-stroke)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={revealed ? 0 : 1}
                style={{
                  transition: 'stroke-dashoffset 1400ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            )}

            {/* Active Day Vertical Guide */}
            {selectedPt && (
              <line
                x1={selectedPt.x}
                x2={selectedPt.x}
                y1={PAD_T - 4}
                y2={baseY}
                stroke="rgba(43, 107, 73, 0.32)"
                strokeDasharray="2 3"
                strokeWidth="1.2"
              />
            )}

            {/* Interactive Ink Nodes & Day Labels */}
            {daily.map((d, i) => {
              const pt = hourPts[i];
              if (!pt) return null;
              const isSelected = i === clampedIdx;

              return (
                <g
                  key={d.date}
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIdx(i)}
                  onClick={() => setActiveIdx(i)}
                >
                  {/* Generous invisible hit area for touch/mouse */}
                  <rect
                    x={pt.x - 24}
                    y={PAD_T - 8}
                    width={48}
                    height={plotH + 34}
                    fill="transparent"
                  />

                  {/* Soft pigment halo on selected point */}
                  {isSelected && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={10}
                      fill="rgba(43, 107, 73, 0.18)"
                      className="transition-all duration-200"
                    />
                  )}

                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 5 : 3.5}
                    fill={isSelected ? '#2b6b49' : '#f8f4ea'}
                    stroke={isSelected ? '#221f1b' : '#2b6b49'}
                    strokeWidth={isSelected ? 2 : 1.8}
                    style={{
                      opacity: revealed ? 1 : 0,
                      transition: `opacity 450ms ease ${250 + i * 70}ms, r 180ms ease`,
                    }}
                  />

                  {/* Value callout above selected point */}
                  {isSelected && (
                    <g transform={`translate(${Math.min(Math.max(pt.x, 62), W - 62)}, ${Math.max(pt.y - 16, 14)})`}>
                      <rect
                        x={-48}
                        y={-12}
                        width={96}
                        height={20}
                        rx={10}
                        fill="#221f1b"
                      />
                      <text
                        x={0}
                        y={1.5}
                        textAnchor="middle"
                        fill="#f4efe2"
                        fontSize="9.5"
                        className="font-wc-mono"
                      >
                        {d.hours}h · {d.bookings} {d.bookings === 1 ? 'team' : 'teams'}
                      </text>
                    </g>
                  )}

                  {/* X-Axis Day Label */}
                  <text
                    x={pt.x}
                    y={H - 8}
                    textAnchor="middle"
                    fill={isSelected ? '#221f1b' : '#7a7062'}
                    fontWeight={isSelected ? 600 : 400}
                    fontSize="10"
                    className="font-wc-mono"
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Compact Ink Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#221f1b]/10 font-wc-mono text-[10px] text-[#6d6356]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 rounded-full bg-[#2b6b49]" />
                Hours played
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t border-dashed border-[#c8442a]" />
                Squads booked
              </span>
            </div>
            <span>Tap or hover any day</span>
          </div>
        </div>
      ) : (
        /* MODE 2: Animated Painted Watercolor Brushstroke Bars by Lighting Mood */
        <div className="space-y-3.5 py-2">
          {lightingBars.map((bar, idx) => (
            <div key={bar.key} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="font-medium text-[#221f1b] truncate">{bar.label}</span>
                  <span className="font-wc-mono text-[10px] text-[#7a7062] shrink-0">
                    {bar.sub}
                  </span>
                </div>
                <span className="font-wc-mono text-xs font-medium text-[#221f1b] shrink-0">
                  {bar.hours} hrs{' '}
                  <span className="text-[#7a7062]">({bar.pct}%)</span>
                </span>
              </div>

              <div className="relative h-3.5 w-full overflow-hidden rounded-full border border-[#221f1b]/10 bg-[#f4efe2]">
                <div
                  className="h-full rounded-full transition-[width] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    width: revealed ? `${bar.widthPct}%` : '0%',
                    transitionDelay: `${idx * 100}ms`,
                    background: `linear-gradient(90deg, ${bar.wash} 0%, ${bar.color} 100%)`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
