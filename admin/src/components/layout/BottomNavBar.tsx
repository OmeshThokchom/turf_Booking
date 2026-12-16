import { BarChart3, CalendarClock, ClipboardList, Home, Settings } from 'lucide-react';
import { hapticTap } from '../../lib/native';

export type AdminTabKey = 'home' | 'bookings' | 'slots' | 'revenue' | 'settings';

interface BottomNavBarProps {
  activeTab: AdminTabKey;
  pendingCount: number;
  onSelectTab: (tab: AdminTabKey) => void;
}

export function BottomNavBar({ activeTab, pendingCount, onSelectTab }: BottomNavBarProps) {
  const items = [
    { key: 'home' as const, label: 'Home', Icon: Home, badge: 0 },
    { key: 'bookings' as const, label: 'Bookings', Icon: ClipboardList, badge: pendingCount },
    { key: 'slots' as const, label: 'Slots', Icon: CalendarClock, badge: 0 },
    { key: 'revenue' as const, label: 'Revenue', Icon: BarChart3, badge: 0 },
    { key: 'settings' as const, label: 'Settings', Icon: Settings, badge: 0 },
  ];

  return (
    <nav
      aria-label="Admin navigation"
      className="fixed bottom-3 inset-x-0 z-40 px-4 pointer-events-none"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="pointer-events-auto mx-auto flex w-full max-w-[368px] items-center justify-between rounded-full border border-white/[0.1] bg-[#0e0f12]/95 p-1.5 backdrop-blur-xl shadow-[0_14px_34px_rgba(0,0,0,0.65)]">
        {items.map(({ key, label, Icon, badge }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                hapticTap();
                onSelectTab(key);
              }}
              className={`relative h-11 rounded-full inline-flex items-center justify-center select-none cursor-pointer transition-[padding,background-color,color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] ${
                active
                  ? 'bg-[#24262b] text-[#ffffff] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'bg-transparent text-[#7c7f87] hover:text-[#d4d5d8] px-3'
              }`}
            >
              <span className="relative inline-flex items-center justify-center shrink-0">
                <Icon
                  className="w-[18px] h-[18px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  strokeWidth={1.65}
                />
                {badge > 0 && (
                  <span
                    className={`absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#d99b38] ring-2 ring-[#0e0f12] transition-all duration-200 ${
                      active ? 'opacity-0 scale-50' : 'opacity-100 scale-100'
                    }`}
                  />
                )}
              </span>

              <span
                aria-hidden={!active}
                className={`grid transition-[grid-template-columns,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active ? 'grid-cols-[1fr] opacity-100 ml-2' : 'grid-cols-[0fr] opacity-0 ml-0'
                }`}
              >
                <span className="overflow-hidden inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium tracking-[-0.01em] leading-none">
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
}
