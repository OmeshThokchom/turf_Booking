import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  buildAdminConfirmWhatsAppMessage,
  buildAdminReminderWhatsAppMessage,
  buildWhatsAppUrl,
  getIstNow,
  type Booking,
  type BookingStatus,
  type Pitch,
  type VenueSettings,
} from '@shared';
import { hapticTap, openExternalUrl } from '../../lib/native';
import { recordBookingPayment, updateBookingStatus } from '../../services/adminService';
import { BookingCard } from './BookingCard';
import { PaymentModal } from './PaymentModal';

interface BookingsTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  bookings: Booking[];
  onRefresh: () => Promise<void>;
}

type FilterKey = 'pending' | 'today' | 'upcoming' | 'all';

export function BookingsTab({ venue, pitches, bookings, onRefresh }: BookingsTabProps) {
  const todayStr = getIstNow().dateStr;
  const [filter, setFilter] = useState<FilterKey>('pending');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [payModalBooking, setPayModalBooking] = useState<Booking | null>(null);

  const pitchNameMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of pitches) m.set(p.id, p.name);
    return m;
  }, [pitches]);

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'pending').length,
    [bookings]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filter === 'pending' && b.status !== 'pending') return false;
      if (filter === 'today' && b.booking_date !== todayStr) return false;
      if (
        filter === 'upcoming' &&
        (b.booking_date < todayStr || b.status === 'cancelled' || b.status === 'no_show')
      ) {
        return false;
      }
      if (q) {
        const hay = `${b.booking_code} ${b.team_name || ''} ${b.customer_name} ${b.customer_phone} ${b.upi_utr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, filter, query, todayStr]);

  const handleStatusChange = async (booking: Booking, nextStatus: BookingStatus) => {
    hapticTap(true);
    setBusyId(booking.id);
    try {
      await updateBookingStatus(booking.id, nextStatus);
      await onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update booking');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search team, player, phone, or ID"
            className="w-full h-10 rounded-lg border border-white/[0.08] bg-[#19191b] pl-9 pr-3 text-sm text-[#ededed] placeholder:text-[#85858b] focus:border-white/[0.24] focus:outline-none"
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
                  setFilter(tab.key);
                }}
                className={`shrink-0 h-8 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'border-[#ededed] bg-[#ededed] text-[#141415]'
                    : 'border-white/[0.08] bg-[#19191b] text-[#a1a1a6] hover:text-[#ededed]'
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
          {filtered.map((b) => {
            const pitchName = b.pitches?.name || pitchNameMap.get(b.pitch_id) || 'Main Turf';
            return (
              <BookingCard
                key={b.id}
                booking={b}
                pitchName={pitchName}
                busy={busyId === b.id}
                onStatusChange={(status) => handleStatusChange(b, status)}
                onOpenPayment={() => {
                  hapticTap();
                  setPayModalBooking(b);
                }}
                onWhatsAppConfirm={() => {
                  hapticTap();
                  openExternalUrl(
                    buildWhatsAppUrl(
                      b.customer_phone,
                      buildAdminConfirmWhatsAppMessage(venue, b, pitchName)
                    )
                  );
                }}
                onWhatsAppReminder={() => {
                  hapticTap();
                  openExternalUrl(
                    buildWhatsAppUrl(
                      b.customer_phone,
                      buildAdminReminderWhatsAppMessage(venue, b, pitchName)
                    )
                  );
                }}
              />
            );
          })}
        </div>
      )}

      {payModalBooking && (
        <PaymentModal
          booking={payModalBooking}
          busy={busyId === payModalBooking.id}
          onClose={() => setPayModalBooking(null)}
          onSave={async ({ paidAmount, paymentMethod, upiUtr }) => {
            setBusyId(payModalBooking.id);
            try {
              await recordBookingPayment({
                booking: payModalBooking,
                paidAmount,
                paymentMethod,
                upiUtr,
              });
              setPayModalBooking(null);
              await onRefresh();
            } catch (err) {
              alert(err instanceof Error ? err.message : 'Could not update payment');
            } finally {
              setBusyId(null);
            }
          }}
        />
      )}
    </div>
  );
}
