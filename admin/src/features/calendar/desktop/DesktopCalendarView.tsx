import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Phone,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteOfDay,
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
} from '@shared';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { buildTelUrl } from '../../../lib/native';
import type { CalendarData } from '../useCalendarData';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface DesktopCalendarViewProps {
  data: CalendarData;
  onOpenInSlots: (dateStr: string) => void;
}

export function DesktopCalendarView({ data, onOpenInSlots }: DesktopCalendarViewProps) {
  const {
    monthLabel,
    cells,
    monthSummary,
    selectedDate,
    selectedCell,
    approvingId,
    getPitchName,
    goPrevMonth,
    goNextMonth,
    goToday,
    selectDate,
    handleQuickApprove,
    openConfirmWhatsApp,
  } = data;

  return (
    <div className="space-y-5">
      {/* Top Executive Month Controls & Summary Bar */}
      <div className="admin-glass flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.09] bg-[#16171a] px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#111214] p-0.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#a1a1a6] hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.7} />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="h-7 rounded-md px-2.5 text-xs font-medium text-[#d4d5dc] hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#a1a1a6] hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.7} />
            </button>
          </div>

          <h2 className="text-base font-semibold tracking-[-0.01em] text-white">{monthLabel}</h2>

          <div className="hidden xl:flex items-center gap-3 pl-3 ml-1 border-l border-white/[0.08] text-[11px] text-[#85858b]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#2bb673]" />
              Confirmed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#d99b38]" />
              Pending
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#74767e]" />
              Completed
            </span>
          </div>
        </div>

        {/* Monthly Aggregate KPIs */}
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[#74767e]">Matches</span>
            <span className="font-mono-num font-medium text-white">{monthSummary.matches}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#74767e]">Hours</span>
            <span className="font-mono-num font-medium text-white">{monthSummary.hours}h</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#74767e]">Billed</span>
            <span className="font-mono-num font-medium text-[#4cc38a]">
              {formatINR(monthSummary.revenue)}
            </span>
          </div>
          {monthSummary.pending > 0 && (
            <span className="rounded-full border border-[#d99b38]/30 bg-[#d99b38]/12 px-2.5 py-0.5 font-mono-num text-[11px] text-[#eab354]">
              {monthSummary.pending} pending
            </span>
          )}
        </div>
      </div>

      {/* Main 12-Col Calendar + Day Agenda Split */}
      <div className="grid grid-cols-12 gap-5 items-start">
        {/* LEFT 8 COLS: 7-Column Month Grid */}
        <div className="admin-glass col-span-8 rounded-xl border border-white/[0.09] bg-[#16171a] overflow-hidden">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 border-b border-white/[0.08] bg-[#121316]">
            {WEEKDAYS.map((wd, idx) => (
              <div
                key={wd}
                className={`py-2.5 px-3 font-mono-num text-[10.5px] uppercase tracking-wider ${
                  idx >= 5 ? 'text-[#a1a1a6]' : 'text-[#74767e]'
                }`}
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Calendar Day Cells */}
          <div className="grid grid-cols-7 divide-x divide-y divide-white/[0.06]">
            {cells.map((cell) => {
              const isSelected = cell.dateStr === selectedDate;
              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => selectDate(cell.dateStr)}
                  className={`group relative min-h-[106px] p-2 text-left flex flex-col gap-1.5 transition-colors cursor-pointer ${
                    !cell.inMonth ? 'bg-[#111214]/70 opacity-45 hover:opacity-80' : 'bg-[#16171a]'
                  } ${
                    isSelected
                      ? 'bg-[#1d2320] ring-1 ring-inset ring-[#2bb673]'
                      : 'hover:bg-white/[0.03]'
                  }`}
                >
                  {/* Day Number + Hours Tag */}
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span
                      className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1 font-mono-num text-xs font-medium ${
                        cell.isToday
                          ? 'bg-[#2bb673] text-[#111214] font-semibold'
                          : isSelected
                            ? 'text-white font-semibold'
                            : 'text-[#c4c5cc]'
                      }`}
                    >
                      {cell.dayNum}
                    </span>

                    {cell.bookedHours > 0 && (
                      <span className="font-mono-num text-[10px] text-[#7c7e86]">
                        {cell.bookedHours}h
                      </span>
                    )}
                  </div>

                  {/* Match Pills (max 2 visible + overflow count) */}
                  <div className="w-full space-y-1 flex-1">
                    {cell.bookings.slice(0, 2).map((b) => {
                      const pillStyle =
                        b.status === 'pending'
                          ? 'border-[#d99b38]/35 bg-[#d99b38]/12 text-[#f0be67]'
                          : b.status === 'completed'
                            ? 'border-white/[0.08] bg-white/[0.05] text-[#9fa1aa]'
                            : 'border-[#2bb673]/30 bg-[#2bb673]/12 text-[#64d49b]';

                      return (
                        <div
                          key={b.id}
                          className={`truncate rounded-md border px-1.5 py-0.5 text-[10px] leading-tight ${pillStyle}`}
                        >
                          <span className="font-mono-num">
                            {formatMinuteOfDay(getBookingStartMinute(b)).replace(':00 ', '')}
                          </span>{' '}
                          <span>{b.team_name?.trim() || b.customer_name}</span>
                        </div>
                      );
                    })}

                    {cell.bookings.length > 2 && (
                      <p className="font-mono-num text-[10px] text-[#85858b] pl-1">
                        +{cell.bookings.length - 2} more
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT 4 COLS: Sticky Selected Day Agenda Panel */}
        <div className="admin-glass col-span-4 sticky top-[76px] rounded-xl border border-white/[0.09] bg-[#16171a] overflow-hidden">
          <div className="p-4 border-b border-white/[0.07] space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#4cc38a]">
                  {selectedCell.isToday ? 'Today · Selected Day' : 'Selected Day'}
                </p>
                <h3 className="text-base font-semibold text-white mt-0.5">
                  {formatDisplayDate(selectedCell.dateStr)}
                </h3>
                <p className="font-mono-num text-xs text-[#85858b] mt-0.5">
                  {selectedCell.bookings.length}{' '}
                  {selectedCell.bookings.length === 1 ? 'match' : 'matches'} ·{' '}
                  {selectedCell.bookedHours} hrs · {formatINR(selectedCell.totalAmount)}
                </p>
              </div>

              {selectedCell.pendingDues > 0 && (
                <span className="shrink-0 rounded-lg border border-[#d99b38]/30 bg-[#d99b38]/10 px-2 py-1 font-mono-num text-[11px] text-[#eab354]">
                  Due {formatINR(selectedCell.pendingDues)}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenInSlots(selectedCell.dateStr)}
              className="flex w-full h-9 items-center justify-center gap-1.5 rounded-lg bg-[#ededed] hover:bg-white text-xs font-medium text-[#111214] transition-colors cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span>Open 30-min Slot Board for this day</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
            </button>
          </div>

          <div className="max-h-[calc(100vh-280px)] overflow-y-auto admin-desktop-scroll">
            {selectedCell.bookings.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-xs font-medium text-[#a1a1a6]">Wide open pitch</p>
                <p className="text-[11px] text-[#74767e] mt-1">
                  No matches booked on this date yet. Open the Slot Board to add a walk-in or block
                  slots.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {selectedCell.bookings.map((b) => {
                  const balance = Math.max(0, b.total_amount - b.paid_amount);
                  return (
                    <div key={b.id} className="p-4 space-y-2.5 hover:bg-white/[0.02] transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono-num text-xs font-semibold text-[#4cc38a]">
                            {formatMinuteRange(
                              getBookingStartMinute(b),
                              getBookingDurationMinutes(b)
                            )}{' '}
                            <span className="font-normal text-[#74767e]">
                              ({formatDurationLabel(getBookingDurationMinutes(b))})
                            </span>
                          </p>
                          <p className="text-sm font-medium text-white truncate mt-0.5">
                            {b.team_name?.trim()
                              ? `${b.team_name.trim()} · ${b.customer_name}`
                              : b.customer_name}
                          </p>
                          <p className="font-mono-num text-[11px] text-[#74767e] mt-0.5 truncate">
                            {getPitchName(b)} · {b.booking_code}
                          </p>
                        </div>

                        <div className="text-right shrink-0 space-y-1">
                          <StatusBadge status={b.status} />
                          <p className="font-mono-num text-xs text-[#ededed]">
                            {formatINR(b.total_amount)}
                          </p>
                          <p
                            className={`font-mono-num text-[10.5px] ${
                              balance === 0 ? 'text-[#4cc38a]' : 'text-[#eab354]'
                            }`}
                          >
                            {balance === 0 ? 'Paid' : `Due ${formatINR(balance)}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1">
                        {b.status === 'pending' && (
                          <button
                            type="button"
                            disabled={approvingId === b.id}
                            onClick={() => handleQuickApprove(b.id)}
                            className="h-7 inline-flex items-center gap-1 rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-2.5 text-[11px] font-medium text-[#111214] transition-colors cursor-pointer"
                          >
                            {approvingId === b.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Check className="w-3 h-3" strokeWidth={2} />
                            )}
                            <span>Approve</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openConfirmWhatsApp(b)}
                          className="h-7 inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#121316] hover:bg-[#22242a] px-2.5 text-[11px] text-[#d4d5dc] transition-colors cursor-pointer"
                        >
                          <span>WhatsApp</span>
                          <ArrowUpRight className="w-3 h-3 text-[#85858b]" strokeWidth={1.6} />
                        </button>

                        <a
                          href={buildTelUrl(b.customer_phone)}
                          className="h-7 inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#121316] hover:bg-[#22242a] px-2.5 text-[11px] text-[#a1a1a6] hover:text-white transition-colors"
                        >
                          <Phone className="w-3 h-3" strokeWidth={1.6} />
                          <span>Call</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
