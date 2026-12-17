import { Search } from 'lucide-react';
import type { Booking, BookingStatus } from '@shared';
import { hapticTap } from '../../../lib/native';
import { BookingCard } from '../BookingCard';
import type { BookingFilterKey } from '../BookingsTab';

interface MobileBookingsViewProps {
  filter: BookingFilterKey;
  query: string;
  pendingCount: number;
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
  pendingCount,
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
            className="w-full h-10 rounded-xl border border-white/[0.08] bg-[#19191b] pl-9 pr-3 text-sm text-[#ededed] placeholder:text-[#85858b] focus:border-white/[0.24] focus:outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              { key: 'pending', label: `Pending (${pendingCount})` },
              { key: 'today', label: 'Today' },
              { key: 'upcoming', label: 'Upcoming' },
              { key: 'all', label: 'All' },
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
                className={`shrink-0 h-8 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#ededed] bg-[#ededed] text-[#141415]'
                    : 'border-white/[0.08] bg-[#19191b] text-[#a1a1a6]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#19191b]/50 p-10 text-center">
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
