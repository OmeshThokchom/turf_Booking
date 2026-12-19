interface HeroGamingSeamProps {
  /** 'dark' when over the high-action anime hero, 'paper' over watercolor moods */
  tone: 'dark' | 'paper';
  compact?: boolean;
}

/**
 * Esports / anime-HUD tactical chamfer transition seam connecting the hero
 * into the cotton-paper (#f4efe2) content surface below — replaces a flat border.
 */
export function HeroGamingSeam({ tone, compact = false }: HeroGamingSeamProps) {
  const isDark = tone === 'dark';
  const accent = isDark ? '#2be08c' : '#2b6b49';
  const traceOpacity = isDark ? 0.92 : 0.42;
  const subTrace = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(34,31,27,0.14)';

  if (compact) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-px z-20 select-none overflow-hidden"
      >
        <svg
          viewBox="0 0 390 38"
          preserveAspectRatio="none"
          className="block h-[34px] w-full"
          style={
            isDark
              ? { filter: 'drop-shadow(0 -4px 10px rgba(43, 224, 140, 0.22))' }
              : undefined
          }
        >
          {/* Secondary recessed tactical bevel backing */}
          <path
            d="M0 10 L74 10 L92 26 L298 26 L316 10 L390 10 L390 38 L0 38 Z"
            fill={isDark ? 'rgba(7, 20, 29, 0.72)' : 'rgba(34, 31, 27, 0.06)'}
          />

          {/* Main cotton-paper (#f4efe2) stepped gaming chamfer */}
          <path
            d="M0 15 L68 15 L86 30 L152 30 L162 22 L228 22 L238 30 L304 30 L322 15 L390 15 L390 39 L0 39 Z"
            fill="#f4efe2"
          />

          {/* Subtle inner architectural hairline across the full contour */}
          <path
            d="M0 15 L68 15 L86 30 L152 30 L162 22 L228 22 L238 30 L304 30 L322 15 L390 15"
            fill="none"
            stroke={subTrace}
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />

          {/* Glowing emerald kinetic HUD rail on center dock & bevel diagonals */}
          <path
            d="M52 15 L68 15 L86 30 L152 30 L162 22 L228 22 L238 30 L304 30 L322 15 L338 15"
            fill="none"
            stroke={accent}
            strokeOpacity={traceOpacity}
            strokeWidth="2"
            strokeLinecap="square"
            vectorEffect="non-scaling-stroke"
          />

          {/* Center tactical speed chevrons (///) & side status pips */}
          <g fill={accent} opacity={isDark ? 0.95 : 0.65}>
            <polygon points="181,27 186,27 183,33 178,33" />
            <polygon points="191,27 196,27 193,33 188,33" />
            <polygon points="201,27 206,27 203,33 198,33" />
            <rect x="20" y="9.5" width="18" height="2.2" rx="1" opacity="0.6" />
            <rect x="352" y="9.5" width="18" height="2.2" rx="1" opacity="0.6" />
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-px z-20 select-none overflow-hidden"
    >
      <svg
        viewBox="0 0 1440 52"
        preserveAspectRatio="none"
        className="block h-[44px] xl:h-[50px] w-full"
        style={
          isDark
            ? { filter: 'drop-shadow(0 -5px 14px rgba(43, 224, 140, 0.24))' }
            : undefined
        }
      >
        {/* Outer translucent cyber-HUD shoulder shadow */}
        <path
          d="M0 14 L268 14 L298 36 L1142 36 L1172 14 L1440 14 L1440 52 L0 52 Z"
          fill={isDark ? 'rgba(7, 20, 29, 0.68)' : 'rgba(34, 31, 27, 0.05)'}
        />

        {/* Main cotton-paper (#f4efe2) asymmetric esports arena bevel */}
        <path
          d="M0 20 L256 20 L286 42 L572 42 L592 26 L848 26 L868 42 L1154 42 L1184 20 L1440 20 L1440 53 L0 53 Z"
          fill="#f4efe2"
        />

        {/* Full-width crisp bevel contour hairline */}
        <path
          d="M0 20 L256 20 L286 42 L572 42 L592 26 L848 26 L868 42 L1154 42 L1184 20 L1440 20"
          fill="none"
          stroke={subTrace}
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
        />

        {/* Glowing emerald laser-trace running along the stepped tactical bevel */}
        <path
          d="M210 20 L256 20 L286 42 L572 42 L592 26 L848 26 L868 42 L1154 42 L1184 20 L1230 20"
          fill="none"
          stroke={accent}
          strokeOpacity={traceOpacity}
          strokeWidth="2.2"
          strokeLinecap="square"
          vectorEffect="non-scaling-stroke"
        />

        {/* Center dock diagonal speed ticks (////) & flanking HUD telemetry bars */}
        <g fill={accent} opacity={isDark ? 0.92 : 0.6}>
          <polygon points="694,35 702,35 697,43 689,43" />
          <polygon points="710,35 718,35 713,43 705,43" />
          <polygon points="726,35 734,35 729,43 721,43" />
          <polygon points="742,35 750,35 745,43 737,43" />

          <rect x="64" y="13" width="44" height="2.4" rx="1" opacity="0.55" />
          <rect x="116" y="13" width="12" height="2.4" rx="1" opacity="0.85" />
          <rect x="1312" y="13" width="12" height="2.4" rx="1" opacity="0.85" />
          <rect x="1332" y="13" width="44" height="2.4" rx="1" opacity="0.55" />
        </g>
      </svg>
    </div>
  );
}
