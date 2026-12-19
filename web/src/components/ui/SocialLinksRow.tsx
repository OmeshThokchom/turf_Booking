import { ArrowUpRight } from 'lucide-react';
import { normalizeSocialUrl, type VenueSettings } from '@shared';

interface SocialLinksRowProps {
  venue: Pick<VenueSettings, 'instagram_url' | 'facebook_url'>;
  paperTheme?: boolean;
  compact?: boolean;
  className?: string;
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 21v-7.5h2.55l.38-2.95H13.5V8.67c0-.85.24-1.43 1.46-1.43h1.56V4.6c-.27-.04-1.2-.12-2.28-.12-2.25 0-3.8 1.37-3.8 3.9v2.17H7.88v2.95h2.56V21h3.06Z" />
    </svg>
  );
}

export function SocialLinksRow({
  venue,
  paperTheme = true,
  compact = false,
  className = '',
}: SocialLinksRowProps) {
  const insta = normalizeSocialUrl(venue.instagram_url, 'instagram');
  const fb = normalizeSocialUrl(venue.facebook_url, 'facebook');

  if (!insta && !fb) return null;

  const pillCls = paperTheme
    ? 'hud-border-ink bg-[#f4efe2] hover:bg-[#221f1b] hover:text-[#f4efe2] text-[#221f1b]'
    : 'hud-border-dark bg-[#17181b] hover:bg-[#22242a] text-[#ededee]';

  const sizeCls = compact ? 'h-8 px-3.5 text-[11.5px]' : 'h-9 px-4 text-xs';

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {insta && (
        <a
          href={insta}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1.5 hud-cut-sm hud-outline font-medium transition-colors ${sizeCls} ${pillCls}`}
        >
          <InstagramIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Instagram</span>
          <ArrowUpRight className="w-3 h-3 opacity-65 shrink-0" strokeWidth={1.6} />
        </a>
      )}

      {fb && (
        <a
          href={fb}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1.5 hud-cut-sm hud-outline font-medium transition-colors ${sizeCls} ${pillCls}`}
        >
          <FacebookIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Facebook</span>
          <ArrowUpRight className="w-3 h-3 opacity-65 shrink-0" strokeWidth={1.6} />
        </a>
      )}
    </div>
  );
}
