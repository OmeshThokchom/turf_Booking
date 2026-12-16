import { Calendar } from 'lucide-react';
import { formatShortDay, isWeekendDateStr } from '@shared';

interface DateStripProps {
  dateOptions: string[];
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
}

export function DateStrip({ dateOptions, selectedDate, onSelectDate }: DateStripProps) {
  const isWeekend = isWeekendDateStr(selectedDate);

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Calendar className="w-4 h-4 text-emerald-400" />
          <span>Select Date</span>
        </div>
        {isWeekend && (
          <span className="rounded-full bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
            Weekend Rates Apply
          </span>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        {dateOptions.map((dateStr, idx) => {
          const { weekday, day, month } = formatShortDay(dateStr);
          const active = dateStr === selectedDate;
          const wknd = isWeekendDateStr(dateStr);
          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDate(dateStr)}
              className={`flex min-w-[74px] flex-col items-center rounded-2xl border px-3 py-2.5 transition shrink-0 cursor-pointer ${
                active
                  ? 'border-emerald-400 bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/25'
                  : 'border-white/10 bg-white/[0.03] text-zinc-200 hover:border-white/25 hover:bg-white/[0.06]'
              }`}
            >
              <span
                className={`text-[10px] font-semibold uppercase ${
                  active ? 'text-zinc-900' : wknd ? 'text-amber-300' : 'text-zinc-400'
                }`}
              >
                {idx === 0 ? 'Today' : idx === 1 ? 'Tmrw' : weekday}
              </span>
              <span className="font-display text-xl font-bold leading-tight">{day}</span>
              <span className={`text-[10px] ${active ? 'text-zinc-900/80' : 'text-zinc-400'}`}>
                {month}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
