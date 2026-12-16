import { Loader2, Moon, Sun } from 'lucide-react';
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
    <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-white/[0.02] p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-white">{pitch.name}</h3>
          <p className="text-xs text-zinc-400">
            {formatDisplayDate(selectedDate)} · {pitch.size_label}
          </p>
        </div>
        {loading && <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {hours.map((hour) => {
          const res = reservationByHour.get(hour);
          const past = isSlotPast(hour);
          const selected = selectedHours.includes(hour);
          const isNight = hour >= venue.floodlight_start_hour;
          const price = getHourlyPrice(pitch, selectedDate, hour, venue.floodlight_start_hour);
          const disabled = Boolean(res) || past;

          let statusText = formatINR(price);
          let styleClass =
            'border-emerald-500/25 bg-emerald-950/20 hover:border-emerald-400 hover:bg-emerald-500/15 text-white cursor-pointer';

          if (past) {
            statusText = 'Elapsed';
            styleClass = 'border-white/5 bg-zinc-900/50 text-zinc-600 cursor-not-allowed';
          } else if (res?.reservation_type === 'pending') {
            statusText = 'On Hold';
            styleClass =
              'border-amber-500/30 bg-amber-950/25 text-amber-300/80 cursor-not-allowed';
          } else if (res?.reservation_type === 'confirmed') {
            statusText = 'Booked';
            styleClass = 'border-white/10 bg-zinc-900/90 text-zinc-500 cursor-not-allowed';
          } else if (res?.reservation_type === 'blocked') {
            statusText = res.block_reason ? 'Reserved' : 'Blocked';
            styleClass = 'border-white/10 bg-zinc-900/90 text-zinc-500 cursor-not-allowed';
          } else if (selected) {
            styleClass =
              'border-emerald-300 bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-500/25 cursor-pointer';
          }

          return (
            <button
              key={hour}
              type="button"
              disabled={disabled}
              onClick={() => onToggleHour(hour)}
              className={`flex flex-col items-start justify-between rounded-2xl border p-3 text-left transition ${styleClass}`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="text-xs sm:text-sm font-bold tracking-tight">
                  {formatHour(hour)}
                </span>
                {!disabled &&
                  (isNight ? (
                    <Moon className={`w-3.5 h-3.5 ${selected ? 'text-zinc-900' : 'text-indigo-300'}`} />
                  ) : (
                    <Sun className={`w-3.5 h-3.5 ${selected ? 'text-zinc-900' : 'text-amber-300'}`} />
                  ))}
              </div>
              <div className="mt-2 flex w-full items-center justify-between text-[11px]">
                <span
                  className={
                    selected
                      ? 'font-bold text-zinc-950'
                      : disabled
                        ? ''
                        : 'font-semibold text-emerald-300'
                  }
                >
                  {statusText}
                </span>
                {!disabled && (
                  <span className={`text-[10px] ${selected ? 'text-zinc-900/80' : 'text-zinc-400'}`}>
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
