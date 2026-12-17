import { useEffect, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import type { VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { IlsaLogo } from '../../components/ui/IlsaLogo';

interface DesktopHeaderProps {
  venue: VenueSettings;
  route: AppRoute;
  onNavigate: (route: AppRoute, sectionHash?: string) => void;
  onOpenBooking: () => void;
  onOpenTrack: () => void;
}

export function DesktopHeader({
  venue,
  route,
  onNavigate,
  onOpenBooking,
  onOpenTrack,
}: DesktopHeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isPaper = true;

  const routeLinks: Array<{ href: AppRoute; label: string }> = [
    { href: '/', label: 'Home' },
    { href: '/book', label: 'Booking' },
    { href: '/training', label: 'Training' },
    { href: '/about', label: 'About' },
  ];

  const pillClass = isPaper
    ? scrolled
      ? 'border-[#221f1b]/16 bg-[#f8f4ea]/95 shadow-[0_10px_30px_rgba(34,31,27,0.12)]'
      : 'border-[#221f1b]/12 bg-[#f8f4ea]/88 shadow-[0_4px_18px_rgba(34,31,27,0.06)]'
    : scrolled
    ? 'border-white/[0.14] bg-[#16181b]/95 shadow-[0_12px_32px_rgba(0,0,0,0.5)]'
    : 'border-white/[0.10] bg-[#16181b]/88 shadow-[0_6px_20px_rgba(0,0,0,0.32)]';

  return (
    <header className="sticky top-2.5 z-40 h-0 overflow-visible pointer-events-none px-4">
      <div
        className={`pointer-events-auto mx-auto flex h-9 w-fit items-center gap-3 rounded-full border backdrop-blur-xl pl-2 pr-1 transition-[background-color,border-color,box-shadow] duration-250 ${pillClass}`}
      >
        {/* Crest Logo Only */}
        <a
          href="/"
          aria-label={venue.name}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center justify-center rounded-full transition-transform duration-150 hover:scale-[1.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b6b49]"
        >
          <IlsaLogo variant="mark" className="h-6 w-6 shrink-0" />
        </a>

        <span
          aria-hidden="true"
          className={`h-3.5 w-px ${isPaper ? 'bg-[#221f1b]/14' : 'bg-white/[0.12]'}`}
        />

        {/* Compact Centered 4-Route Nav */}
        <nav aria-label="Primary navigation" className="flex items-center gap-0.5">
          {routeLinks.map((item) => {
            const active = route === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  if (item.href === '/book') onOpenBooking();
                  else onNavigate(item.href);
                }}
                className={`inline-flex h-7 items-center rounded-full px-2.5 text-[12px] font-medium tracking-[-0.01em] transition-colors duration-150 ${
                  isPaper
                    ? active
                      ? 'bg-[#221f1b]/[0.08] text-[#221f1b]'
                      : 'text-[#62584b] hover:bg-[#221f1b]/[0.05] hover:text-[#221f1b]'
                    : active
                    ? 'bg-white/[0.1] text-[#f4f5f4]'
                    : 'text-[#9ea2aa] hover:bg-white/[0.06] hover:text-[#f4f5f4]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <span
          aria-hidden="true"
          className={`h-3.5 w-px ${isPaper ? 'bg-[#221f1b]/14' : 'bg-white/[0.12]'}`}
        />

        {/* Compact Track + Primary Action */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Track booking"
            aria-label="Track booking"
            onClick={onOpenTrack}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-150 cursor-pointer ${
              isPaper
                ? 'text-[#62584b] hover:bg-[#221f1b]/[0.07] hover:text-[#221f1b]'
                : 'text-[#9ea2aa] hover:bg-white/[0.08] hover:text-[#f4f5f4]'
            }`}
          >
            <Search className="w-3.5 h-3.5" strokeWidth={1.8} />
          </button>

          {route !== '/book' ? (
            <button
              type="button"
              onClick={onOpenBooking}
              className={`group inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-medium tracking-[-0.01em] transition-all duration-150 active:scale-[0.97] cursor-pointer ${
                isPaper
                  ? 'bg-[#221f1b] hover:bg-[#35302a] text-[#f4efe2]'
                  : 'bg-[#f4f5f4] hover:bg-white text-[#111214]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isPaper ? 'bg-[#c8442a]' : 'bg-[#2bb673]'
                }`}
              />
              <span>Book slot</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                isPaper
                  ? 'border-[#221f1b]/18 bg-[#f4efe2] hover:bg-[#221f1b] hover:text-[#f4efe2] text-[#221f1b]'
                  : 'border-white/[0.14] bg-white/[0.05] hover:bg-white/[0.1] text-[#ededee]'
              }`}
            >
              <ArrowLeft className="w-3 h-3 opacity-75" strokeWidth={1.8} />
              <span>Home</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
