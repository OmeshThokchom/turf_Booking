import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDisplayDate, isWeekendDateStr } from '@shared';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

interface BookingCalendarProps {
  dateOptions: string[];
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  compact?: boolean;
}

function parseIsoParts(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y || 2026, month: (m || 1) - 1, day: d || 1 };
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function BookingCalendar({
  dateOptions,
  selectedDate,
  onSelectDate,
  compact = false,
}: BookingCalendarProps) {
  const allowedSet = useMemo(() => new Set(dateOptions), [dateOptions]);
  const firstDate = dateOptions[0] || selectedDate;
  const lastDate = dateOptions[dateOptions.length - 1] || selectedDate;

  const firstYM = useMemo(() => {
    const p = parseIsoParts(firstDate);
    return p.year * 12 + p.month;
  }, [firstDate]);

  // Allow browsing up to 12 months ahead even when the venue's booking window is shorter
  const maxBrowseYM = firstYM + 12;

  const [viewMonth, setViewMonth] = useState(() => {
    const p = parseIsoParts(selectedDate);
    return { year: p.year, month: p.month };
  });

  useEffect(() => {
    const p = parseIsoParts(selectedDate);
    setViewMonth({ year: p.year, month: p.month });
  }, [selectedDate]);

  const currentYM = viewMonth.year * 12 + viewMonth.month;
  const canPrev = currentYM > firstYM;
  const canNext = currentYM < maxBrowseYM;
  const atToday = selectedDate === firstDate && currentYM === firstYM;

  // Always pad to exactly 42 cells (6 rows x 7 columns) so height never shifts between months
  const cells = useMemo(() => {
    const firstWeekday = new Date(viewMonth.year, viewMonth.month, 1).getDay();
    const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();
    const grid: Array<{ dateStr: string; day: number } | null> = [];

    for (let i = 0; i < firstWeekday; i++) grid.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      grid.push({ dateStr: toIsoDate(viewMonth.year, viewMonth.month, d), day: d });
    }
    while (grid.length < 42) grid.push(null);
    return grid;
  }, [viewMonth.year, viewMonth.month]);

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => {
      const nextDate = new Date(prev.year, prev.month + delta, 1);
      return { year: nextDate.getFullYear(), month: nextDate.getMonth() };
    });
  };

  const jumpToToday = () => {
    const p = parseIsoParts(firstDate);
    setViewMonth({ year: p.year, month: p.month });
    onSelectDate(firstDate);
  };

  const isSelectedWeekend = isWeekendDateStr(selectedDate);
  const monthHasBookableDays = useMemo(
    () => cells.some((c) => c !== null && allowedSet.has(c.dateStr)),
    [cells, allowedSet]
  );
  const openThroughLabel = formatDisplayDate(lastDate).replace(/, \d{4}$/, '');

  return (
    <div
      className={`hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] ${
        compact ? 'p-2.5' : 'p-3'
      }`}
    >
      {/* Fixed-Height Month Header (never wraps or shifts width) */}
      <div className="flex h-7 items-center justify-between gap-2 mb-2">
        <p className="font-wc-serif text-sm font-semibold text-[#221f1b] truncate">
          {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
        </p>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={atToday}
            onClick={jumpToToday}
            className="h-6 hud-cut-sm hud-outline hud-border-ink-soft bg-[#f8f4ea] px-2.5 font-wc-mono text-[10px] font-medium text-[#5c5347] hover:text-[#221f1b] disabled:opacity-40 cursor-pointer disabled:cursor-default transition-opacity"
          >
            Today
          </button>
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="inline-flex h-7 w-7 items-center justify-center hud-cut-sm hud-outline hud-border-ink-soft bg-[#f8f4ea] text-[#221f1b] hover:bg-[#e8e0ce] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            disabled={!canNext}
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="inline-flex h-7 w-7 items-center justify-center hud-cut-sm hud-outline hud-border-ink-soft bg-[#f8f4ea] text-[#221f1b] hover:bg-[#e8e0ce] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-center font-wc-mono text-[10px] font-medium text-[#7a7062] py-0.5"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Fixed 6x7 Calendar Grid (42 cells — locked height across all months) */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          const cellHeight = compact ? 'h-8 text-[12px]' : 'h-9 text-[12.5px]';
          if (!cell) {
            return <div key={`empty-${idx}`} className={cellHeight} aria-hidden="true" />;
          }

          const selectable = allowedSet.has(cell.dateStr);
          const active = cell.dateStr === selectedDate;
          const isToday = cell.dateStr === firstDate;
          const weekend = isWeekendDateStr(cell.dateStr);

          return (
            <button
              key={cell.dateStr}
              type="button"
              disabled={!selectable}
              onClick={() => onSelectDate(cell.dateStr)}
              className={`relative flex flex-col items-center justify-center hud-cell font-wc-mono transition-colors ${cellHeight} ${
                active
                  ? 'bg-[#221f1b] text-[#f4efe2] font-semibold'
                  : selectable
                  ? isToday
                    ? 'hud-frame hud-border-forest bg-[#2b6b49]/[0.10] text-[#221f1b] font-semibold hover:bg-[#2b6b49]/[0.18] cursor-pointer'
                    : 'hud-frame hud-border-ink-soft bg-[#f8f4ea] text-[#221f1b] hover:bg-[#eae2cf] cursor-pointer'
                  : 'text-[#b5aa98] opacity-45 cursor-not-allowed'
              }`}
            >
              <span>{cell.day}</span>
              {selectable && (isToday || weekend) && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-1 h-1 w-1 rotate-45 ${
                    active
                      ? isToday
                        ? 'bg-[#2be08c]'
                        : 'bg-[#f4efe2]/65'
                      : isToday
                      ? 'bg-[#2b6b49]'
                      : 'bg-[#a6631f]/70'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Fixed-Height Footer Bar (zero layout jump between months or weekend/weekday) */}
      <div className="mt-2 flex h-6 items-center justify-between gap-2 border-t border-[#221f1b]/10 pt-1.5 text-[10.5px] text-[#6d6356]">
        <span className="truncate">
          Open through{' '}
          <strong className="font-wc-mono font-medium text-[#221f1b]">{openThroughLabel}</strong>
        </span>

        {!monthHasBookableDays ? (
          <button
            type="button"
            onClick={() => {
              const p = parseIsoParts(firstDate);
              setViewMonth({ year: p.year, month: p.month });
            }}
            className="shrink-0 font-medium text-[#2b6b49] hover:underline cursor-pointer"
          >
            Jump back
          </button>
        ) : (
          <span
            className={`shrink-0 font-wc-mono transition-opacity ${
              isSelectedWeekend ? 'text-[#a6631f] opacity-100' : 'text-[#7a7062] opacity-80'
            }`}
          >
            {isSelectedWeekend ? 'Weekend rate' : 'Weekday rate'}
          </span>
        )}
      </div>
    </div>
  );
}
