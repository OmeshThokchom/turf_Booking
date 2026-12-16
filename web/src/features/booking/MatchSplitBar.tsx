import { useState } from 'react';
import { formatINR } from '@shared';

type MatchFormatKey = '5v5' | '6v6' | '7v7';

interface FormatSpec {
  key: MatchFormatKey;
  label: string;
  players: number;
  formation: string;
  // Normalized coordinates (x: 0..100, y: 0..100) for one side of the pitch
  dots: Array<[number, number]>;
}

const FORMATS: FormatSpec[] = [
  {
    key: '5v5',
    label: '5v5',
    players: 10,
    formation: '1-2-1-1',
    dots: [
      [10, 50],
      [28, 30],
      [28, 70],
      [42, 50],
      [54, 50],
    ],
  },
  {
    key: '6v6',
    label: '6v6',
    players: 12,
    formation: '1-2-2-1',
    dots: [
      [10, 50],
      [26, 30],
      [26, 70],
      [40, 28],
      [40, 72],
      [54, 50],
    ],
  },
  {
    key: '7v7',
    label: '7v7',
    players: 14,
    formation: '1-3-2-1',
    dots: [
      [10, 50],
      [25, 22],
      [25, 50],
      [25, 78],
      [41, 34],
      [41, 66],
      [54, 50],
    ],
  },
];

interface MatchSplitBarProps {
  totalAmount: number;
  fallbackHourlyRate: number;
}

export function MatchSplitBar({ totalAmount, fallbackHourlyRate }: MatchSplitBarProps) {
  const [formatKey, setFormatKey] = useState<MatchFormatKey>('7v7');
  const active = FORMATS.find((f) => f.key === formatKey) ?? FORMATS[2];

  const effectiveTotal = totalAmount > 0 ? totalAmount : fallbackHourlyRate;
  const perPlayer = Math.ceil(effectiveTotal / active.players);

  return (
    <div className="mb-6 rounded-xl border border-white/[0.08] bg-[#17181b] p-4 sm:p-5">
      <div className="grid gap-4 md:grid-cols-12 md:items-center">
        <div className="md:col-span-7 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-[#7c7f87]">Squad split calculator</p>
              <p className="text-sm font-medium text-[#ededee] mt-0.5">
                Pick your match format to see cost per player
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#111214] p-1 gap-1">
              {FORMATS.map((fmt) => {
                const isSelected = fmt.key === formatKey;
                return (
                  <button
                    key={fmt.key}
                    type="button"
                    onClick={() => setFormatKey(fmt.key)}
                    className={`h-7 px-3 rounded-md font-mono-num text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-[#ededee] text-[#111214]'
                        : 'text-[#a1a3a8] hover:text-[#ededee]'
                    }`}
                  >
                    {fmt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 pt-1">
            <div>
              <p className="text-xs text-[#7c7f87]">Per player ({active.players} players)</p>
              <p className="font-mono-num text-2xl font-medium text-[#2bb673] mt-0.5">
                {formatINR(perPlayer)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#7c7f87]">
                {totalAmount > 0 ? 'Selected slot total' : 'Sample 1 hr rate'}
              </p>
              <p className="font-mono-num text-base font-medium text-[#ededee] mt-0.5">
                {formatINR(effectiveTotal)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#7c7f87]">Setup</p>
              <p className="font-mono-num text-sm text-[#a1a3a8] mt-0.5">
                {active.label} · {active.formation}
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Minimal Chalk Tactical Pitch SVG */}
        <div className="md:col-span-5 min-w-0">
          <div className="rounded-lg border border-white/[0.08] bg-[#111214] p-3">
            <svg
              viewBox="0 0 220 96"
              className="w-full h-auto block"
              role="img"
              aria-label={`${active.label} football formation tactical layout`}
            >
              {/* Pitch boundary & touchlines */}
              <rect
                x="6"
                y="6"
                width="208"
                height="84"
                rx="2"
                fill="#152019"
                stroke="rgba(237,237,238,0.22)"
                strokeWidth="1"
              />
              <line
                x1="110"
                y1="6"
                x2="110"
                y2="90"
                stroke="rgba(237,237,238,0.18)"
                strokeWidth="1"
              />
              <circle
                cx="110"
                cy="48"
                r="14"
                fill="none"
                stroke="rgba(237,237,238,0.18)"
                strokeWidth="1"
              />
              <circle cx="110" cy="48" r="1.5" fill="rgba(237,237,238,0.4)" />
              {/* Left & right penalty areas */}
              <rect
                x="6"
                y="26"
                width="26"
                height="44"
                fill="none"
                stroke="rgba(237,237,238,0.18)"
                strokeWidth="1"
              />
              <rect
                x="188"
                y="26"
                width="26"
                height="44"
                fill="none"
                stroke="rgba(237,237,238,0.18)"
                strokeWidth="1"
              />

              {/* Home team (left half, turf green) */}
              {active.dots.map(([x, y], i) => (
                <circle
                  key={`home-${i}`}
                  cx={6 + (x / 100) * 180}
                  cy={6 + (y / 100) * 84}
                  r="3.6"
                  fill="#2bb673"
                />
              ))}

              {/* Away team (mirrored right half, chalk off-white) */}
              {active.dots.map(([x, y], i) => (
                <circle
                  key={`away-${i}`}
                  cx={214 - (x / 100) * 180}
                  cy={6 + (y / 100) * 84}
                  r="3.6"
                  fill="#ededee"
                />
              ))}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
