import { useId } from 'react';

interface IlsaLogoProps {
  variant?: 'mark' | 'lockup';
  className?: string;
}

export function IlsaLogo({ variant = 'mark', className }: IlsaLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `bg-${uid}`;
  const steelId = `steel-${uid}`;
  const steelDarkId = `steelDark-${uid}`;
  const turfId = `turf-${uid}`;

  const crestElements = (
    <>
      <rect width="128" height="128" rx="28" fill={`url(#${bgId})`} />
      <rect
        x="2.5"
        y="2.5"
        width="123"
        height="123"
        rx="25.5"
        stroke={`url(#${steelDarkId})`}
        strokeOpacity="0.55"
        strokeWidth="2"
      />
      <path
        d="M64 11L111 29V73C111 95.5 89.5 111 64 119C38.5 111 17 95.5 17 73V29L64 11Z"
        fill="#0B0E0D"
        stroke={`url(#${steelId})`}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M64 16.5L105.5 32.5V72.5C105.5 91.5 86.5 105.5 64 113C41.5 105.5 22.5 91.5 22.5 72.5V32.5L64 16.5Z"
        fill="#111614"
        stroke="#2BB673"
        strokeOpacity="0.3"
        strokeWidth="1.2"
      />
      <line x1="64" y1="20" x2="64" y2="108" stroke="#EDEDEE" strokeOpacity="0.08" strokeWidth="1.5" />
      <circle cx="64" cy="64" r="18" stroke="#EDEDEE" strokeOpacity="0.07" strokeWidth="1.5" />

      {/* Brushed-Silver Interlocking IL */}
      <path
        d="M30 33H43.5V88H30V33Z"
        fill={`url(#${steelId})`}
        stroke="#090B0C"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M32 35H35.5V86H32V35Z" fill="#FFFFFF" fillOpacity="0.45" />
      <path
        d="M49.5 33H63V75H95V88H49.5V33Z"
        fill={`url(#${steelId})`}
        stroke="#090B0C"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M51.5 35H55V77H93V80.5H51.5V35Z" fill="#FFFFFF" fillOpacity="0.4" />

      {/* Metallic & Emerald Speed Swooshes */}
      <path
        d="M48 84C63 78 76 68 86 55L80.5 51.5C71.5 62.5 60.5 71 45.5 78.5L48 84Z"
        fill={`url(#${steelId})`}
        stroke="#090B0C"
        strokeWidth="1.4"
      />
      <path
        d="M56 87C71 81 84 71 94 58.5L89.5 55.5C80.5 66.5 69.5 75 54 81.5L56 87Z"
        fill={`url(#${turfId})`}
      />

      {/* Emerald-Panel Metallic Football */}
      <circle cx="91" cy="43" r="19" fill={`url(#${steelId})`} stroke="#090B0C" strokeWidth="2.6" />
      <path
        d="M91 34.5L98.5 39.8L95.6 48.5H86.4L83.5 39.8L91 34.5Z"
        fill={`url(#${turfId})`}
        stroke="#111A15"
        strokeWidth="1.2"
      />
      <path
        d="M91 24.5V34.5M98.5 39.8L108.5 36.5M95.6 48.5L101.5 58M86.4 48.5L80.5 58M83.5 39.8L73.5 36.5"
        stroke="#16201B"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M85.5 25.5L91 24.2L96.5 25.5L94.3 29.8H87.7L85.5 25.5Z" fill={`url(#${turfId})`} />
      <path d="M107.8 41.5L109.5 47L105 51.5L101.2 48.5L103.5 43L107.8 41.5Z" fill={`url(#${turfId})`} />
      <path d="M74.2 41.5L72.5 47L77 51.5L80.8 48.5L78.5 43L74.2 41.5Z" fill={`url(#${turfId})`} />
      <circle cx="85" cy="34" r="3" fill="#FFFFFF" fillOpacity="0.35" />
    </>
  );

  const defs = (
    <defs>
      <linearGradient id={bgId} x1="0" y1="0" x2="128" y2="128" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0E1012" />
        <stop offset="55%" stopColor="#131917" />
        <stop offset="100%" stopColor="#173826" />
      </linearGradient>
      <linearGradient id={steelId} x1="18" y1="14" x2="108" y2="110" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="28%" stopColor="#C4CBD3" />
        <stop offset="52%" stopColor="#F1F4F7" />
        <stop offset="78%" stopColor="#767E88" />
        <stop offset="100%" stopColor="#D7DCE2" />
      </linearGradient>
      <linearGradient id={steelDarkId} x1="20" y1="14" x2="108" y2="114" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#9BA3AE" />
        <stop offset="50%" stopColor="#485059" />
        <stop offset="100%" stopColor="#B9C1CA" />
      </linearGradient>
      <linearGradient id={turfId} x1="74" y1="24" x2="108" y2="60" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#4CE095" />
        <stop offset="100%" stopColor="#1B8250" />
      </linearGradient>
    </defs>
  );

  if (variant === 'lockup') {
    return (
      <div className="inline-flex items-center gap-3">
        <svg
          viewBox="0 0 128 128"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className || 'h-9 w-9 shrink-0'}
          role="img"
          aria-label="ILSA Metallic Football Crest"
        >
          {defs}
          {crestElements}
        </svg>
        <div className="leading-none">
          <p className="text-base font-semibold tracking-[0.18em] text-[#ededee]">ILSA</p>
          <p className="text-[10px] tracking-[0.14em] text-[#2bb673] mt-1">
            FOOTBALL TURF · ARENA
          </p>
        </div>
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className || 'h-8 w-8 shrink-0'}
      role="img"
      aria-label="ILSA Metallic Football Crest"
    >
      {defs}
      {crestElements}
    </svg>
  );
}
