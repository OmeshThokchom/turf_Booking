import { lazy, Suspense, useState } from 'react';
import { formatINR } from '@shared';
import type { MatchFormatKey, PitchLightingMode } from './Pitch3DFormation';

const Pitch3DFormation = lazy(() =>
  import('./Pitch3DFormation').then((m) => ({ default: m.Pitch3DFormation }))
);

interface FormatSpec {
  key: MatchFormatKey;
  label: string;
  players: number;
  formation: string;
  vibe: string;
}

const FORMATS: FormatSpec[] = [
  {
    key: '5v5',
    label: '5v5',
    players: 10,
    formation: '1-2-1-1',
    vibe: 'Fast cage tempo',
  },
  {
    key: '6v6',
    label: '6v6',
    players: 12,
    formation: '1-2-2-1',
    vibe: 'Balanced width',
  },
  {
    key: '7v7',
    label: '7v7',
    players: 14,
    formation: '1-3-2-1',
    vibe: 'Full-turf squad',
  },
];

interface MatchSplitBarProps {
  totalAmount: number;
  fallbackHourlyRate: number;
  lightingMode?: PitchLightingMode;
}

export function MatchSplitBar({
  totalAmount,
  fallbackHourlyRate,
  lightingMode = 'night',
}: MatchSplitBarProps) {
  const [formatKey, setFormatKey] = useState<MatchFormatKey>('7v7');
  const active = FORMATS.find((f) => f.key === formatKey) ?? FORMATS[2];

  const effectiveTotal = totalAmount > 0 ? totalAmount : fallbackHourlyRate;
  const perPlayer = Math.ceil(effectiveTotal / active.players);

  return (
    <div className="mb-6 rounded-2xl border border-white/[0.08] bg-[#17181b] p-4 sm:p-5">
      <div className="grid gap-5 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-[#7c7f87]">Squad split · 3D tactical view</p>
              <p className="text-sm font-medium text-[#ededee] mt-0.5">
                Switch squad size to preview formation & split
              </p>
            </div>
          </div>

          {/* Segmented 5v5 / 6v6 / 7v7 Switcher */}
          <div className="grid grid-cols-3 rounded-xl border border-white/[0.08] bg-[#111214] p-1 gap-1">
            {FORMATS.map((fmt) => {
              const isSelected = fmt.key === formatKey;
              return (
                <button
                  key={fmt.key}
                  type="button"
                  onClick={() => setFormatKey(fmt.key)}
                  className={`h-9 rounded-lg font-mono-num text-xs font-medium transition-all duration-200 cursor-pointer active:scale-[0.97] ${
                    isSelected
                      ? 'bg-[#2bb673] text-[#111214] shadow-sm'
                      : 'text-[#a1a3a8] hover:text-[#ededee] hover:bg-white/[0.04]'
                  }`}
                >
                  {fmt.label}
                </button>
              );
            })}
          </div>

          <div
            key={active.key}
            className="grid grid-cols-3 gap-3 rounded-xl border border-white/[0.06] bg-[#141518] p-3.5 enter-rise"
          >
            <div>
              <p className="text-[11px] text-[#7c7f87]">Per player</p>
              <p className="font-mono-num text-xl sm:text-2xl font-medium text-[#2bb673] mt-0.5">
                {formatINR(perPlayer)}
              </p>
              <p className="text-[10px] text-[#7c7f87] mt-0.5">{active.players} players</p>
            </div>

            <div className="border-l border-white/[0.06] pl-3">
              <p className="text-[11px] text-[#7c7f87]">
                {totalAmount > 0 ? 'Match total' : '1 hr sample'}
              </p>
              <p className="font-mono-num text-sm sm:text-base font-medium text-[#ededee] mt-1">
                {formatINR(effectiveTotal)}
              </p>
            </div>

            <div className="border-l border-white/[0.06] pl-3">
              <p className="text-[11px] text-[#7c7f87]">Formation</p>
              <p className="font-mono-num text-sm font-medium text-[#ededee] mt-1">
                {active.formation}
              </p>
              <p className="text-[10px] text-[#7c7f87] mt-0.5 truncate">{active.vibe}</p>
            </div>
          </div>
        </div>

        {/* Real 3D Interactive Three.js Floodlit Pitch & Articulated Players */}
        <div className="lg:col-span-7 min-w-0">
          <Suspense
            fallback={
              <div className="flex h-[220px] sm:h-[250px] items-center justify-center rounded-xl border border-white/[0.08] bg-[#111214] text-xs text-[#7c7f87]">
                Loading 3D floodlit pitch...
              </div>
            }
          >
            <Pitch3DFormation formatKey={formatKey} lightingMode={lightingMode} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
