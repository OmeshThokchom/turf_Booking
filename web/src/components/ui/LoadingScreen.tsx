import { RefreshCw } from 'lucide-react';

interface LoadingScreenProps {
  message?: string;
  fadingOut?: boolean;
}

export function LoadingScreen({
  message = 'Syncing live pitch schedule',
  fadingOut = false,
}: LoadingScreenProps) {
  return (
    <div
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#111214] px-6 transition-opacity duration-300 ease-out will-change-[opacity] ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle overhead stadium floodlight halo */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(43,182,115,0.12) 0%, rgba(17,18,20,0) 48%)',
        }}
      />

      <div className="relative flex flex-col items-center text-center boot-crest">
        {/* Vector Pitch Center-Circle Ring + Animated SVG Crest */}
        <div className="relative flex h-32 w-32 items-center justify-center">
          <svg
            viewBox="0 0 144 144"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <circle
              cx="72"
              cy="72"
              r="64"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
            <line x1="72" y1="3" x2="72" y2="10" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <line x1="72" y1="134" x2="72" y2="141" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <line x1="3" y1="72" x2="10" y2="72" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <line x1="134" y1="72" x2="141" y2="72" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <g className="boot-orbit will-change-transform">
              <circle
                cx="72"
                cy="72"
                r="64"
                fill="none"
                stroke="#2bb673"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeDasharray="86 320"
              />
            </g>
          </svg>

          <img
            src="/brand/ilsa-official-logo.svg"
            alt="Ima Lairembi Sports Arena"
            className="relative h-24 w-24 object-contain select-none boot-float will-change-transform"
          />
        </div>

        <h1 className="mt-4 text-[15px] font-medium tracking-[-0.015em] text-[#ededee]">
          Ima Lairembi Sports Arena
        </h1>
        <p className="mt-1 font-mono-num text-[11px] text-[#7c7f87]">
          Mayang Imphal · Floodlit Turf
        </p>

        {/* Sleek indeterminate pitch progress bar */}
        <div className="mt-5 h-[2px] w-36 overflow-hidden rounded-full bg-white/[0.08]">
          <div className="h-full w-14 rounded-full bg-[#2bb673] boot-bar will-change-transform" />
        </div>

        <p className="mt-2.5 text-[11px] text-[#7c7f87]">{message}</p>
      </div>
    </div>
  );
}

export function ErrorScreen({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#111214] px-6 text-center">
      <img
        src="/brand/ilsa-official-logo.svg"
        alt="Ima Lairembi Sports Arena"
        className="h-20 w-20 object-contain opacity-90"
      />
      <p className="text-base font-medium text-[#ededee]">Could not load arena schedule</p>
      <p className="text-sm text-[#a1a3a8] max-w-md">{error}</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-lg bg-[#ededee] hover:bg-white px-4 h-10 text-sm font-medium text-[#111214] transition-colors duration-150 cursor-pointer"
      >
        <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
        <span>Try again</span>
      </button>
    </div>
  );
}
