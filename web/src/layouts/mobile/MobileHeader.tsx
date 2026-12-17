import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Clock, MapPin } from 'lucide-react';
import { buildWhatsAppUrl, formatHour, type VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { IlsaLogo } from '../../components/ui/IlsaLogo';

interface MobileHeaderProps {
  venue: VenueSettings;
  route: AppRoute;
  onNavigate: (route: AppRoute, sectionHash?: string) => void;
  onOpenBooking: () => void;
  onOpenTrack: () => void;
}

export function MobileHeader({
  venue,
  route,
  onNavigate,
  onOpenBooking,
  onOpenTrack,
}: MobileHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const whatsappLink = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}, I have a question about booking a turf slot.`
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const closeAndRun = (fn: () => void) => {
    setDrawerOpen(false);
    fn();
  };

  const isPaper = true;
  const elevated = scrolled || route === '/book' || drawerOpen;

  const drawerLinks: Array<{ label: string; sub: string; onClick: () => void; active?: boolean }> = [
    {
      label: 'Home',
      sub: 'Overview & live kickoff finder',
      active: route === '/',
      onClick: () => onNavigate('/'),
    },
    {
      label: 'Booking',
      sub: '30-minute slots & 3D pitch view',
      active: route === '/book',
      onClick: onOpenBooking,
    },
    {
      label: 'Training',
      sub: 'Youth coaching & conditioning',
      active: route === '/training',
      onClick: () => onNavigate('/training'),
    },
    {
      label: 'About',
      sub: `Arena gallery, amenities & ${venue.city}`,
      active: route === '/about',
      onClick: () => onNavigate('/about'),
    },
    {
      label: 'Track booking',
      sub: 'Check your reservation status',
      onClick: onOpenTrack,
    },
  ];

  const pillClass = isPaper
    ? elevated
      ? 'border-[#221f1b]/16 bg-[#f8f4ea]/96 shadow-[0_6px_22px_rgba(34,31,27,0.12)]'
      : 'border-[#221f1b]/12 bg-[#f8f4ea]/88 shadow-[0_3px_14px_rgba(34,31,27,0.06)]'
    : elevated
    ? 'border-white/[0.14] bg-[#16181b]/96 shadow-[0_8px_24px_rgba(0,0,0,0.48)]'
    : 'border-white/[0.10] bg-[#16181b]/88';

  return (
    <>
      <header className="sticky top-2 z-40 h-0 overflow-visible pointer-events-none px-3 safe-top">
        <div
          className={`pointer-events-auto mx-auto flex h-9 max-w-md items-center justify-between gap-2.5 rounded-full border backdrop-blur-xl pl-2 pr-1 transition-[background-color,border-color,box-shadow] duration-250 ${pillClass}`}
        >
          {/* Official Crest Mark Only */}
          <a
            href="/"
            aria-label={venue.name}
            onClick={(e) => {
              e.preventDefault();
              closeAndRun(() => onNavigate('/'));
            }}
            className="inline-flex items-center shrink-0"
          >
            <IlsaLogo variant="mark" className="h-6 w-6 shrink-0" />
          </a>

          <div className="flex items-center gap-1 shrink-0">
            {route !== '/book' && (
              <button
                type="button"
                onClick={() => closeAndRun(onOpenBooking)}
                className={`inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-medium tracking-[-0.01em] transition-transform duration-150 active:scale-[0.97] cursor-pointer ${
                  isPaper ? 'bg-[#221f1b] text-[#f4efe2]' : 'bg-[#f4f5f4] text-[#111214]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPaper ? 'bg-[#c8442a]' : 'bg-[#2bb673]'
                  }`}
                />
                <span>Book</span>
              </button>
            )}

            <button
              type="button"
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((prev) => !prev)}
              className={`relative inline-flex h-7 w-7 items-center justify-center rounded-full border transition-colors duration-150 active:scale-[0.95] cursor-pointer ${
                isPaper
                  ? 'border-[#221f1b]/16 bg-[#f4efe2] text-[#221f1b]'
                  : 'border-white/[0.12] bg-white/[0.05] text-[#f4f5f4]'
              }`}
            >
              <span className="sr-only">{drawerOpen ? 'Close menu' : 'Open menu'}</span>
              <span
                aria-hidden="true"
                className={`absolute h-[1.5px] w-3 rounded-full bg-current transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  drawerOpen ? 'translate-y-0 rotate-45' : '-translate-y-[2.5px] rotate-0'
                }`}
              />
              <span
                aria-hidden="true"
                className={`absolute h-[1.5px] w-3 rounded-full bg-current transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  drawerOpen ? 'translate-y-0 -rotate-45' : 'translate-y-[2.5px] rotate-0'
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      <div
        aria-hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
        className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ${
          drawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        aria-label="Mobile navigation"
        aria-hidden={!drawerOpen}
        className={`fixed top-0 right-0 bottom-0 z-50 flex w-[86vw] max-w-[336px] flex-col border-l shadow-[0_0_60px_rgba(0,0,0,0.45)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isPaper
            ? 'border-[#221f1b]/14 bg-[#f4efe2] text-[#221f1b]'
            : 'border-white/[0.08] bg-[#0e0f11] text-[#ededee]'
        } ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div
          className={`flex h-14 items-center justify-between border-b px-5 safe-top ${
            isPaper ? 'border-[#221f1b]/12' : 'border-white/[0.08]'
          }`}
        >
          <IlsaLogo variant="mark" className="h-8 w-8 shrink-0" />
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer active:scale-[0.95] ${
              isPaper
                ? 'border-[#221f1b]/18 bg-[#f8f4ea] text-[#221f1b]'
                : 'border-white/[0.1] bg-white/[0.04] text-[#ededee]'
            }`}
          >
            <span className="absolute h-[1.5px] w-3.5 rotate-45 rounded-full bg-current" />
            <span className="absolute h-[1.5px] w-3.5 -rotate-45 rounded-full bg-current" />
          </button>
        </div>

        <div className="px-5 pt-5 pb-3">
          <button
            type="button"
            onClick={() => closeAndRun(onOpenBooking)}
            className={`flex w-full h-11 items-center justify-between rounded-xl px-4 text-sm font-medium transition-colors active:scale-[0.98] cursor-pointer ${
              isPaper ? 'bg-[#2b6b49] text-[#f4efe2]' : 'bg-[#2bb673] text-[#111214]'
            }`}
          >
            <span>Book a turf slot</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <nav
          className={`flex-1 overflow-y-auto px-5 py-2 divide-y ${
            isPaper ? 'divide-[#221f1b]/10' : 'divide-white/[0.06]'
          }`}
        >
          {drawerLinks.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => closeAndRun(item.onClick)}
              className="group flex w-full items-center justify-between py-3.5 text-left transition-colors cursor-pointer"
            >
              <div className="min-w-0 pr-3">
                <p
                  className={`text-[16px] font-medium tracking-[-0.015em] ${
                    isPaper
                      ? item.active
                        ? 'text-[#2b6b49]'
                        : 'text-[#221f1b]'
                      : item.active
                      ? 'text-[#2bb673]'
                      : 'text-[#ededee]'
                  }`}
                >
                  {item.label}
                </p>
                <p
                  className={`text-xs mt-0.5 truncate ${
                    isPaper ? 'text-[#6d6356]' : 'text-[#7c7f87]'
                  }`}
                >
                  {item.sub}
                </p>
              </div>
              <ArrowRight
                className={`w-4 h-4 shrink-0 ${isPaper ? 'text-[#877c6d]' : 'text-[#555860]'}`}
                strokeWidth={1.6}
              />
            </button>
          ))}
        </nav>

        <div
          className={`border-t px-5 py-4 space-y-3 safe-bottom ${
            isPaper
              ? 'border-[#221f1b]/12 bg-[#eae2cf]/70'
              : 'border-white/[0.08] bg-[#111214]'
          }`}
        >
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2">
              <Clock
                className={`w-3.5 h-3.5 shrink-0 ${isPaper ? 'text-[#2b6b49]' : 'text-[#2bb673]'}`}
                strokeWidth={1.6}
              />
              <span className={`font-mono-num ${isPaper ? 'text-[#221f1b]' : 'text-[#d4d6dc]'}`}>
                {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)} daily
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin
                className={`w-3.5 h-3.5 shrink-0 ${isPaper ? 'text-[#7a7062]' : 'text-[#6d7078]'}`}
                strokeWidth={1.6}
              />
              <span className={`truncate ${isPaper ? 'text-[#5c5347]' : 'text-[#8a8d96]'}`}>
                {venue.city}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex h-10 items-center justify-center gap-1 rounded-xl px-3 text-xs font-medium ${
                isPaper ? 'bg-[#221f1b] text-[#f4efe2]' : 'bg-[#f4f5f4] text-[#111214]'
              }`}
            >
              <span>WhatsApp</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </a>
            <a
              href={venue.maps_url}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex h-10 items-center justify-center gap-1 rounded-xl border px-3 text-xs font-medium ${
                isPaper
                  ? 'border-[#221f1b]/18 bg-[#f8f4ea] text-[#221f1b]'
                  : 'border-white/[0.1] bg-[#17181b] text-[#ededee]'
              }`}
            >
              <span>Directions</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-70" strokeWidth={1.6} />
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
