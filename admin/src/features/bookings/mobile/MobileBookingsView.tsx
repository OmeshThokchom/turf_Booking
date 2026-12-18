import { Search } from 'lucide-react';
import type { Booking, BookingStatus } from '@shared';
import { hapticTap } from '../../../lib/native';
import { BookingCard } from '../BookingCard';
import type { BookingFilterKey, BookingTabCounts } from '../BookingsTab';

interface MobileBookingsViewProps {
  filter: BookingFilterKey;
  query: string;
  counts: BookingTabCounts;
  filtered: Booking[];
  busyId: string | null;
  getPitchName: (booking: Booking) => string;
  onFilterChange: (filter: BookingFilterKey) => void;
  onQueryChange: (query: string) => void;
  onStatusChange: (booking: Booking, nextStatus: BookingStatus) => void;
  onOpenPayment: (booking: Booking) => void;
  onWhatsAppConfirm: (booking: Booking) => void;
  onWhatsAppReminder: (booking: Booking) => void;
}

export function MobileBookingsView({
  filter,
  query,
  counts,
  filtered,
  busyId,
  getPitchName,
  onFilterChange,
  onQueryChange,
  onStatusChange,
  onOpenPayment,
  onWhatsAppConfirm,
  onWhatsAppReminder,
}: MobileBookingsViewProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search team, player, phone, or ID"
            className="admin-glass-subtle w-full h-10 rounded-xl border border-white/[0.09] bg-[#19191b] pl-9 pr-3 text-sm text-[#ededed] placeholder:text-[#85858b] focus:border-white/[0.24] focus:outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              { key: 'pending', label: 'Pending', count: counts.pending },
              { key: 'today', label: 'Today', count: counts.today },
              { key: 'upcoming', label: 'Upcoming', count: counts.upcoming },
              { key: 'all', label: 'All', count: counts.all },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  hapticTap();
                  onFilterChange(tab.key);
                }}
                className={`shrink-0 h-8 inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#ededed] bg-[#ededed] text-[#141415]'
                    : 'admin-glass-subtle border-white/[0.09] bg-[#19191b] text-[#a1a1a6]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono-num text-[10.5px] rounded px-1.5 py-0.5 leading-none ${
                    active
                      ? 'bg-[#141415]/12 text-[#141415]'
                      : tab.key === 'pending' && tab.count > 0
                        ? 'bg-[#d99b38]/15 text-[#eab354]'
                        : 'bg-white/[0.06] text-[#85858b]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="admin-glass-subtle rounded-xl border border-dashed border-white/[0.1] bg-[#19191b]/50 p-10 text-center">
          <p className="text-sm font-medium text-[#a1a1a6]">No bookings in this view</p>
          <p className="text-xs text-[#85858b] mt-1">
            {filter === 'pending'
              ? 'New website bookings appear here in real time.'
              : 'Switch filters or add a walk-in from the Slots tab.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              pitchName={getPitchName(b)}
              busy={busyId === b.id}
              onStatusChange={(status) => onStatusChange(b, status)}
              onOpenPayment={() => onOpenPayment(b)}
              onWhatsAppConfirm={() => onWhatsAppConfirm(b)}
              onWhatsAppReminder={() => onWhatsAppReminder(b)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
