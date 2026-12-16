import { Check } from 'lucide-react';

export type BookingStep = 1 | 2 | 3 | 4;

interface BookingStepperProps {
  currentStep: BookingStep;
  maxCompletedStep: number;
  onJumpToStep: (step: BookingStep) => void;
}

const STEPS: Array<{ step: BookingStep; label: string; shortLabel: string }> = [
  { step: 1, label: 'Date & duration', shortLabel: 'Date' },
  { step: 2, label: 'Pitch & slot', shortLabel: 'Slot' },
  { step: 3, label: 'Team details', shortLabel: 'Team' },
  { step: 4, label: 'Confirm', shortLabel: 'Confirm' },
];

export function BookingStepper({
  currentStep,
  maxCompletedStep,
  onJumpToStep,
}: BookingStepperProps) {
  return (
    <div className="w-full">
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map(({ step, label, shortLabel }) => {
          const isCurrent = step === currentStep;
          const isCompleted = step < currentStep || (currentStep === 4 && step === 4);
          const canClick = currentStep !== 4 && step <= maxCompletedStep + 1 && step < currentStep;

          return (
            <li key={step} className="min-w-0">
              <button
                type="button"
                disabled={!canClick}
                onClick={() => canClick && onJumpToStep(step)}
                className={`group flex w-full flex-col gap-2 text-left transition-opacity ${
                  canClick ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {/* Progress bar segment */}
                <div
                  className={`h-1 w-full rounded-full transition-colors duration-200 ${
                    isCurrent
                      ? 'bg-[#2bb673]'
                      : isCompleted
                        ? 'bg-[#2bb673]/60'
                        : 'bg-white/[0.1]'
                  }`}
                />

                {/* Number / Check + Label */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono-num text-[11px] font-medium transition-colors duration-200 ${
                      isCurrent
                        ? 'bg-[#2bb673] text-[#111214]'
                        : isCompleted
                          ? 'bg-[#2bb673]/20 text-[#2bb673]'
                          : 'bg-white/[0.06] text-[#7c7f87]'
                    }`}
                  >
                    {isCompleted && !isCurrent ? (
                      <Check className="w-3 h-3" strokeWidth={2.2} />
                    ) : (
                      step
                    )}
                  </span>

                  <span
                    className={`truncate text-xs font-medium transition-colors duration-150 ${
                      isCurrent
                        ? 'text-[#ededee]'
                        : isCompleted
                          ? 'text-[#a1a3a8] group-hover:text-[#ededee]'
                          : 'text-[#6a6d75]'
                    }`}
                  >
                    <span className="hidden sm:inline">{label}</span>
                    <span className="sm:hidden">{shortLabel}</span>
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
