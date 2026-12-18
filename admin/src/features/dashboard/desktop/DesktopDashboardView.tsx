import { ArrowRight, ArrowUpRight, Check, Clock, Loader2, Phone } from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
} from '@shared';
import type { AdminTabKey } from '../../../components/layout/BottomNavBar';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { buildTelUrl } from '../../../lib/native';
import type { DashboardMetrics } from '../useDashboardMetrics';

interface DesktopDashboardViewProps {
  metrics: DashboardMetrics;
  onNavigate: (tab: AdminTabKey) => void;
}

export function DesktopDashboardView({ metrics, onNavigate }: DesktopDashboardViewProps) {
  const {
    todayBookings,
    pendingBookings,
    todayStats,
    nextKickoff,
    last7Days,
    approvingId,
    getPitchName,
    handleQuickApprove,
    openConfirmWhatsApp,
  } = metrics;

  return (
    <div className="space-y-6">
      {/* 4 Executive KPI Tiles */}
      <div className="grid grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('revenue')}
          className="admin-glass group text-left rounded-xl border border-white/[0.09] bg-[#16171a] hover:border-white/[0.16] p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#85858b]">
            <span>Today collected</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <p className="mt-2.5 font-mono-num text-3xl font-semibold tracking-tight text-white">
            {formatINR(todayStats.collected)}
          </p>
          <p className="mt-1.5 font-mono-num text-xs text-[#85858b]">
            of {formatINR(todayStats.bookedTotal)} booked
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('slots')}
          className="admin-glass group text-left rounded-xl border border-white/[0.09] bg-[#16171a] hover:border-white/[0.16] p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#85858b]">
            <span>Today matches</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <p className="mt-2.5 font-mono-num text-3xl font-semibold tracking-tight text-white">
            {todayStats.count}
          </p>
          <p className="mt-1.5 font-mono-num text-xs text-[#85858b]">
            {todayStats.bookedHours} hrs allocated
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('bookings')}
          className="admin-glass group text-left rounded-xl border border-white/[0.09] bg-[#16171a] hover:border-white/[0.16] p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#85858b]">
            <span>Pending review</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <p className="mt-2.5 font-mono-num text-3xl font-semibold tracking-tight text-white">
            {pendingBookings.length}
          </p>
          <p
            className={`mt-1.5 text-xs font-medium ${
              pendingBookings.length > 0 ? 'text-[#eab354]' : 'text-[#4cc38a]'
            }`}
          >
            {pendingBookings.length > 0 ? 'Awaiting confirmation' : 'Queue clear'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('slots')}
          className="admin-glass group text-left rounded-xl border border-white/[0.09] bg-[#16171a] hover:border-white/[0.16] p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#85858b]">
            <span>Pitch occupancy</span>
            <span className="font-mono-num text-[#4cc38a]">{todayStats.occupancyPct}%</span>
          </div>
          <p className="mt-2.5 font-mono-num text-3xl font-semibold tracking-tight text-white">
            {todayStats.bookedHours}
            <span className="text-base font-normal text-[#74767e]">
              {' '}
              / {todayStats.totalDailyHours}h
            </span>
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#24262b]">
            <div
              className="h-full rounded-full bg-[#2bb673] transition-all duration-300"
              style={{ width: `${todayStats.occupancyPct}%` }}
            />
          </div>
        </button>
      </div>

      {/* Main 12-Col Operations Grid */}
      <div className="grid grid-cols-12 gap-5 items-start">
        {/* LEFT 7 COLS: Next Kickoff + Today's Match Schedule */}
        <div className="col-span-7 space-y-5">
          {/* Next Kickoff Spotlight */}
          <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] p-5">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#2bb673]" strokeWidth={1.6} />
                <h2 className="text-sm font-medium text-[#e4e4e7]">Next kickoff</h2>
              </div>
              {nextKickoff && <StatusBadge status={nextKickoff.status} />}
            </div>

            {!nextKickoff ? (
              <div className="py-8 text-center">
                <p className="text-sm text-[#a1a1a6]">No upcoming matches scheduled</p>
                <p className="text-xs text-[#74767e] mt-1">
                  Website bookings and walk-ins appear here in real time.
                </p>
              </div>
            ) : (
              <div className="pt-4 flex items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <p className="text-lg font-medium text-white truncate">
                    {nextKickoff.team_name?.trim()
                      ? `${nextKickoff.team_name.trim()} · ${nextKickoff.customer_name}`
                      : nextKickoff.customer_name}
                  </p>
                  <p className="font-mono-num text-sm text-[#4cc38a]">
                    {formatDisplayDate(nextKickoff.booking_date)} ·{' '}
                    {formatMinuteRange(
                      getBookingStartMinute(nextKickoff),
                      getBookingDurationMinutes(nextKickoff)
                    )}{' '}
                    ({formatDurationLabel(getBookingDurationMinutes(nextKickoff))})
                  </p>
                  <p className="text-xs text-[#85858b]">
                    {getPitchName(nextKickoff)} ·{' '}
                    <span className="font-mono-num text-[#b4b6be]">{nextKickoff.booking_code}</span>{' '}
                    ·{' '}
                    <span className="font-mono-num text-[#eab354]">
                      Due {formatINR(Math.max(0, nextKickoff.total_amount - nextKickoff.paid_amount))}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openConfirmWhatsApp(nextKickoff)}
                    className="h-9 inline-flex items-center gap-1.5 rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-3.5 text-xs font-medium text-[#111214] transition-colors cursor-pointer"
                  >
                    <span>WhatsApp</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.7} />
                  </button>
                  <a
                    href={buildTelUrl(nextKickoff.customer_phone)}
                    className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#1e2024] hover:bg-[#272a30] px-3 text-xs text-[#d4d5dc] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.6} />
                    <span className="font-mono-num">{nextKickoff.customer_phone}</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Today's Live Schedule Table */}
          <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.06]">
              <div>
                <h2 className="text-sm font-medium text-[#e4e4e7]">Today&apos;s match schedule</h2>
                <p className="text-xs text-[#74767e] mt-0.5">
                  {todayBookings.length} active {todayBookings.length === 1 ? 'session' : 'sessions'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('slots')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#a1a1a6] hover:text-white cursor-pointer"
              >
                <span>Open slot board</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
            </div>

            {todayBookings.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#74767e]">
                No matches booked for today yet. Add a walk-in from the Slot Board.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.05]">
                {todayBookings.map((b) => {
                  const balance = Math.max(0, b.total_amount - b.paid_amount);
                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-[134px] shrink-0">
                          <p className="font-mono-num text-xs font-medium text-[#ededed]">
                            {formatMinuteRange(getBookingStartMinute(b), getBookingDurationMinutes(b))}
                          </p>
                          <p className="font-mono-num text-[11px] text-[#74767e]">
                            {formatDurationLabel(getBookingDurationMinutes(b))}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#ededed] truncate">
                            {b.team_name?.trim()
                              ? `${b.team_name.trim()} · ${b.customer_name}`
                              : b.customer_name}
                          </p>
                          <p className="font-mono-num text-[11px] text-[#74767e] truncate">
                            {getPitchName(b)} · {b.booking_code}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <p className="font-mono-num text-xs font-medium text-[#ededed]">
                            {formatINR(b.total_amount)}
                          </p>
                          <p
                            className={`font-mono-num text-[11px] ${
                              balance === 0 ? 'text-[#4cc38a]' : 'text-[#eab354]'
                            }`}
                          >
                            {balance === 0 ? 'Paid' : `Due ${formatINR(balance)}`}
                          </p>
                        </div>
                        <StatusBadge status={b.status} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT 5 COLS: Pending Approvals + 7-Day Utilization */}
        <div className="col-span-5 space-y-5">
          {/* Pending Approvals Queue */}
          <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-medium text-[#e4e4e7]">Pending approvals</h2>
                {pendingBookings.length > 0 && (
                  <span className="rounded-full bg-[#d99b38]/15 px-2 py-0.5 font-mono-num text-[11px] text-[#eab354]">
                    {pendingBookings.length}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('bookings')}
                className="inline-flex items-center gap-1 text-xs text-[#a1a1a6] hover:text-white cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
            </div>

            {pendingBookings.length === 0 ? (
              <p className="text-xs text-[#74767e] py-3">
                All incoming booking requests have been reviewed.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {pendingBookings.slice(0, 5).map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#ededed] truncate">
                        {b.team_name?.trim()
                          ? `${b.team_name.trim()} · ${b.customer_name}`
                          : b.customer_name}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#85858b] mt-0.5 truncate">
                        {formatDisplayDate(b.booking_date)} ·{' '}
                        {formatMinuteRange(getBookingStartMinute(b), getBookingDurationMinutes(b))}{' '}
                        · {formatINR(b.total_amount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={approvingId === b.id}
                      onClick={() => handleQuickApprove(b.id)}
                      className="h-8 shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-3 text-xs font-medium text-[#111214] transition-colors cursor-pointer"
                    >
                      {approvingId === b.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.6} />
                      ) : (
                        <Check className="w-3.5 h-3.5" strokeWidth={1.8} />
                      )}
                      <span>Approve</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 7-Day Utilization Bar Chart */}
          <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-medium text-[#e4e4e7]">Booked hours (7 days)</h2>
              <span className="font-mono-num text-xs text-[#4cc38a]">
                {last7Days.totalHours} hrs total
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2.5 items-end h-36 pt-2">
              {last7Days.counts.map((d) => {
                const heightPct =
                  d.hours === 0
                    ? 6
                    : Math.max(16, Math.round((d.hours / last7Days.maxHours) * 100));
                return (
                  <div key={d.dateStr} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="font-mono-num text-[10px] text-[#85858b]">
                      {d.hours > 0 ? d.hours : ''}
                    </span>
                    <div className="w-full flex items-end justify-center h-24">
                      <div
                        className={`w-full max-w-[26px] rounded-t-md transition-all ${
                          d.isToday ? 'bg-[#2bb673]' : 'bg-[#2a2c32] hover:bg-[#3a3d46]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`font-mono-num text-[10.5px] ${
                        d.isToday ? 'text-white font-medium' : 'text-[#74767e]'
                      }`}
                    >
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
