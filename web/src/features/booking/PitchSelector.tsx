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
            className={`text-left rounded-xl border p-4 transition-colors duration-150 cursor-pointer ${
              active
                ? 'border-[#2bb673]/60 bg-[#202226] btn-highlight'
                : 'border-white/[0.08] bg-[#17181b] hover:bg-[#1c1e22]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-[#ededee]">{pitch.name}</p>
              <span className="text-xs text-[#7c7f87]">{pitch.size_label}</span>
            </div>
            <p className="mt-2 font-mono-num text-xs text-[#a1a3a8]">
              Day {formatINR(pitch.day_price)}/hr · Night {formatINR(pitch.night_price)}/hr
            </p>
          </button>
        );
      })}
    </div>
  );
}
