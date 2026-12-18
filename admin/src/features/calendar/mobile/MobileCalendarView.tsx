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
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
} from '@shared';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { buildTelUrl, hapticTap } from '../../../lib/native';
import type { CalendarData } from '../useCalendarData';

const WEEKDAYS_SHORT = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

interface MobileCalendarViewProps {
  data: CalendarData;
  onOpenInSlots: (dateStr: string) => void;
}

export function MobileCalendarView({ data, onOpenInSlots }: MobileCalendarViewProps) {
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
    <div className="space-y-4">
      {/* Compact Month Card */}
      <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">{monthLabel}</h2>
            <p className="font-mono-num text-[11px] text-[#85858b]">
              {monthSummary.matches} matches · {monthSummary.hours}h ·{' '}
              {formatINR(monthSummary.revenue)}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#141415] p-0.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#a1a1a6] active:bg-white/[0.08] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.7} />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="h-7 rounded-md px-2 text-[11px] font-medium text-[#ededed] active:bg-white/[0.08] cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#a1a1a6] active:bg-white/[0.08] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.7} />
            </button>
          </div>
        </div>

        {/* 7-Col Weekday Header */}
        <div className="grid grid-cols-7 text-center">
          {WEEKDAYS_SHORT.map((wd, idx) => (
            <span
              key={`${wd}-${idx}`}
              className="font-mono-num text-[10px] uppercase text-[#74767e] py-1"
            >
              {wd}
            </span>
          ))}
        </div>

        {/* Compact Mobile Day Cells */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const isSelected = cell.dateStr === selectedDate;
            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => selectDate(cell.dateStr)}
                className={`relative h-12 rounded-lg border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  !cell.inMonth ? 'opacity-35' : ''
                } ${
                  isSelected
                    ? 'border-[#2bb673] bg-[#2bb673]/18 text-white'
                    : cell.isToday
                      ? 'border-white/[0.2] bg-[#232428] text-white'
                      : 'border-white/[0.05] bg-[#141415] text-[#c4c5cc]'
                }`}
              >
                <span className="font-mono-num text-xs font-medium leading-none">
                  {cell.dayNum}
                </span>

                {/* Status Indicator Dots */}
                <div className="flex items-center gap-0.5 h-1.5">
                  {cell.confirmedCount > 0 && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2bb673]" />
                  )}
                  {cell.pendingCount > 0 && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#d99b38]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Agenda */}
      <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] overflow-hidden">
        <div className="p-3.5 border-b border-white/[0.06] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {formatDisplayDate(selectedCell.dateStr)}
            </p>
            <p className="font-mono-num text-[11px] text-[#85858b]">
              {selectedCell.bookings.length}{' '}
              {selectedCell.bookings.length === 1 ? 'match' : 'matches'} ·{' '}
              {selectedCell.bookedHours}h · {formatINR(selectedCell.totalAmount)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenInSlots(selectedCell.dateStr)}
            className="h-8 shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#ededed] active:bg-white px-2.5 text-[11px] font-medium text-[#141415] cursor-pointer"
          >
            <CalendarClock className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span>30m Grid</span>
            <ArrowRight className="w-3 h-3" strokeWidth={1.7} />
          </button>
        </div>

        {selectedCell.bookings.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#85858b]">
            No matches scheduled on this date. Tap <strong className="text-[#ededed]">30m Grid</strong> to add a walk-in.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {selectedCell.bookings.map((b) => {
              const balance = Math.max(0, b.total_amount - b.paid_amount);
              return (
                <div key={b.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono-num text-xs font-medium text-[#4cc38a]">
                        {formatMinuteRange(getBookingStartMinute(b), getBookingDurationMinutes(b))}{' '}
                        <span className="text-[#85858b]">
                          ({formatDurationLabel(getBookingDurationMinutes(b))})
                        </span>
                      </p>
                      <p className="text-sm font-medium text-white truncate mt-0.5">
                        {b.team_name?.trim()
                          ? `${b.team_name.trim()} · ${b.customer_name}`
                          : b.customer_name}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#85858b] truncate">
                        {getPitchName(b)} · {b.booking_code}
                      </p>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <StatusBadge status={b.status} />
                      <p
                        className={`font-mono-num text-[11px] ${
                          balance === 0 ? 'text-[#4cc38a]' : 'text-[#d99b38]'
                        }`}
                      >
                        {balance === 0 ? 'Paid' : `Due ${formatINR(balance)}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {b.status === 'pending' && (
                      <button
                        type="button"
                        disabled={approvingId === b.id}
                        onClick={() => handleQuickApprove(b.id)}
                        className="h-8 inline-flex items-center gap-1 rounded-lg bg-[#2bb673] px-3 text-xs font-medium text-[#141415] cursor-pointer"
                      >
                        {approvingId === b.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" strokeWidth={2} />
                        )}
                        <span>Approve</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openConfirmWhatsApp(b)}
                      className="flex-1 h-8 inline-flex items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-[#141415] text-xs text-[#ededed] cursor-pointer"
                    >
                      <span>WhatsApp</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                    </button>
                    <a
                      href={buildTelUrl(b.customer_phone)}
                      onClick={() => hapticTap()}
                      className="h-8 inline-flex items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-[#141415] px-3 text-xs text-[#a1a1a6]"
                    >
                      <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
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
  );
}
