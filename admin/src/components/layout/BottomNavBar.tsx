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
    <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.08] bg-[#0f0f10]/95 backdrop-blur-md safe-bottom">
      <div className="mx-auto grid max-w-4xl grid-cols-5 px-1 pt-2 pb-1">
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
              className={`relative flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 transition-colors duration-150 cursor-pointer ${
                active ? 'text-[#ededed]' : 'text-[#85858b] hover:text-[#a1a1a6]'
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" strokeWidth={1.5} />
                {badge > 0 && (
                  <span className="absolute -right-2 -top-1.5 h-2 w-2 rounded-full bg-[#d99b38]" />
                )}
              </div>
              <span className="text-[11px] font-medium">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
