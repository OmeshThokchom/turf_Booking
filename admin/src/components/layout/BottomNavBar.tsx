import { BarChart3, CalendarClock, ClipboardList, Settings } from 'lucide-react';
import { hapticTap } from '../../lib/native';

export type AdminTabKey = 'bookings' | 'slots' | 'revenue' | 'settings';

interface BottomNavBarProps {
  activeTab: AdminTabKey;
  pendingCount: number;
  onSelectTab: (tab: AdminTabKey) => void;
}

export function BottomNavBar({ activeTab, pendingCount, onSelectTab }: BottomNavBarProps) {
  const items = [
    { key: 'bookings' as const, label: 'Bookings', Icon: ClipboardList, badge: pendingCount },
    { key: 'slots' as const, label: 'Slots', Icon: CalendarClock, badge: 0 },
    { key: 'revenue' as const, label: 'Revenue', Icon: BarChart3, badge: 0 },
    { key: 'settings' as const, label: 'Settings', Icon: Settings, badge: 0 },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#09140f]/95 backdrop-blur-xl safe-bottom">
      <div className="mx-auto grid max-w-3xl grid-cols-4 px-2 pt-2 pb-1">
        {items.map(({ key, label, Icon, badge }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                hapticTap();
                onSelectTab(key);
              }}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition cursor-pointer ${
                active ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {badge > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-zinc-950">
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
