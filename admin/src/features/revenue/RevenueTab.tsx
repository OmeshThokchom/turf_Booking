import { useMemo, useState } from 'react';
import {
  addDaysToDateStr,
  getBookingDurationMinutes,
  getIstNow,
  type Booking,
} from '@shared';
import { useViewport } from '../../hooks/useViewport';
import { DesktopRevenueView } from './desktop/DesktopRevenueView';
import { MobileRevenueView } from './mobile/MobileRevenueView';

export type RevenueRangeKey = 'today' | 'week' | 'month' | 'all';

export interface RevenueMetrics {
  count: number;
  totalBooked: number;
  totalCollected: number;
  pendingDues: number;
  upiCollected: number;
  cashCollected: number;
  totalHours: number;
}

interface RevenueTabProps {
  bookings: Booking[];
}

export function RevenueTab({ bookings }: RevenueTabProps) {
  const { isDesktop } = useViewport();
  const today = getIstNow().dateStr;
  const [range, setRange] = useState<RevenueRangeKey>('today');

  const scoped = useMemo(() => {
    const active = bookings.filter((b) => b.status !== 'cancelled' && b.status !== 'no_show');
    if (range === 'today') return active.filter((b) => b.booking_date === today);
    if (range === 'week') {
      const start = addDaysToDateStr(today, -6);
      return active.filter((b) => b.booking_date >= start && b.booking_date <= today);
    }
    if (range === 'month') {
      const monthPrefix = today.slice(0, 7);
      return active.filter((b) => b.booking_date.startsWith(monthPrefix));
    }
    return active;
  }, [bookings, range, today]);

  const metrics: RevenueMetrics = useMemo(() => {
    let totalBooked = 0;
    let totalCollected = 0;
    let upiCollected = 0;
    let cashCollected = 0;
    let totalMinutes = 0;

    for (const b of scoped) {
      totalBooked += b.total_amount;
      totalCollected += b.paid_amount;
      totalMinutes += getBookingDurationMinutes(b);
      if (b.payment_method === 'cash') cashCollected += b.paid_amount;
      else upiCollected += b.paid_amount;
    }

    return {
      count: scoped.length,
      totalBooked,
      totalCollected,
      pendingDues: Math.max(0, totalBooked - totalCollected),
      upiCollected,
      cashCollected,
      totalHours: Number((totalMinutes / 60).toFixed(1)),
    };
  }, [scoped]);

  const pendingDuesList = useMemo(
    () => scoped.filter((b) => b.total_amount > b.paid_amount),
    [scoped]
  );

  const collectedShare =
    metrics.totalBooked > 0
      ? Math.round((metrics.totalCollected / metrics.totalBooked) * 100)
      : 0;

  return isDesktop ? (
    <DesktopRevenueView
      range={range}
      metrics={metrics}
      pendingDuesList={pendingDuesList}
      collectedShare={collectedShare}
      onRangeChange={setRange}
    />
  ) : (
    <MobileRevenueView
      range={range}
      metrics={metrics}
      pendingDuesList={pendingDuesList}
      collectedShare={collectedShare}
      onRangeChange={setRange}
    />
  );
}
