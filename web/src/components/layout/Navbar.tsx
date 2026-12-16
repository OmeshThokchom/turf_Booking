import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  Clock,
  Compass,
  Dumbbell,
  Home,
  MapPin,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { buildWhatsAppUrl, formatHour, type VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { IlsaLogo } from '../ui/IlsaLogo';

interface NavbarProps {
  venue: VenueSettings;
  route: AppRoute;
  onNavigate: (route: AppRoute, sectionHash?: string) => void;
  onOpenBooking: () => void;
  onOpenTrack: () => void;
}

export function Navbar({
  venue,
  route,
  onNavigate,
  onOpenBooking,
  onOpenTrack,
}: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const whatsappLink = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}, I have a question about booking a turf slot.`
  );

  // Close drawer on Escape and lock body scroll while open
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

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#111214]/92 backdrop-blur-md safe-top">
        <div className="mx-auto flex h-12 sm:h-[52px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <a
            href="/"
            aria-label={venue.name}
            onClick={(e) => {
              e.preventDefault();
              closeAndRun(() => onNavigate('/'));
            }}
            className="inline-flex items-center shrink-0"
          >
            <IlsaLogo variant="mark" className="h-8 w-8 shrink-0" />
          </a>

          <div className="flex items-center gap-2 shrink-0">
            {route !== '/book' && (
              <button
                type="button"
                onClick={() => closeAndRun(onOpenBooking)}
                className="inline-flex h-8 items-center rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-3 text-xs font-medium text-[#111214] transition-colors duration-150 active:scale-[0.98] cursor-pointer"
              >
                Book slot
              </button>
            )}

            <button
              type="button"
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-[#17181b] hover:bg-[#202226] text-[#ededee] transition-colors duration-150 active:scale-[0.96] cursor-pointer"
            >
              {drawerOpen ? (
                <X className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Backdrop Scrim */}
      <div
        aria-hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
        className={`fixed inset-0 z-50 bg-black/70 backdrop-blur-xs transition-opacity duration-300 ${
          drawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Slide-Over Burger Drawer */}
      <aside
        aria-label="Site navigation"
        aria-hidden={!drawerOpen}
        className={`fixed top-0 right-0 bottom-0 z-50 flex w-[84vw] max-w-[320px] flex-col border-l border-white/[0.08] bg-[#111214] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-5 safe-top">
          <div className="flex items-center gap-2.5 min-w-0">
            <IlsaLogo variant="mark" className="h-7 w-7 shrink-0" />
            <span className="text-xs font-medium text-[#ededee] truncate">{venue.short_name}</span>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#17181b] hover:bg-[#202226] text-[#a1a3a8] hover:text-[#ededee] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <button
            type="button"
            onClick={() => closeAndRun(() => onNavigate('/'))}
            className={`flex w-full h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors cursor-pointer ${
              route === '/'
                ? 'bg-[#1b1d21] text-[#ededee]'
                : 'text-[#a1a3a8] hover:bg-[#17181b] hover:text-[#ededee]'
            }`}
          >
            <Home className="w-4 h-4 text-[#7c7f87]" strokeWidth={1.65} />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => closeAndRun(onOpenBooking)}
            className={`flex w-full h-11 items-center justify-between rounded-xl px-3.5 text-sm font-medium transition-colors cursor-pointer ${
              route === '/book'
                ? 'bg-[#2bb673]/15 text-[#2bb673] border border-[#2bb673]/30'
                : 'text-[#ededee] hover:bg-[#17181b]'
            }`}
          >
            <span className="inline-flex items-center gap-3">
              <CalendarClock className="w-4 h-4 text-[#2bb673]" strokeWidth={1.65} />
              <span>Book a slot</span>
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#2bb673]" />
          </button>

          <button
            type="button"
            onClick={() => closeAndRun(() => onNavigate('/', 'arena'))}
            className="flex w-full h-11 items-center gap-3 rounded-xl px-3.5 text-sm text-[#a1a3a8] hover:bg-[#17181b] hover:text-[#ededee] transition-colors cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#7c7f87]" strokeWidth={1.65} />
            <span>Inside the arena</span>
          </button>

          <button
            type="button"
            onClick={() => closeAndRun(() => onNavigate('/', 'programs'))}
            className="flex w-full h-11 items-center gap-3 rounded-xl px-3.5 text-sm text-[#a1a3a8] hover:bg-[#17181b] hover:text-[#ededee] transition-colors cursor-pointer"
          >
            <Dumbbell className="w-4 h-4 text-[#7c7f87]" strokeWidth={1.65} />
            <span>Training & academy</span>
          </button>

          <button
            type="button"
            onClick={() => closeAndRun(onOpenTrack)}
            className="flex w-full h-11 items-center gap-3 rounded-xl px-3.5 text-sm text-[#a1a3a8] hover:bg-[#17181b] hover:text-[#ededee] transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4 text-[#7c7f87]" strokeWidth={1.65} />
            <span>Track booking</span>
          </button>

          <button
            type="button"
            onClick={() => closeAndRun(() => onNavigate('/', 'location'))}
            className="flex w-full h-11 items-center gap-3 rounded-xl px-3.5 text-sm text-[#a1a3a8] hover:bg-[#17181b] hover:text-[#ededee] transition-colors cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-[#7c7f87]" strokeWidth={1.65} />
            <span>Location & map</span>
          </button>
        </nav>

        {/* Drawer Footer */}
        <div className="border-t border-white/[0.08] p-4 space-y-3 safe-bottom">
          <div className="flex items-center gap-2 text-xs text-[#7c7f87]">
            <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
            <span className="font-mono-num">
              Daily · {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#ededee] hover:bg-white px-3 text-xs font-medium text-[#111214] transition-colors"
            >
              <span>WhatsApp</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </a>
            <a
              href={venue.maps_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-white/[0.1] bg-[#17181b] hover:bg-[#202226] px-3 text-xs font-medium text-[#ededee] transition-colors"
            >
              <span>Directions</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#7c7f87]" strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
