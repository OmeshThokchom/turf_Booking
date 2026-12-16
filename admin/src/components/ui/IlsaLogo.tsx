interface IlsaLogoProps {
  variant?: 'mark' | 'lockup';
  className?: string;
}

export function IlsaLogo({ variant = 'mark', className }: IlsaLogoProps) {
  if (variant === 'lockup') {
    return (
      <div className="inline-flex items-center gap-3">
        <img
          src="/brand/ilsa-official-logo.svg"
          alt="Ima Lairembi Sport Arena (ILSA) Official Crest"
          className={className || 'h-12 w-12 shrink-0 object-contain'}
        />
        <div className="leading-none">
          <p className="text-base font-semibold tracking-[0.14em] text-[#ededed]">ILSA</p>
          <p className="text-[10px] tracking-[0.12em] text-[#2bb673] mt-1">
            TURF ADMIN · ESTD 2026
          </p>
        </div>
      </div>
    );
  }

  return (
    <img
      src="/brand/ilsa-official-logo.svg"
      alt="Ima Lairembi Sport Arena (ILSA) Official Crest"
      className={className || 'h-9 w-9 shrink-0 object-contain'}
    />
  );
}
