import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Loader2, Phone, Plus } from 'lucide-react';
import {
  addDaysToDateStr,
  buildAdminConfirmWhatsAppMessage,
  buildWhatsAppUrl,
  formatDisplayDate,
  formatDurationLabel,
  formatHour,
  formatINR,
  formatMinuteRange,
  formatShortDay,
  getBookingDurationMinutes,
  getBookingStartMinute,
  getIstNow,
  type Booking,
  type Pitch,
  type VenueSettings,
} from '@shared';
import type { AdminTabKey } from '../../components/layout/BottomNavBar';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { hapticTap, openExternalUrl } from '../../lib/native';
import { updateBookingStatus } from '../../services/adminService';

interface DashboardTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  bookings: Booking[];
  onNavigate: (tab: AdminTabKey) => void;
  onRefresh: () => Promise<void>;
}

export function DashboardTab({
  venue,
  pitches,
  bookings,
  onNavigate,
  onRefresh,
}: DashboardTabProps) {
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
    () => activeBookings.filter((b) => b.booking_date === istNow.dateStr),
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
      return { dateStr, label: weekday.slice(0, 2), day, hours, isToday: dateStr === istNow.dateStr };
    });
    const maxHours = Math.max(1, ...counts.map((c) => c.hours));
    return { counts, maxHours };
  }, [activeBookings, istNow.dateStr]);

  const isArenaOpen = istNow.hour >= venue.open_hour && istNow.hour < venue.close_hour;
  const isFloodlightsOn = isArenaOpen && istNow.hour >= venue.floodlight_start_hour;

  const handleQuickApprove = async (bookingId: string) => {
    hapticTap(true);
    setApprovingId(bookingId);
    try {
      await updateBookingStatus(bookingId, 'confirmed');
      await onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not approve booking');
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Arena Day Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#19191b] p-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#a1a1a6]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${isArenaOpen ? 'bg-[#2bb673]' : 'bg-[#85858b]'}`}
            />
            <span>
              {isArenaOpen
                ? isFloodlightsOn
                  ? 'Open · Floodlights active'
                  : 'Open · Daytime session'
                : 'Closed'}
            </span>
          </div>
          <h2 className="mt-1 text-lg font-medium text-[#ededed]">
            {formatDisplayDate(istNow.dateStr)}
          </h2>
          <p className="font-mono-num text-xs text-[#85858b] mt-0.5">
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
          className="h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#ededed] hover:bg-white px-3.5 text-xs font-medium text-[#141415] transition-colors duration-150 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          <span>New walk-in</span>
        </button>
      </div>

      {/* 4 Pure-Number KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('revenue')}
          className="text-left rounded-xl border border-white/[0.08] bg-[#19191b] hover:bg-[#1f1f22] p-4 transition-colors duration-150 cursor-pointer"
        >
          <p className="text-xs text-[#85858b]">Today collected</p>
          <p className="mt-2 font-mono-num text-2xl font-medium text-[#ededed]">
            {formatINR(todayStats.collected)}
          </p>
          <p className="mt-1 font-mono-num text-xs text-[#85858b]">
            of {formatINR(todayStats.bookedTotal)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('slots')}
          className="text-left rounded-xl border border-white/[0.08] bg-[#19191b] hover:bg-[#1f1f22] p-4 transition-colors duration-150 cursor-pointer"
        >
          <p className="text-xs text-[#85858b]">Today bookings</p>
          <p className="mt-2 font-mono-num text-2xl font-medium text-[#ededed]">
            {todayStats.count}
          </p>
          <p className="mt-1 font-mono-num text-xs text-[#85858b]">
            {todayStats.bookedHours} hrs booked
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('bookings')}
          className="text-left rounded-xl border border-white/[0.08] bg-[#19191b] hover:bg-[#1f1f22] p-4 transition-colors duration-150 cursor-pointer"
        >
          <p className="text-xs text-[#85858b]">Pending review</p>
          <p className="mt-2 font-mono-num text-2xl font-medium text-[#ededed]">
            {pendingBookings.length}
          </p>
          <p
            className={`mt-1 text-xs ${
              pendingBookings.length > 0 ? 'text-[#d99b38]' : 'text-[#4cc38a]'
            }`}
          >
            {pendingBookings.length > 0 ? 'Needs approval' : 'All verified'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('slots')}
          className="text-left rounded-xl border border-white/[0.08] bg-[#19191b] hover:bg-[#1f1f22] p-4 transition-colors duration-150 cursor-pointer"
        >
          <p className="text-xs text-[#85858b]">Today occupancy</p>
          <p className="mt-2 font-mono-num text-2xl font-medium text-[#ededed]">
            {todayStats.occupancyPct}%
          </p>
          <p className="mt-1 font-mono-num text-xs text-[#85858b]">
            {todayStats.bookedHours} / {todayStats.totalDailyHours} hrs
          </p>
        </button>
      </div>

      {/* Main Split: Next Kickoff + 7-Day Utilization */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#19191b] p-4 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#a1a1a6]">Next kickoff</p>
            {nextKickoff && <StatusBadge status={nextKickoff.status} />}
          </div>

          {!nextKickoff ? (
            <div className="py-6 text-center">
              <p className="text-sm text-[#a1a1a6]">No upcoming matches scheduled</p>
              <p className="text-xs text-[#85858b] mt-1">
                Slots booked online or at the counter appear here automatically.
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
                  {nextKickoff.pitches?.name || pitchNameMap.get(nextKickoff.pitch_id) || 'Main Turf'}{' '}
                  · <span className="font-mono-num">{nextKickoff.booking_code}</span> ·{' '}
                  <span className="font-mono-num">
                    Due {formatINR(Math.max(0, nextKickoff.total_amount - nextKickoff.paid_amount))}
                  </span>
                </p>
              </div>

              <div className="flex gap-2 pt-2 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    const pName =
                      nextKickoff.pitches?.name ||
                      pitchNameMap.get(nextKickoff.pitch_id) ||
                      'Main Turf';
                    openExternalUrl(
                      buildWhatsAppUrl(
                        nextKickoff.customer_phone,
                        buildAdminConfirmWhatsAppMessage(venue, nextKickoff, pName)
                      )
                    );
                  }}
                  className="flex-1 h-8 inline-flex items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-[#141415] hover:bg-[#232325] text-xs font-medium text-[#ededed] transition-colors duration-150 cursor-pointer"
                >
                  <span>WhatsApp</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                </button>
                <a
                  href={`tel:${nextKickoff.customer_phone}`}
                  className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#141415] hover:bg-[#232325] px-3 text-xs text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150"
                >
                  <Phone className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                  <span>Call</span>
                </a>
              </div>
            </>
          )}
        </div>

        {/* 7-Day Hours Booked Chart */}
        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#19191b] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-medium text-[#a1a1a6]">Booked hours (7 days)</p>
            <span className="font-mono-num text-xs text-[#85858b]">
              {Number(last7Days.counts.reduce((acc, d) => acc + d.hours, 0).toFixed(1))} hrs
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
            {last7Days.counts.map((d) => {
              const heightPct = d.hours === 0 ? 6 : Math.max(16, Math.round((d.hours / last7Days.maxHours) * 100));
              return (
                <div key={d.dateStr} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="font-mono-num text-[10px] text-[#85858b]">
                    {d.hours > 0 ? d.hours : ''}
                  </span>
                  <div className="w-full flex items-end justify-center h-16">
                    <div
                      className={`w-full max-w-[20px] rounded-t ${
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
      </div>

      {/* Pending Approvals Queue */}
      <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-[#a1a1a6]">Pending approvals</p>
          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className="inline-flex items-center gap-1 text-xs text-[#a1a1a6] hover:text-[#ededed] cursor-pointer"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>

        {pendingBookings.length === 0 ? (
          <p className="text-xs text-[#85858b] py-2">No pending requests right now.</p>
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
                  <p className="font-mono-num text-xs text-[#85858b]">
                    {formatDisplayDate(b.booking_date)} ·{' '}
                    {formatMinuteRange(getBookingStartMinute(b), getBookingDurationMinutes(b))} ·{' '}
                    {formatINR(b.total_amount)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={approvingId === b.id}
                  onClick={() => handleQuickApprove(b.id)}
                  className="h-8 shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-3 text-xs font-medium text-[#141415] transition-colors duration-150 cursor-pointer"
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

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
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
            className="h-10 rounded-lg border border-white/[0.08] bg-[#19191b] hover:bg-[#232325] px-3 text-xs font-medium text-[#ededed] flex items-center justify-between transition-colors duration-150 cursor-pointer"
          >
            <span>{item.label}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
          </button>
        ))}
      </div>
    </div>
  );
}
