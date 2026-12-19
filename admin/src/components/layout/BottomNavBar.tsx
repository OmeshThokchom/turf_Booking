import { memo } from 'react';
import { BarChart3, CalendarClock, CalendarDays, ClipboardList, Home, Settings } from 'lucide-react';
import { hapticTap } from '../../lib/native';

export type AdminTabKey =
  | 'home'
  | 'bookings'
  | 'calendar'
  | 'slots'
  | 'addons'
  | 'revenue'
  | 'profile'
  | 'settings';

const NAV_ITEMS = [
  { key: 'home' as const, label: 'Home', Icon: Home },
  { key: 'bookings' as const, label: 'Bookings', Icon: ClipboardList },
  { key: 'calendar' as const, label: 'Calendar', Icon: CalendarDays },
  { key: 'slots' as const, label: 'Slots', Icon: CalendarClock },
  { key: 'revenue' as const, label: 'Revenue', Icon: BarChart3 },
  { key: 'settings' as const, label: 'Settings', Icon: Settings },
];

interface BottomNavBarProps {
  activeTab: AdminTabKey;
  pendingCount: number;
  onSelectTab: (tab: AdminTabKey) => void;
}

export const BottomNavBar = memo(function BottomNavBar({
  activeTab,
  pendingCount,
  onSelectTab,
}: BottomNavBarProps) {
  return (
    <nav
      aria-label="Admin navigation"
      className="fixed bottom-4 inset-x-0 z-40 px-3.5 pointer-events-none"
      style={{
        paddingBottom: 'env(safe-area-inset-bottom)',
        transform: 'translate3d(0, 0, 0)',
        contain: 'layout style',
      }}
    >
      <div className="pointer-events-auto mx-auto flex w-full max-w-[396px] items-center justify-between rounded-full border border-white/[0.11] bg-[#0e0f12]/95 p-1.5 backdrop-blur-md shadow-[0_16px_38px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.06)]">
        {NAV_ITEMS.map(({ key, label, Icon }) => {
          const active = activeTab === key;
          const badge = key === 'bookings' ? pendingCount : 0;
          return (
            <button
              key={key}
              type="button"
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                if (active) return;
                hapticTap();
                onSelectTab(key);
              }}
              className={`relative h-11 rounded-full inline-flex items-center justify-center select-none cursor-pointer transition-[padding,background-color,color,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.95] ${
                active
                  ? 'bg-[#24262c] text-[#ffffff] px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.09)]'
                  : 'bg-transparent text-[#7c7f87] hover:text-[#d4d5d8] px-2.5'
              }`}
            >
              <span className="relative inline-flex items-center justify-center shrink-0">
                <Icon className="w-[17px] h-[17px]" strokeWidth={1.65} />
                {badge > 0 && (
                  <span
                    className={`absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#d99b38] ring-2 ring-[#0e0f12] transition-opacity duration-150 ${
                      active ? 'opacity-0' : 'opacity-100'
                    }`}
                  />
                )}
              </span>

              <span
                aria-hidden={!active}
                className={`grid transition-[grid-template-columns,opacity,margin] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active ? 'grid-cols-[1fr] opacity-100 ml-1.5' : 'grid-cols-[0fr] opacity-0 ml-0'
                }`}
              >
                <span className="overflow-hidden inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium tracking-[-0.01em] leading-none">
                  <span>{label}</span>
                  {badge > 0 && (
                    <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#d99b38] px-1 font-mono-num text-[10px] font-medium text-[#111214]">
                      {badge}
                    </span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});
