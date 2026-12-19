import { formatINR, type Pitch } from '@shared';

interface PitchSelectorProps {
  pitches: Pitch[];
  activePitchId: string;
  onSelect: (pitchId: string) => void;
}

export function PitchSelector({ pitches, activePitchId, onSelect }: PitchSelectorProps) {
  if (pitches.length <= 1) return null;

  return (
    <div className="mb-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {pitches.map((pitch) => {
        const active = pitch.id === activePitchId;
        return (
          <button
            key={pitch.id}
            type="button"
            onClick={() => onSelect(pitch.id)}
            className={`text-left hud-card-sm hud-frame p-3.5 transition-colors duration-150 cursor-pointer ${
              active
                ? 'hud-border-forest bg-[#2b6b49]/[0.09]'
                : 'hud-border-ink-soft bg-[#f8f4ea]/90'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-wc-serif text-lg font-semibold text-[#221f1b] leading-none">
                {pitch.name}
              </p>
              <span className="font-wc-mono text-[11px] text-[#7a7062]">{pitch.size_label}</span>
            </div>
            <p className="mt-2 font-wc-mono text-[11px] text-[#5c5347]">
              Day {formatINR(pitch.day_price)}/hr · Night {formatINR(pitch.night_price)}/hr
            </p>
          </button>
        );
      })}
    </div>
  );
}
