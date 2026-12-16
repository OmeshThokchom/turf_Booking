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
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-medium text-[#a1a3a8]">Match date</p>
        {isWeekend && (
          <span className="text-xs text-[#d99b38]">Weekend pricing applies</span>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {dateOptions.map((dateStr, idx) => {
          const { weekday, day, month } = formatShortDay(dateStr);
          const active = dateStr === selectedDate;
          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDate(dateStr)}
              className={`flex min-w-[68px] flex-col items-center rounded-lg border px-3 py-2 transition-colors duration-150 shrink-0 cursor-pointer ${
                active
                  ? 'border-[#ededee] bg-[#ededee] text-[#111214]'
                  : 'border-white/[0.08] bg-[#17181b] text-[#a1a3a8] hover:bg-[#202226] hover:text-[#ededee]'
              }`}
            >
              <span className={`text-[11px] ${active ? 'text-[#111214]/70' : 'text-[#7c7f87]'}`}>
                {idx === 0 ? 'Today' : idx === 1 ? 'Tmrw' : weekday}
              </span>
              <span className="font-mono-num text-base font-medium leading-tight mt-0.5">
                {day}
              </span>
              <span className={`text-[11px] ${active ? 'text-[#111214]/70' : 'text-[#7c7f87]'}`}>
                {month}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
