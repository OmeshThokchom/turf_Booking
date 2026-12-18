import {
  formatDisplayDate,
  formatINR,
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
  type Booking,
} from '@shared';
import type { RevenueMetrics, RevenueRangeKey } from '../RevenueTab';

interface DesktopRevenueViewProps {
  range: RevenueRangeKey;
  metrics: RevenueMetrics;
  pendingDuesList: Booking[];
  collectedShare: number;
  onRangeChange: (range: RevenueRangeKey) => void;
}

export function DesktopRevenueView({
  range,
  metrics,
  pendingDuesList,
  collectedShare,
  onRangeChange,
}: DesktopRevenueViewProps) {
  const upiPct =
    metrics.totalCollected > 0
      ? Math.round((metrics.upiCollected / metrics.totalCollected) * 100)
      : 0;
  const cashPct = metrics.totalCollected > 0 ? Math.max(0, 100 - upiPct) : 0;
  const avgTicket = metrics.count > 0 ? Math.round(metrics.totalBooked / metrics.count) : 0;

  return (
    <div className="space-y-6">
      {/* Range Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="admin-glass-subtle inline-flex items-center gap-1 rounded-xl border border-white/[0.09] bg-[#16171a] p-1">
          {(
            [
              { key: 'today', label: 'Today' },
              { key: 'week', label: 'Last 7 days' },
              { key: 'month', label: 'This month' },
              { key: 'all', label: 'All time' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onRangeChange(item.key)}
              className={`h-8 rounded-lg px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                range === item.key
                  ? 'bg-[#ededed] text-[#111214]'
                  : 'text-[#8e9098] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <p className="font-mono-num text-xs text-[#74767e]">
          {metrics.count} bookings · {metrics.totalHours} hrs · Avg {formatINR(avgTicket)}/match
        </p>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] p-5">
          <p className="text-xs text-[#85858b]">Total collected</p>
          <p className="mt-2 font-mono-num text-3xl font-semibold text-white">
            {formatINR(metrics.totalCollected)}
          </p>
          <p className="mt-1.5 font-mono-num text-xs text-[#4cc38a]">
            {collectedShare}% of {formatINR(metrics.totalBooked)}
          </p>
        </div>

        <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] p-5">
          <p className="text-xs text-[#85858b]">Pending dues</p>
          <p className="mt-2 font-mono-num text-3xl font-semibold text-white">
            {formatINR(metrics.pendingDues)}
          </p>
          <p className="mt-1.5 text-xs text-[#eab354]">
            {pendingDuesList.length} open {pendingDuesList.length === 1 ? 'balance' : 'balances'}
          </p>
        </div>

        <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] p-5">
          <p className="text-xs text-[#85858b]">UPI &amp; mixed</p>
          <p className="mt-2 font-mono-num text-3xl font-semibold text-white">
            {formatINR(metrics.upiCollected)}
          </p>
          <p className="mt-1.5 font-mono-num text-xs text-[#85858b]">{upiPct}% of collected</p>
        </div>

        <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] p-5">
          <p className="text-xs text-[#85858b]">Cash at counter</p>
          <p className="mt-2 font-mono-num text-3xl font-semibold text-white">
            {formatINR(metrics.cashCollected)}
          </p>
          <p className="mt-1.5 font-mono-num text-xs text-[#85858b]">{cashPct}% of collected</p>
        </div>
      </div>

      {/* 12-Col Analytics Split */}
      <div className="grid grid-cols-12 gap-5 items-start">
        {/* Left 5 Cols: Collection Health & Payment Channel Breakdown */}
        <div className="col-span-5 space-y-4">
          <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-[#e4e4e7]">Collection rate</span>
                <span className="font-mono-num text-[#4cc38a]">{collectedShare}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#24262b]">
                <div
                  className="h-full rounded-full bg-[#2bb673]"
                  style={{ width: `${Math.min(100, collectedShare)}%` }}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.06] space-y-3">
              <p className="text-xs font-medium text-[#e4e4e7]">Payment channels</p>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#a1a1a6]">Cash at turf</span>
                  <span className="font-mono-num text-[#ededed]">
                    {formatINR(metrics.cashCollected)} ({cashPct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#24262b]">
                  <div className="h-full bg-[#ededed]" style={{ width: `${cashPct}%` }} />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#a1a1a6]">UPI &amp; mixed</span>
                  <span className="font-mono-num text-[#ededed]">
                    {formatINR(metrics.upiCollected)} ({upiPct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#24262b]">
                  <div className="h-full bg-[#2bb673]" style={{ width: `${upiPct}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Pending Collections Table */}
        <div className="admin-glass col-span-7 rounded-xl border border-white/[0.09] bg-[#16171a] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.06]">
            <h2 className="text-sm font-medium text-[#e4e4e7]">Pending collections</h2>
            <span className="font-mono-num text-xs text-[#eab354]">
              {formatINR(metrics.pendingDues)} outstanding
            </span>
          </div>

          {pendingDuesList.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#74767e]">
              No outstanding balances for this period.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/[0.06] bg-[#121316] font-mono-num text-[10.5px] uppercase tracking-wider text-[#74767e]">
                  <th className="py-2.5 pl-5 pr-3 font-medium">Squad / Captain</th>
                  <th className="py-2.5 px-3 font-medium">Match Slot</th>
                  <th className="py-2.5 px-3 font-medium text-right">Paid</th>
                  <th className="py-2.5 pl-3 pr-5 font-medium text-right">Balance Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {pendingDuesList.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pl-5 pr-3">
                      <p className="font-medium text-[#ededed]">
                        {b.team_name?.trim()
                          ? `${b.team_name.trim()} · ${b.customer_name}`
                          : b.customer_name}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#74767e]">{b.booking_code}</p>
                    </td>
                    <td className="py-3 px-3 font-mono-num text-[#a1a1a6]">
                      {formatDisplayDate(b.booking_date)} ·{' '}
                      {formatMinuteRange(getBookingStartMinute(b), getBookingDurationMinutes(b))}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-[#85858b]">
                      {formatINR(b.paid_amount)}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono-num font-medium text-[#eab354]">
                      {formatINR(b.total_amount - b.paid_amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
