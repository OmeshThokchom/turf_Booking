import { formatShortDay, isWeekendDateStr } from '@shared';

interface DateStripProps {
  dateOptions: string[];
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
}

export function DateStrip({ dateOptions, selectedDate, onSelectDate }: DateStripProps) {
  const isWeekend = isWeekendDateStr(selectedDate);

  return (
    <div>
      {isWeekend && (
        <div className="flex justify-end mb-2">
          <span className="font-wc-mono text-[11px] text-[#a6631f]">Weekend pricing applies</span>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {dateOptions.map((dateStr, idx) => {
          const { weekday, day, month } = formatShortDay(dateStr);
          const active = dateStr === selectedDate;
          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDate(dateStr)}
              className={`flex min-w-[66px] flex-col items-center rounded-xl border px-3 py-2 transition-colors duration-150 shrink-0 cursor-pointer ${
                active
                  ? 'border-[#221f1b] bg-[#221f1b] text-[#f4efe2] shadow-[0_4px_12px_rgba(34,31,27,0.14)]'
                  : 'border-[#221f1b]/14 bg-[#f4efe2] text-[#4c443a] hover:border-[#221f1b]/38 hover:text-[#221f1b]'
              }`}
            >
              <span className={`text-[10px] ${active ? 'text-[#f4efe2]/75' : 'text-[#7a7062]'}`}>
                {idx === 0 ? 'Today' : idx === 1 ? 'Tmrw' : weekday}
              </span>
              <span className="font-wc-mono text-base font-medium leading-tight mt-0.5">
                {day}
              </span>
              <span className={`text-[10px] ${active ? 'text-[#f4efe2]/75' : 'text-[#7a7062]'}`}>
                {month}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
