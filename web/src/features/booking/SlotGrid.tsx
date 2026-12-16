import { Loader2 } from 'lucide-react';
import {
  formatDisplayDate,
  formatHour,
  formatINR,
  getHourlyPrice,
  type Pitch,
  type SlotReservation,
  type VenueSettings,
} from '@shared';

interface SlotGridProps {
  venue: VenueSettings;
  pitch: Pitch;
  selectedDate: string;
  hours: number[];
  selectedHours: number[];
  reservationByHour: Map<number, SlotReservation>;
  isSlotPast: (hour: number) => boolean;
  loading: boolean;
  onToggleHour: (hour: number) => void;
}

export function SlotGrid({
  venue,
  pitch,
  selectedDate,
  hours,
  selectedHours,
  reservationByHour,
  isSlotPast,
  loading,
  onToggleHour,
}: SlotGridProps) {
  return (
    <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#17181b] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
        <div>
          <h3 className="text-base font-medium text-[#ededee]">{pitch.name}</h3>
          <p className="text-xs text-[#7c7f87] mt-0.5">
            {formatDisplayDate(selectedDate)} · {pitch.size_label}
          </p>
        </div>
        {loading && <Loader2 className="w-4 h-4 animate-spin text-[#7c7f87]" strokeWidth={1.5} />}
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
        {hours.map((hour) => {
          const res = reservationByHour.get(hour);
          const past = isSlotPast(hour);
          const selected = selectedHours.includes(hour);
          const isNight = hour >= venue.floodlight_start_hour;
          const price = getHourlyPrice(pitch, selectedDate, hour, venue.floodlight_start_hour);
          const disabled = Boolean(res) || past;

          let rightLabel = formatINR(price);
          let dotClass = 'bg-[#2bb673]';
          let btnClass =
            'border-white/[0.08] bg-[#1c1e22] hover:border-white/[0.18] hover:bg-[#23252a] text-[#ededee] cursor-pointer';

          if (past) {
            rightLabel = 'Past';
            dotClass = 'bg-[#3e4047]';
            btnClass = 'border-white/[0.04] bg-[#141518] text-[#555860] cursor-not-allowed';
          } else if (res?.reservation_type === 'pending') {
            rightLabel = 'Held';
            dotClass = 'bg-[#d99b38]';
            btnClass = 'border-white/[0.06] bg-[#191a1d] text-[#a1a3a8] cursor-not-allowed';
          } else if (res?.reservation_type === 'confirmed' || res?.reservation_type === 'blocked') {
            rightLabel = res.reservation_type === 'blocked' ? 'Reserved' : 'Booked';
            dotClass = 'bg-[#555860]';
            btnClass = 'border-white/[0.04] bg-[#141518] text-[#6a6d75] cursor-not-allowed';
          } else if (selected) {
            dotClass = 'bg-[#111214]';
            btnClass =
              'border-[#2bb673] bg-[#2bb673] text-[#111214] cursor-pointer active:scale-[0.98]';
          }

          return (
            <button
              key={hour}
              type="button"
              disabled={disabled}
              onClick={() => onToggleHour(hour)}
              className={`flex flex-col justify-between rounded-lg border p-3 text-left transition-colors duration-150 ${btnClass}`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="font-mono-num text-[13px] font-medium">{formatHour(hour)}</span>
                <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotClass}`} />
              </div>
              <div className="mt-2.5 flex w-full items-center justify-between text-xs">
                <span
                  className={`font-mono-num ${
                    selected ? 'font-medium text-[#111214]' : disabled ? '' : 'text-[#ededee]'
                  }`}
                >
                  {rightLabel}
                </span>
                {!disabled && (
                  <span className={selected ? 'text-[#111214]/75' : 'text-[#7c7f87]'}>
                    {isNight ? 'Lights' : 'Day'}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
