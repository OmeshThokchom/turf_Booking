import { ArrowRight, ArrowUpRight, Check, Loader2, Phone, Plus } from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatHour,
  formatINR,
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
  type Pitch,
  type VenueSettings,
} from '@shared';
import type { AdminTabKey } from '../../../components/layout/BottomNavBar';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { buildTelUrl, hapticTap } from '../../../lib/native';
import type { DashboardMetrics } from '../useDashboardMetrics';

interface MobileDashboardViewProps {
  venue: VenueSettings;
  pitches: Pitch[];
  metrics: DashboardMetrics;
  onNavigate: (tab: AdminTabKey) => void;
}

export function MobileDashboardView({
  venue,
  pitches,
  metrics,
  onNavigate,
}: MobileDashboardViewProps) {
  const {
    istNow,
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
    <div className="space-y-4">
      {/* Compact Today Strip + Walk-in CTA */}
      <div className="admin-glass flex items-center justify-between gap-3 rounded-xl border border-white/[0.09] bg-[#19191b] px-4 py-3.5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#ededed] truncate">
            {formatDisplayDate(istNow.dateStr)}
          </p>
          <p className="font-mono-num text-[11px] text-[#85858b] mt-0.5 truncate">
            {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)} · {pitches.length}{' '}
            {pitches.length === 1 ? 'pitch' : 'pitches'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onNavigate('slots');
          }}
          className="h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#ededed] active:bg-white px-3.5 text-xs font-medium text-[#141415] transition-colors cursor-pointer shrink-0 active:scale-[0.97]"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.8} />
          <span>Walk-in</span>
        </button>
      </div>

      {/* 2x2 Pure-Number KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            hapticTap();
            onNavigate('revenue');
          }}
          className="admin-glass text-left rounded-xl border border-white/[0.09] bg-[#19191b] active:bg-[#232325] p-3.5 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-[#85858b]">Today collected</p>
          <p className="mt-1.5 font-mono-num text-xl font-medium text-[#ededed]">
            {formatINR(todayStats.collected)}
          </p>
          <p className="mt-1 font-mono-num text-[11px] text-[#85858b]">
            of {formatINR(todayStats.bookedTotal)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onNavigate('slots');
          }}
          className="admin-glass text-left rounded-xl border border-white/[0.09] bg-[#19191b] active:bg-[#232325] p-3.5 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-[#85858b]">Today bookings</p>
          <p className="mt-1.5 font-mono-num text-xl font-medium text-[#ededed]">
            {todayStats.count}
          </p>
          <p className="mt-1 font-mono-num text-[11px] text-[#85858b]">
            {todayStats.bookedHours} hrs booked
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onNavigate('bookings');
          }}
          className="admin-glass text-left rounded-xl border border-white/[0.09] bg-[#19191b] active:bg-[#232325] p-3.5 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-[#85858b]">Pending review</p>
          <p className="mt-1.5 font-mono-num text-xl font-medium text-[#ededed]">
            {pendingBookings.length}
          </p>
          <p
            className={`mt-1 text-[11px] ${
              pendingBookings.length > 0 ? 'text-[#d99b38]' : 'text-[#4cc38a]'
            }`}
          >
            {pendingBookings.length > 0 ? 'Needs approval' : 'All verified'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onNavigate('slots');
          }}
          className="admin-glass text-left rounded-xl border border-white/[0.09] bg-[#19191b] active:bg-[#232325] p-3.5 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-[#85858b]">Today occupancy</p>
          <p className="mt-1.5 font-mono-num text-xl font-medium text-[#ededed]">
            {todayStats.occupancyPct}%
          </p>
          <p className="mt-1 font-mono-num text-[11px] text-[#85858b]">
            {todayStats.bookedHours} / {todayStats.totalDailyHours} hrs
          </p>
        </button>
      </div>

      {/* Next Kickoff Card */}
      <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-[#a1a1a6]">Next kickoff</p>
          {nextKickoff && <StatusBadge status={nextKickoff.status} />}
        </div>

        {!nextKickoff ? (
          <div className="py-5 text-center">
            <p className="text-sm text-[#a1a1a6]">No upcoming matches scheduled</p>
            <p className="text-xs text-[#85858b] mt-1">
              Website bookings and walk-ins appear here automatically.
            </p>
          </div>
        ) : (
          <>
            <div>
              <p className="text-base font-medium text-[#ededed]">
                {nextKickoff.team_name?.trim()
                  ? `${nextKickoff.team_name.trim()} · ${nextKickoff.customer_name}`
                  : nextKickoff.customer_name}
              </p>
              <p className="font-mono-num text-sm text-[#2bb673] mt-1">
                {formatDisplayDate(nextKickoff.booking_date)} ·{' '}
                {formatMinuteRange(
                  getBookingStartMinute(nextKickoff),
                  getBookingDurationMinutes(nextKickoff)
                )}{' '}
                ({formatDurationLabel(getBookingDurationMinutes(nextKickoff))})
              </p>
              <p className="text-xs text-[#85858b] mt-1">
                {getPitchName(nextKickoff)} ·{' '}
                <span className="font-mono-num">{nextKickoff.booking_code}</span> ·{' '}
                <span className="font-mono-num">
                  Due {formatINR(Math.max(0, nextKickoff.total_amount - nextKickoff.paid_amount))}
                </span>
              </p>
            </div>

            <div className="flex gap-2 pt-2 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => openConfirmWhatsApp(nextKickoff)}
                className="flex-1 h-9 inline-flex items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-[#141415] active:bg-[#232325] text-xs font-medium text-[#ededed] transition-colors cursor-pointer"
              >
                <span>WhatsApp</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
              </button>
              <a
                href={buildTelUrl(nextKickoff.customer_phone)}
                onClick={() => hapticTap()}
                className="h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#141415] active:bg-[#232325] px-3.5 text-xs text-[#a1a1a6]"
              >
                <Phone className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                <span>Call</span>
              </a>
            </div>
          </>
        )}
      </div>

      {/* Pending Approvals Queue */}
      <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-[#a1a1a6]">Pending approvals</p>
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onNavigate('bookings');
            }}
            className="inline-flex items-center gap-1 text-xs text-[#a1a1a6] cursor-pointer"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>

        {pendingBookings.length === 0 ? (
          <p className="text-xs text-[#85858b] py-1">No pending requests right now.</p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {pendingBookings.slice(0, 3).map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#ededed] truncate">
                    {b.team_name?.trim()
                      ? `${b.team_name.trim()} · ${b.customer_name}`
                      : b.customer_name}
                  </p>
                  <p className="font-mono-num text-xs text-[#85858b] truncate">
                    {formatDisplayDate(b.booking_date)} ·{' '}
                    {formatMinuteRange(getBookingStartMinute(b), getBookingDurationMinutes(b))} ·{' '}
                    {formatINR(b.total_amount)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={approvingId === b.id}
                  onClick={() => handleQuickApprove(b.id)}
                  className="h-8 shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#2bb673] active:bg-[#34c780] px-3 text-xs font-medium text-[#141415] transition-colors cursor-pointer"
                >
                  {approvingId === b.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
                  ) : (
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )}
                  <span>Approve</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 7-Day Hours Booked Chart */}
      <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-medium text-[#a1a1a6]">Booked hours (7 days)</p>
          <span className="font-mono-num text-xs text-[#85858b]">{last7Days.totalHours} hrs</span>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-24 pt-1">
          {last7Days.counts.map((d) => {
            const heightPct =
              d.hours === 0 ? 6 : Math.max(16, Math.round((d.hours / last7Days.maxHours) * 100));
            return (
              <div key={d.dateStr} className="flex flex-col items-center gap-1 h-full justify-end">
                <span className="font-mono-num text-[10px] text-[#85858b]">
                  {d.hours > 0 ? d.hours : ''}
                </span>
                <div className="w-full flex items-end justify-center h-14">
                  <div
                    className={`w-full max-w-[18px] rounded-t ${
                      d.isToday ? 'bg-[#2bb673]' : 'bg-[#2b2b2e]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={`font-mono-num text-[10px] ${
                    d.isToday ? 'text-[#ededed]' : 'text-[#85858b]'
                  }`}
                >
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            { label: 'Slot board', tab: 'slots' as const },
            { label: 'All bookings', tab: 'bookings' as const },
            { label: 'Revenue report', tab: 'revenue' as const },
            { label: 'UPI and rates', tab: 'settings' as const },
          ] as const
        ).map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              hapticTap();
              onNavigate(item.tab);
            }}
            className="admin-glass-subtle h-10 rounded-lg border border-white/[0.09] bg-[#19191b] active:bg-[#232325] px-3 text-xs font-medium text-[#ededed] flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>{item.label}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
          </button>
        ))}
      </div>
    </div>
  );
}
