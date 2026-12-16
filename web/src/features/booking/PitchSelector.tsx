import { formatINR, type Pitch } from '@shared';

interface PitchSelectorProps {
  pitches: Pitch[];
  activePitchId: string;
  onSelect: (pitchId: string) => void;
}

export function PitchSelector({ pitches, activePitchId, onSelect }: PitchSelectorProps) {
  if (pitches.length <= 1) return null;

  return (
    <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {pitches.map((pitch) => {
        const active = pitch.id === activePitchId;
        return (
          <button
            key={pitch.id}
            type="button"
            onClick={() => onSelect(pitch.id)}
            className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
              active
                ? 'border-emerald-400 bg-emerald-500/15 shadow-lg shadow-emerald-500/10'
                : 'border-white/10 bg-white/[0.03] hover:border-white/25'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-display font-bold text-white">{pitch.name}</p>
              <span className="rounded-full bg-black/40 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                {pitch.size_label}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-zinc-400">
              Day {formatINR(pitch.day_price)}/hr · Night {formatINR(pitch.night_price)}/hr
            </p>
          </button>
        );
      })}
    </div>
  );
}
