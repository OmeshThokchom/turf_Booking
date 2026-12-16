interface IlsaLogoProps {
  variant?: 'mark' | 'lockup';
  className?: string;
}

const RING_PATH =
  'M43.5 15A9.5 9.5 0 1 0 43.5 34A9.5 9.5 0 1 0 43.5 15ZM43.5 18.3A6.2 6.2 0 1 1 43.5 30.7A6.2 6.2 0 1 1 43.5 18.3Z';

export function IlsaLogo({ variant = 'mark', className }: IlsaLogoProps) {
  if (variant === 'lockup') {
    return (
      <svg
        viewBox="0 0 192 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className || 'h-8 w-auto'}
        role="img"
        aria-label="Ima Lairembi Sports Arena (ILSA)"
      >
        <rect
          x="1"
          y="1"
          width="62"
          height="62"
          rx="14"
          fill="#17181B"
          stroke="#EDEDEE"
          strokeOpacity="0.14"
          strokeWidth="1.5"
        />
        <rect x="31" y="9" width="2" height="46" rx="1" fill="#EDEDEE" fillOpacity="0.14" />
        <rect x="13.5" y="15" width="7" height="34" rx="1.5" fill="#EDEDEE" />
        <path d="M26.5 15H33.5V42H50.5V49H26.5V15Z" fill="#EDEDEE" />
        <path fillRule="evenodd" clipRule="evenodd" d={RING_PATH} fill="#2BB673" />
        <circle cx="43.5" cy="24.5" r="2.3" fill="#2BB673" />

        <rect x="82" y="16" width="5.2" height="24" rx="0.8" fill="#EDEDEE" />
        <path d="M95 16H100.2V35.2H113V40H95V16Z" fill="#EDEDEE" />
        <path
          d="M119.5 34.4H124.7C125.1 35.9 126.7 36.6 129.3 36.6C132.0 36.6 133.4 35.7 133.4 34.0C133.4 32.4 132.1 31.6 128.4 30.8L126.1 30.3C121.6 29.3 119.5 27.1 119.5 23.3C119.5 18.8 123.1 15.6 129.0 15.6C134.8 15.6 138.3 18.4 138.7 22.5H133.4C133.0 20.8 131.5 19.9 129.0 19.9C126.5 19.9 125.1 20.8 125.1 22.4C125.1 24.0 126.4 24.7 129.7 25.4L132.1 25.9C137.0 27.0 139.2 29.1 139.2 33.2C139.2 38.0 135.4 40.5 129.3 40.5C123.0 40.5 119.7 38.1 119.5 34.4Z"
          fill="#EDEDEE"
        />
        <path d="M153.5 16H159.5L169 40H163.2L156.5 21.8L149.8 40H144L153.5 16Z" fill="#EDEDEE" />
        <circle cx="156.5" cy="34.5" r="2.7" fill="#2BB673" />
        <rect x="82" y="46.5" width="24" height="2" rx="1" fill="#2BB673" />
        <rect x="110" y="46.5" width="59" height="2" rx="1" fill="#EDEDEE" fillOpacity="0.16" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className || 'h-8 w-8'}
      role="img"
      aria-label="ILSA monogram"
    >
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="14"
        fill="#17181B"
        stroke="#EDEDEE"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
      <rect x="31" y="9" width="2" height="46" rx="1" fill="#EDEDEE" fillOpacity="0.14" />
      <rect x="13.5" y="15" width="7" height="34" rx="1.5" fill="#EDEDEE" />
      <path d="M26.5 15H33.5V42H50.5V49H26.5V15Z" fill="#EDEDEE" />
      <path fillRule="evenodd" clipRule="evenodd" d={RING_PATH} fill="#2BB673" />
      <circle cx="43.5" cy="24.5" r="2.3" fill="#2BB673" />
    </svg>
  );
}
