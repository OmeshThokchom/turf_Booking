import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Clock, MapPin, Search } from 'lucide-react';
import { buildWhatsAppUrl, formatHour, type VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { useHeaderTone } from '../../hooks/useHeaderTone';
import { IlsaLogo } from '../../components/ui/IlsaLogo';
import { SocialLinksRow } from '../../components/ui/SocialLinksRow';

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
  const { tone, scrolled } = useHeaderTone(route, 28);

  const whatsappLink = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}, I have a question about booking a turf slot.`
  );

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

  const isPaper = tone === 'paper';
  const isHomeOverlay = route === '/';
  const elevated = scrolled || drawerOpen;

  const routeCaption: Partial<Record<AppRoute, string>> = {
    '/book': 'Booking',
    '/training': 'Training',
    '/about': 'About Arena',
  };
  const centerLabel = routeCaption[route];

  const drawerLinks: Array<{
    label: string;
    sub: string;
    href?: AppRoute;
    onClick: () => void;
    active?: boolean;
  }> = [
    {
      label: 'Home',
      sub: 'Overview & live kickoff finder',
      href: '/',
      active: route === '/',
      onClick: () => onNavigate('/'),
    },
    {
      label: 'Booking',
      sub: '30-minute slots & 3D pitch view',
      href: '/book',
      active: route === '/book',
      onClick: onOpenBooking,
    },
    {
      label: 'Training',
      sub: 'Youth coaching & conditioning',
      href: '/training',
      active: route === '/training',
      onClick: () => onNavigate('/training'),
    },
    {
      label: 'About',
      sub: `Arena gallery, amenities & ${venue.city}`,
      href: '/about',
      active: route === '/about',
      onClick: () => onNavigate('/about'),
    },
    {
      label: 'Track booking',
      sub: 'Check your reservation status',
      onClick: onOpenTrack,
    },
  ];

  const barClass = isPaper
    ? elevated
      ? 'border-[#221f1b]/14 bg-[#f4efe2]/95 shadow-[0_4px_18px_rgba(34,31,27,0.06)]'
      : isHomeOverlay
      ? 'border-[#221f1b]/[0.08] bg-[#f4efe2]/55'
      : 'border-[#221f1b]/[0.08] bg-[#f4efe2]/86'
    : elevated
    ? 'border-white/[0.12] bg-[#07141d]/82 shadow-[0_6px_22px_rgba(0,0,0,0.35)]'
    : 'border-white/[0.08] bg-[#07141d]/34';

  return (
    <>
      <header
        className={`${
          isHomeOverlay ? 'fixed top-0 inset-x-0' : 'sticky top-0 w-full'
        } z-40 border-b backdrop-blur-md transition-[background-color,border-color,box-shadow,color] duration-300 safe-top ${barClass}`}
      >
        <div className="relative mx-auto flex h-12 max-w-2xl items-center justify-between px-4">
          {/* Left: Official Crest Mark Only */}
          <a
            href="/"
            aria-label={venue.name}
            onClick={(e) => {
              e.preventDefault();
              closeAndRun(() => onNavigate('/'));
            }}
            className="inline-flex h-9 w-9 -ml-1.5 items-center justify-center rounded-lg active:scale-[0.95] transition-transform"
          >
            <IlsaLogo variant="mark" className="h-7 w-7 shrink-0" />
          </a>

          {/* Center: Quiet Editorial Route Label (on sub-pages only) */}
          {centerLabel && (
            <span
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 font-wc-mono text-[10.5px] font-medium uppercase tracking-[0.18em] transition-colors duration-300 ${
                isPaper ? 'text-[#6d6356]' : 'text-[#c8d4cf]'
              }`}
            >
              {centerLabel}
            </span>
          )}

          {/* Right: Borderless Track + Compact Book + Asymmetric Hairline Menu */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label="Track booking"
              title="Track booking"
              onClick={() => closeAndRun(onOpenTrack)}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-300 cursor-pointer ${
                isPaper
                  ? 'text-[#4c443a] hover:text-[#221f1b] active:bg-[#221f1b]/[0.07]'
                  : 'text-[#dce5e1] hover:text-white active:bg-white/[0.10]'
              }`}
            >
              <Search className="w-[17px] h-[17px]" strokeWidth={1.75} />
            </button>

            {route !== '/book' && (
              <button
                type="button"
                onClick={() => closeAndRun(onOpenBooking)}
                className={`inline-flex h-[30px] items-center gap-1.5 hud-cut-sm hud-sheen px-3.5 text-[11.5px] font-semibold tracking-[-0.01em] transition-all duration-300 active:scale-[0.97] cursor-pointer ${
                  isPaper
                    ? 'bg-[#221f1b] hover:bg-[#35302a] text-[#f4efe2]'
                    : 'bg-[#2be08c] hover:bg-[#3bf09c] text-[#07141d]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rotate-45 ${
                    isPaper ? 'bg-[#2be08c]' : 'bg-[#07141d]'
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
              className={`relative inline-flex h-9 w-9 -mr-1.5 items-center justify-center rounded-lg transition-colors duration-300 cursor-pointer ${
                isPaper
                  ? 'text-[#221f1b] active:bg-[#221f1b]/[0.07]'
                  : 'text-[#f4f7f5] active:bg-white/[0.10]'
              }`}
            >
              <span className="sr-only">{drawerOpen ? 'Close menu' : 'Open menu'}</span>
              <span
                aria-hidden="true"
                className={`absolute h-[1.5px] rounded-full bg-current transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  drawerOpen
                    ? 'w-[17px] translate-y-0 rotate-45'
                    : 'w-[18px] -translate-y-[3.5px] rotate-0'
                }`}
              />
              <span
                aria-hidden="true"
                className={`absolute h-[1.5px] rounded-full bg-current transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  drawerOpen
                    ? 'w-[17px] translate-y-0 -rotate-45'
                    : 'w-[13px] translate-x-[2.5px] translate-y-[3.5px] rotate-0'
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
            className={`relative inline-flex h-8 w-8 items-center justify-center hud-cut-sm hud-outline cursor-pointer active:scale-[0.95] ${
              isPaper
                ? 'hud-border-ink bg-[#f8f4ea] text-[#221f1b]'
                : 'hud-border-dark bg-white/[0.04] text-[#ededee]'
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
            className={`flex w-full h-11 items-center justify-between hud-cut hud-sheen px-4 text-sm font-semibold transition-colors active:scale-[0.98] cursor-pointer ${
              isPaper ? 'bg-[#2b6b49] text-[#f4efe2]' : 'bg-[#2be08c] text-[#07141d]'
            }`}
          >
            <span>Book a turf slot</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <nav
          aria-label="Mobile drawer navigation"
          className={`flex-1 overflow-y-auto px-5 py-2 divide-y ${
            isPaper ? 'divide-[#221f1b]/10' : 'divide-white/[0.06]'
          }`}
        >
          {drawerLinks.map((item) => {
            const content = (
              <>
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
              </>
            );

            if (item.href) {
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    closeAndRun(item.onClick);
                  }}
                  className="group flex w-full items-center justify-between py-3.5 text-left transition-colors cursor-pointer"
                >
                  {content}
                </a>
              );
            }

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => closeAndRun(item.onClick)}
                className="group flex w-full items-center justify-between py-3.5 text-left transition-colors cursor-pointer"
              >
                {content}
              </button>
            );
          })}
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
              className={`inline-flex h-10 items-center justify-center gap-1 hud-cut hud-sheen px-3 text-xs font-medium ${
                isPaper ? 'bg-[#221f1b] text-[#f4efe2]' : 'bg-[#2be08c] text-[#07141d]'
              }`}
            >
              <span>WhatsApp</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </a>
            <a
              href={venue.maps_url}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex h-10 items-center justify-center gap-1 hud-cut hud-outline px-3 text-xs font-medium ${
                isPaper
                  ? 'hud-border-ink bg-[#f8f4ea] text-[#221f1b]'
                  : 'hud-border-dark bg-[#17181b] text-[#ededee]'
              }`}
            >
              <span>Directions</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-70" strokeWidth={1.6} />
            </a>
          </div>
          <SocialLinksRow venue={venue} paperTheme={isPaper} compact />
        </div>
      </aside>
    </>
  );
}
