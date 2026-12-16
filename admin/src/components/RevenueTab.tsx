import { useMemo, useState } from 'react';
import { Banknote, CalendarCheck2, Clock3, IndianRupee, Smartphone } from 'lucide-react';
import {
  addDaysToDateStr,
  formatDisplayDate,
  formatINR,
  formatSlotRange,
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
      const monthPrefix = today.slice(0, 7); // YYYY-MM
      return active.filter((b) => b.booking_date.startsWith(monthPrefix));
    }
    return active;
  }, [bookings, range, today]);

  const metrics = useMemo(() => {
    let totalBooked = 0;
    let totalCollected = 0;
    let upiCollected = 0;
    let cashCollected = 0;
    let totalHours = 0;

    for (const b of scoped) {
      totalBooked += b.total_amount;
      totalCollected += b.paid_amount;
      totalHours += b.duration_hours;
      if (b.payment_method === 'cash') {
        cashCollected += b.paid_amount;
      } else {
        upiCollected += b.paid_amount;
      }
    }

    return {
      count: scoped.length,
      totalBooked,
      totalCollected,
      pendingDues: Math.max(0, totalBooked - totalCollected),
      upiCollected,
      cashCollected,
      totalHours,
    };
  }, [scoped]);

  const pendingDuesList = useMemo(
    () => scoped.filter((b) => b.total_amount > b.paid_amount),
    [scoped]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2">
        {(
          [
            { key: 'today', label: 'Today' },
            { key: 'week', label: '7 Days' },
            { key: 'month', label: 'Month' },
            { key: 'all', label: 'All' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setRange(item.key)}
            className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
              range === item.key
                ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                : 'border-white/10 bg-zinc-900 text-zinc-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl border border-emerald-500/25 bg-emerald-950/30 p-4">
          <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold">
            <IndianRupee className="w-4 h-4" />
            <span>Collected</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white">
            {formatINR(metrics.totalCollected)}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Out of {formatINR(metrics.totalBooked)} booked
          </p>
        </div>

        <div className="rounded-3xl border border-amber-500/25 bg-amber-950/20 p-4">
          <div className="flex items-center gap-1.5 text-amber-300 text-xs font-semibold">
            <Clock3 className="w-4 h-4" />
            <span>Pending Dues</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-amber-200">
            {formatINR(metrics.pendingDues)}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            {pendingDuesList.length} booking(s) unpaid/partial
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-zinc-950/90 p-4">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-semibold">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>UPI / Mixed</span>
          </div>
          <p className="mt-1.5 font-display text-xl font-bold text-white">
            {formatINR(metrics.upiCollected)}
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-zinc-950/90 p-4">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-semibold">
            <Banknote className="w-4 h-4 text-emerald-400" />
            <span>Cash Only</span>
          </div>
          <p className="mt-1.5 font-display text-xl font-bold text-white">
            {formatINR(metrics.cashCollected)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-zinc-950/80 px-4 py-3 flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-2 text-zinc-300">
          <CalendarCheck2 className="w-4 h-4 text-emerald-400" />
          <span>Active Bookings: <strong>{metrics.count}</strong></span>
        </span>
        <span className="text-zinc-400">
          Total Turf Hours: <strong className="text-white">{metrics.totalHours} hrs</strong>
        </span>
      </div>

      {/* Pending Balances List */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Pending Collections
        </h3>
        {pendingDuesList.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-center text-xs text-zinc-500">
            Zero pending dues for this period.
          </div>
        ) : (
          pendingDuesList.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-zinc-950/90 px-4 py-3 text-xs"
            >
              <div>
                <p className="font-semibold text-white">{b.customer_name}</p>
                <p className="text-zinc-400">
                  {formatDisplayDate(b.booking_date)} · {formatSlotRange(b.start_hour, b.duration_hours)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-amber-300">
                  Due {formatINR(b.total_amount - b.paid_amount)}
                </p>
                <p className="text-[10px] text-zinc-500">Paid {formatINR(b.paid_amount)}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
