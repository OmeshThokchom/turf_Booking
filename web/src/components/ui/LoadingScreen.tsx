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
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#071019] px-6 transition-opacity duration-350 ease-out will-change-[opacity] ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Twin Stadium Floodlight Beams & Emerald Center-Pitch Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 12% 8%, rgba(210,255,240,0.12) 0%, rgba(7,16,25,0) 42%), radial-gradient(circle at 88% 8%, rgba(210,255,240,0.12) 0%, rgba(7,16,25,0) 42%), radial-gradient(circle at 50% 45%, rgba(43,224,140,0.16) 0%, rgba(7,16,25,0) 52%)',
        }}
      />

      {/* Subtle Diagonal Tactical Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(43,224,140,0.8) 0 1px, transparent 1px 22px)',
        }}
      />

      {/* Top & Bottom HUD Corner Brackets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-5 sm:inset-8"
      >
        <span className="absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-[#2be08c]/55" />
        <span className="absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-[#2be08c]/55" />
        <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-[#2be08c]/55" />
        <span className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-[#2be08c]/55" />
      </div>

      {/* Main Tactical Boot Core */}
      <div className="relative z-10 flex flex-col items-center text-center boot-crest">
        {/* Top Telemetry Stamp */}
        <span className="mb-5 inline-flex items-center gap-2 hud-cut-sm hud-outline hud-border-emerald bg-[#0b1822]/80 px-3 py-1 font-wc-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#e8f7ef]">
          <span className="h-1.5 w-1.5 rotate-45 bg-[#2be08c] shadow-[0_0_8px_#2be08c]" />
          <span>Arena Link · ESTD 2026</span>
        </span>

        {/* 45° Chamfered Octagon HUD Reticle + Official ILSA Crest */}
        <div className="relative flex h-36 w-36 items-center justify-center">
          <svg
            viewBox="0 0 160 160"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {/* Outer subtle octagon rail */}
            <polygon
              points="46,8 114,8 152,46 152,114 114,152 46,152 8,114 8,46"
              fill="rgba(11, 24, 34, 0.55)"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.2"
            />
            {/* Inner dashed tactical reticle */}
            <polygon
              points="52,18 108,18 142,52 142,108 108,142 52,142 18,108 18,52"
              fill="none"
              stroke="rgba(43,224,140,0.22)"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            {/* Cardinal alignment ticks */}
            <line x1="80" y1="1" x2="80" y2="11" stroke="#2be08c" strokeOpacity="0.65" strokeWidth="1.5" />
            <line x1="80" y1="149" x2="80" y2="159" stroke="#2be08c" strokeOpacity="0.65" strokeWidth="1.5" />
            <line x1="1" y1="80" x2="11" y2="80" stroke="#2be08c" strokeOpacity="0.65" strokeWidth="1.5" />
            <line x1="149" y1="80" x2="159" y2="80" stroke="#2be08c" strokeOpacity="0.65" strokeWidth="1.5" />

            {/* Animated emerald laser trace sweeping around the octagon */}
            <polygon
              points="46,8 114,8 152,46 152,114 114,152 46,152 8,114 8,46"
              fill="none"
              stroke="#2be08c"
              strokeWidth="2.4"
              strokeLinecap="square"
              className="hud-boot-trace"
              style={{ filter: 'drop-shadow(0 0 6px rgba(43,224,140,0.85))' }}
            />
          </svg>

          <img
            src="/brand/ilsa-official-logo.svg"
            alt="Ima Lairembi Sports Arena"
            className="relative h-24 w-24 object-contain select-none boot-float will-change-transform drop-shadow-[0_6px_18px_rgba(43,224,140,0.28)]"
          />
        </div>

        <h1 className="mt-5 font-wc-serif text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#f7f3e8]">
          Ima Lairembi Sports Arena
        </h1>
        <p className="mt-0.5 font-wc-hand text-lg text-[#67f2b0]">
          Mayang Imphal · 4-Tower Floodlit Turf
        </p>

        {/* Chamfered Kinetic Energy Loading Bar */}
        <div className="mt-5 flex items-center gap-2">
          <span className="font-wc-mono text-[10px] text-[#2be08c]/75">///</span>
          <div className="relative h-2 w-44 overflow-hidden hud-cut-sm hud-outline hud-border-dark bg-[#0b1822]">
            <div
              className="h-full w-16 bg-gradient-to-r from-[#2be08c]/10 via-[#2be08c] to-[#8ff7c8] hud-boot-bar will-change-transform"
              style={{ boxShadow: '0 0 12px rgba(43,224,140,0.85)' }}
            />
          </div>
          <span className="font-wc-mono text-[10px] text-[#2be08c]/75">///</span>
        </div>

        <p className="mt-3 font-wc-mono text-[10.5px] uppercase tracking-[0.14em] text-[#9eb4ab]">
          {message}
        </p>
      </div>
    </div>
  );
}

export function ErrorScreen({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-[#071019] px-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(200,68,42,0.14) 0%, rgba(7,16,25,0) 52%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md hud-card hud-frame hud-border-rust bg-[#0b1822]/88 backdrop-blur-md p-6 sm:p-8 flex flex-col items-center gap-3.5">
        <img
          src="/brand/ilsa-official-logo.svg"
          alt="Ima Lairembi Sports Arena"
          className="h-16 w-16 object-contain opacity-95"
        />
        <span className="inline-flex items-center gap-1.5 hud-cut-sm hud-outline hud-border-rust bg-[#c8442a]/15 px-2.5 py-0.5 font-wc-mono text-[10px] uppercase tracking-[0.14em] text-[#ff937d]">
          <span className="h-1.5 w-1.5 rotate-45 bg-[#ff6f52]" />
          Connection Lost
        </span>
        <p className="font-wc-serif text-2xl font-semibold text-[#f7f3e8]">
          Could not load arena schedule
        </p>
        <p className="text-xs sm:text-sm text-[#a8bab3] leading-relaxed">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-2 hud-cut hud-sheen bg-[#2be08c] hover:bg-[#3bf09c] px-6 h-10 text-xs font-semibold tracking-wide text-[#07141d] transition-colors duration-150 cursor-pointer active:scale-[0.98]"
        >
          <RefreshCw className="w-3.5 h-3.5" strokeWidth={2} />
          <span>Reconnect arena</span>
        </button>
      </div>
    </div>
  );
}
