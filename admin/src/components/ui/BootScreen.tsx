interface BootScreenProps {
  message?: string;
  fadingOut?: boolean;
}

export function BootScreen({
  message = 'Loading arena desk',
  fadingOut = false,
}: BootScreenProps) {
  return (
    <div
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#111214] px-6 transition-opacity duration-300 ease-out will-change-[opacity] ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(43,182,115,0.11) 0%, rgba(17,18,20,0) 48%)',
        }}
      />

      <div className="relative flex flex-col items-center text-center boot-crest">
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
            alt="ILSA Turf Admin"
            className="relative h-24 w-24 object-contain select-none boot-float will-change-transform"
          />
        </div>

        <h1 className="mt-4 text-[15px] font-medium tracking-[-0.015em] text-[#ededee]">
          ILSA Turf Admin
        </h1>
        <p className="mt-1 font-mono-num text-[11px] text-[#7c7f87]">
          Ima Lairembi Sports Arena
        </p>

        <div className="mt-5 h-[2px] w-36 overflow-hidden rounded-full bg-white/[0.08]">
          <div className="h-full w-14 rounded-full bg-[#2bb673] boot-bar will-change-transform" />
        </div>

        <p className="mt-2.5 text-[11px] text-[#7c7f87]">{message}</p>
      </div>
    </div>
  );
}
