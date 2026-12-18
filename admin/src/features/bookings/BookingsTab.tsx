import { useMemo, useState } from 'react';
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
import { useViewport } from '../../hooks/useViewport';
import { useDialog } from '../../components/ui/DialogProvider';
import { hapticTap, openExternalUrl } from '../../lib/native';
import { recordBookingPayment, updateBookingStatus } from '../../services/adminService';
import { PaymentModal } from './PaymentModal';
import { DesktopBookingsView } from './desktop/DesktopBookingsView';
import { MobileBookingsView } from './mobile/MobileBookingsView';

export type BookingFilterKey = 'pending' | 'today' | 'upcoming' | 'all';

export interface BookingTabCounts {
  pending: number;
  today: number;
  upcoming: number;
  all: number;
}

interface BookingsTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  bookings: Booking[];
  onRefresh: () => Promise<void>;
}

export function BookingsTab({ venue, pitches, bookings, onRefresh }: BookingsTabProps) {
  const { isDesktop } = useViewport();
  const { toast } = useDialog();
  const todayStr = getIstNow().dateStr;
  const [filter, setFilter] = useState<BookingFilterKey>('pending');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [payModalBooking, setPayModalBooking] = useState<Booking | null>(null);

  const pitchNameMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of pitches) m.set(p.id, p.name);
    return m;
  }, [pitches]);

  const getPitchName = (b: Booking) =>
    b.pitches?.name || pitchNameMap.get(b.pitch_id) || 'Main Turf';

  const counts: BookingTabCounts = useMemo(() => {
    let pending = 0;
    let today = 0;
    let upcoming = 0;
    for (const b of bookings) {
      if (b.status === 'pending') pending++;
      if (b.booking_date === todayStr) today++;
      if (b.booking_date >= todayStr && b.status !== 'cancelled' && b.status !== 'no_show') {
        upcoming++;
      }
    }
    return { pending, today, upcoming, all: bookings.length };
  }, [bookings, todayStr]);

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
      toast({
        message: err instanceof Error ? err.message : 'Failed to update booking',
        tone: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleWhatsAppConfirm = (b: Booking) => {
    hapticTap();
    openExternalUrl(
      buildWhatsAppUrl(
        b.customer_phone,
        buildAdminConfirmWhatsAppMessage(venue, b, getPitchName(b))
      )
    );
  };

  const handleWhatsAppReminder = (b: Booking) => {
    hapticTap();
    openExternalUrl(
      buildWhatsAppUrl(
        b.customer_phone,
        buildAdminReminderWhatsAppMessage(venue, b, getPitchName(b))
      )
    );
  };

  const sharedProps = {
    filter,
    query,
    counts,
    filtered,
    busyId,
    getPitchName,
    onFilterChange: setFilter,
    onQueryChange: setQuery,
    onStatusChange: handleStatusChange,
    onOpenPayment: (b: Booking) => {
      hapticTap();
      setPayModalBooking(b);
    },
    onWhatsAppConfirm: handleWhatsAppConfirm,
    onWhatsAppReminder: handleWhatsAppReminder,
  };

  return (
    <>
      {isDesktop ? (
        <DesktopBookingsView {...sharedProps} />
      ) : (
        <MobileBookingsView {...sharedProps} />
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
              toast({
                message: err instanceof Error ? err.message : 'Could not update payment',
                tone: 'error',
              });
            } finally {
              setBusyId(null);
            }
          }}
        />
      )}
    </>
  );
}
