import { useEffect, useRef, useState } from 'react';
import { CalendarClock, Dumbbell, Home, MapPin, Search } from 'lucide-react';
import type { AppRoute } from '../../hooks/useRoute';

type WebNavKey = 'home' | 'book' | 'train' | 'track' | 'map';
type ScrollSectionKey = Exclude<WebNavKey, 'track' | 'book'>;

interface MobileBottomNavProps {
  route: AppRoute;
  trackOpen: boolean;
  onNavigate: (route: AppRoute, sectionHash?: string) => void;
  onOpenBooking: () => void;
  onOpenTrack: () => void;
}

const SECTION_MAP: Array<{ key: ScrollSectionKey; id: string }> = [
  { key: 'home', id: 'top' },
  { key: 'train', id: 'programs' },
  { key: 'map', id: 'location' },
];

export function MobileBottomNav({
  route,
  trackOpen,
  onNavigate,
  onOpenBooking,
  onOpenTrack,
}: MobileBottomNavProps) {
  const [sectionKey, setSectionKey] = useState<ScrollSectionKey>('home');
  const scrollLockUntilRef = useRef<number>(0);

  useEffect(() => {
    if (route !== '/') return;

    let rafId = 0;

    const updateActiveSection = () => {
      if (Date.now() < scrollLockUntilRef.current) return;

      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      if (scrollY + window.innerHeight >= docHeight - 48) {
        setSectionKey('map');
        return;
      }

      const anchorOffset = window.innerHeight * 0.34;
      let current: ScrollSectionKey = 'home';

      for (const sec of SECTION_MAP) {
        const el = document.getElementById(sec.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + scrollY;
        if (scrollY + anchorOffset >= top) {
          current = sec.key;
        }
      }

      setSectionKey((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateActiveSection();
      });
    };

    updateActiveSection();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [route]);

  const currentTab: WebNavKey = trackOpen ? 'track' : route === '/book' ? 'book' : sectionKey;

  const handleTap = (key: WebNavKey) => {
    if (key === 'track') {
      onOpenTrack();
      return;
    }
    if (key === 'book') {
      onOpenBooking();
      return;
    }

    scrollLockUntilRef.current = Date.now() + 800;
    setSectionKey(key);

    if (route !== '/') {
      onNavigate('/', key === 'home' ? undefined : key === 'train' ? 'programs' : 'location');
      return;
    }

    const targetId = key === 'home' ? 'top' : key === 'train' ? 'programs' : 'location';
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (targetId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const items: Array<{ key: WebNavKey; label: string; Icon: typeof Home }> = [
    { key: 'home', label: 'Home', Icon: Home },
    { key: 'book', label: 'Book', Icon: CalendarClock },
    { key: 'train', label: 'Train', Icon: Dumbbell },
    { key: 'track', label: 'Track', Icon: Search },
    { key: 'map', label: 'Map', Icon: MapPin },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-3 inset-x-0 z-40 px-4 pointer-events-none"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="pointer-events-auto mx-auto flex w-full max-w-[356px] items-center justify-between rounded-full border border-white/[0.1] bg-[#0e0f12]/95 p-1.5 backdrop-blur-xl shadow-[0_14px_34px_rgba(0,0,0,0.65)]">
        {items.map(({ key, label, Icon }) => {
          const active = currentTab === key;
          return (
            <button
              key={key}
              type="button"
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              onClick={() => handleTap(key)}
              className={`relative h-11 rounded-full inline-flex items-center justify-center select-none cursor-pointer transition-[padding,background-color,color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] ${
                active
                  ? 'bg-[#24262b] text-[#ffffff] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'bg-transparent text-[#7c7f87] hover:text-[#d4d5d8] px-3'
              }`}
            >
              <Icon
                className="w-[18px] h-[18px] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                strokeWidth={1.65}
              />
              <span
                aria-hidden={!active}
                className={`grid transition-[grid-template-columns,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active ? 'grid-cols-[1fr] opacity-100 ml-2' : 'grid-cols-[0fr] opacity-0 ml-0'
                }`}
              >
                <span className="overflow-hidden whitespace-nowrap text-[13px] font-medium tracking-[-0.01em] leading-none">
                  {label}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
