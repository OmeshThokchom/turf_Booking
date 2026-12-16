import { useMemo, useState } from 'react';
import {
  addDaysToDateStr,
  formatDisplayDate,
  formatINR,
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
  getIstNow,
  type Booking,
} from '@shared';

interface RevenueTabProps {
  bookings: Booking[];
}

type RangeKey = 'today' | 'week' | 'month' | 'all';

export function RevenueTab({ bookings }: RevenueTabProps) {
  const today = getIstNow().dateStr;
  const [range, setRange] = useState<RangeKey>('today');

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

  const metrics = useMemo(() => {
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

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2">
        {(
          [
            { key: 'today', label: 'Today' },
            { key: 'week', label: '7 days' },
            { key: 'month', label: 'Month' },
            { key: 'all', label: 'All' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setRange(item.key)}
            className={`h-8 rounded-lg border text-xs font-medium transition-colors duration-150 cursor-pointer ${
              range === item.key
                ? 'border-[#ededed] bg-[#ededed] text-[#141415]'
                : 'border-white/[0.08] bg-[#19191b] text-[#a1a1a6]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Pure number stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-4">
          <p className="text-xs text-[#85858b]">Collected</p>
          <p className="mt-2 font-mono-num text-2xl font-medium text-[#ededed]">
            {formatINR(metrics.totalCollected)}
          </p>
          <p className="mt-1 font-mono-num text-xs text-[#4cc38a]">
            {collectedShare}% of {formatINR(metrics.totalBooked)}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-4">
          <p className="text-xs text-[#85858b]">Pending dues</p>
          <p className="mt-2 font-mono-num text-2xl font-medium text-[#ededed]">
            {formatINR(metrics.pendingDues)}
          </p>
          <p className="mt-1 text-xs text-[#d99b38]">
            {pendingDuesList.length} open balance
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-4">
          <p className="text-xs text-[#85858b]">UPI & mixed</p>
          <p className="mt-2 font-mono-num text-2xl font-medium text-[#ededed]">
            {formatINR(metrics.upiCollected)}
          </p>
          <p className="mt-1 text-xs text-[#85858b]">Direct UPI</p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-4">
          <p className="text-xs text-[#85858b]">Cash</p>
          <p className="mt-2 font-mono-num text-2xl font-medium text-[#ededed]">
            {formatINR(metrics.cashCollected)}
          </p>
          <p className="mt-1 font-mono-num text-xs text-[#85858b]">
            {metrics.count} bookings · {metrics.totalHours} hrs
          </p>
        </div>
      </div>

      {/* Collection split bar */}
      {metrics.totalBooked > 0 && (
        <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-4">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-[#a1a1a6]">Collection progress</span>
            <span className="font-mono-num text-[#ededed]">{collectedShare}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#232325]">
            <div
              className="h-full bg-[#2bb673]"
              style={{ width: `${Math.min(100, collectedShare)}%` }}
            />
          </div>
        </div>
      )}

      {/* Pending collections list */}
      <div className="space-y-2">
        <h3 className="text-xs font-medium text-[#85858b]">Pending collections</h3>
        {pendingDuesList.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#19191b]/50 p-6 text-center text-xs text-[#85858b]">
            No pending dues for this period.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#19191b]">
            {pendingDuesList.map((b) => (
              <div key={b.id} className="flex items-center justify-between px-4 py-3 text-xs">
                <div>
                  <p className="font-medium text-[#ededed]">
                    {b.team_name?.trim()
                      ? `${b.team_name.trim()} · ${b.customer_name}`
                      : b.customer_name}
                  </p>
                  <p className="font-mono-num text-[#85858b] mt-0.5">
                    {formatDisplayDate(b.booking_date)} ·{' '}
                    {formatMinuteRange(getBookingStartMinute(b), getBookingDurationMinutes(b))}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono-num font-medium text-[#d99b38]">
                    Due {formatINR(b.total_amount - b.paid_amount)}
                  </p>
                  <p className="font-mono-num text-[#85858b] mt-0.5">
                    Paid {formatINR(b.paid_amount)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
