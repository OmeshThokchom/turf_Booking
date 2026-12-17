import { useMemo, useState } from 'react';
import {
  addDaysToDateStr,
  buildAdminConfirmWhatsAppMessage,
  buildWhatsAppUrl,
  formatShortDay,
  getBookingDurationMinutes,
  getBookingStartMinute,
  getIstNow,
  type Booking,
  type Pitch,
  type VenueSettings,
} from '@shared';
import { hapticTap, openExternalUrl } from '../../lib/native';
import { useDialog } from '../../components/ui/DialogProvider';
import { updateBookingStatus } from '../../services/adminService';

export function useDashboardMetrics(
  venue: VenueSettings,
  pitches: Pitch[],
  bookings: Booking[],
  onRefresh: () => Promise<void>
) {
  const { toast } = useDialog();
  const istNow = useMemo(() => getIstNow(), []);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const pitchNameMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of pitches) m.set(p.id, p.name);
    return m;
  }, [pitches]);

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled' && b.status !== 'no_show'),
    [bookings]
  );

  const todayBookings = useMemo(
    () =>
      activeBookings
        .filter((b) => b.booking_date === istNow.dateStr)
        .sort((a, b) => getBookingStartMinute(a) - getBookingStartMinute(b)),
    [activeBookings, istNow.dateStr]
  );

  const pendingBookings = useMemo(
    () => bookings.filter((b) => b.status === 'pending'),
    [bookings]
  );

  const todayStats = useMemo(() => {
    let collected = 0;
    let bookedTotal = 0;
    let bookedMinutes = 0;
    for (const b of todayBookings) {
      collected += b.paid_amount;
      bookedTotal += b.total_amount;
      bookedMinutes += getBookingDurationMinutes(b);
    }
    const bookedHours = Number((bookedMinutes / 60).toFixed(1));
    const activePitchCount = Math.max(1, pitches.filter((p) => p.is_active).length);
    const totalDailyHours = Math.max(1, (venue.close_hour - venue.open_hour) * activePitchCount);
    const occupancyPct = Math.min(100, Math.round((bookedHours / totalDailyHours) * 100));

    return {
      collected,
      bookedTotal,
      pendingDues: Math.max(0, bookedTotal - collected),
      bookedHours,
      count: todayBookings.length,
      occupancyPct,
      totalDailyHours,
    };
  }, [todayBookings, pitches, venue.close_hour, venue.open_hour]);

  const nextKickoff = useMemo(() => {
    const upcoming = activeBookings
      .filter(
        (b) =>
          b.booking_date > istNow.dateStr ||
          (b.booking_date === istNow.dateStr &&
            getBookingStartMinute(b) + getBookingDurationMinutes(b) > istNow.totalMinutes)
      )
      .sort((a, b) => {
        if (a.booking_date !== b.booking_date) return a.booking_date.localeCompare(b.booking_date);
        return getBookingStartMinute(a) - getBookingStartMinute(b);
      });
    return upcoming[0] ?? null;
  }, [activeBookings, istNow.dateStr, istNow.totalMinutes]);

  const last7Days = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => addDaysToDateStr(istNow.dateStr, i - 6));
    const counts = days.map((dateStr) => {
      const mins = activeBookings
        .filter((b) => b.booking_date === dateStr)
        .reduce((acc, b) => acc + getBookingDurationMinutes(b), 0);
      const hours = Number((mins / 60).toFixed(1));
      const { weekday, day } = formatShortDay(dateStr);
      return {
        dateStr,
        label: weekday.slice(0, 2),
        day,
        hours,
        isToday: dateStr === istNow.dateStr,
      };
    });
    const maxHours = Math.max(1, ...counts.map((c) => c.hours));
    const totalHours = Number(counts.reduce((acc, d) => acc + d.hours, 0).toFixed(1));
    return { counts, maxHours, totalHours };
  }, [activeBookings, istNow.dateStr]);

  const isArenaOpen = istNow.hour >= venue.open_hour && istNow.hour < venue.close_hour;
  const isFloodlightsOn = isArenaOpen && istNow.hour >= venue.floodlight_start_hour;

  const getPitchName = (b: Booking) =>
    b.pitches?.name || pitchNameMap.get(b.pitch_id) || 'Main Turf';

  const handleQuickApprove = async (bookingId: string) => {
    hapticTap(true);
    setApprovingId(bookingId);
    try {
      await updateBookingStatus(bookingId, 'confirmed');
      await onRefresh();
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Could not approve booking',
        tone: 'error',
      });
    } finally {
      setApprovingId(null);
    }
  };

  const openConfirmWhatsApp = (booking: Booking) => {
    hapticTap();
    openExternalUrl(
      buildWhatsAppUrl(
        booking.customer_phone,
        buildAdminConfirmWhatsAppMessage(venue, booking, getPitchName(booking))
      )
    );
  };

  return {
    istNow,
    todayBookings,
    pendingBookings,
    todayStats,
    nextKickoff,
    last7Days,
    isArenaOpen,
    isFloodlightsOn,
    approvingId,
    getPitchName,
    handleQuickApprove,
    openConfirmWhatsApp,
  };
}

export type DashboardMetrics = ReturnType<typeof useDashboardMetrics>;
