import { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Clock, ShieldCheck } from 'lucide-react';
import {
  addDaysToDateStr,
  formatINR,
  formatShortDay,
  getIstNow,
  type Pitch,
  type VenueSettings,
} from '@shared';
import { MatchSplitBar } from './MatchSplitBar';

const QUICK_DURATIONS = [
  { minutes: 60, label: '1 hr' },
  { minutes: 90, label: '1.5 hrs' },
  { minutes: 120, label: '2 hrs' },
  { minutes: 150, label: '2.5 hrs' },
  { minutes: 180, label: '3 hrs' },
] as const;

interface BookingLauncherSectionProps {
  venue: VenueSettings;
  pitches: Pitch[];
  onStartBooking: (preset: { dateStr?: string; durationMinutes?: number; pitchId?: string }) => void;
}

export function BookingLauncherSection({
  venue,
  pitches,
  onStartBooking,
}: BookingLauncherSectionProps) {
  const istNow = useMemo(() => getIstNow(), []);
  const quickDates = useMemo(
    () => Array.from({ length: 6 }, (_, i) => addDaysToDateStr(istNow.dateStr, i)),
    [istNow.dateStr]
  );

  const [selectedDate, setSelectedDate] = useState<string>(istNow.dateStr);
  const [selectedDuration, setSelectedDuration] = useState<number>(90);
  const primaryPitch = pitches[0];

  const estimatedTotal = useMemo(() => {
    if (!primaryPitch) return 0;
    return Math.round((primaryPitch.day_price * selectedDuration) / 60);
  }, [primaryPitch, selectedDuration]);

  return (
    <section id="book" className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#ededee]">
            Reserve your kickoff in 3 steps
          </h2>
          <p className="mt-1.5 text-sm text-[#a1a3a8]">
            Choose your date and match length, then pick an exact 30-minute slot on the booking page.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 text-xs text-[#7c7f87]">
          <ShieldCheck className="w-4 h-4 text-[#2bb673]" strokeWidth={1.5} />
          <span>Instant lock · Zero gateway fees</span>
        </div>
      </div>

      {/* Flight-Search-Style Quick Launcher Card */}
      <div className="rounded-2xl border border-white/[0.1] bg-[#17181b] p-4 sm:p-6 space-y-5">
        <div className="grid gap-5 lg:grid-cols-12 items-end">
          {/* Date Picker Strip */}
          <div className="lg:col-span-5 min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[#a1a3a8] mb-2.5">
              <CalendarDays className="w-3.5 h-3.5 text-[#7c7f87]" strokeWidth={1.5} />
              <span>Match date</span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {quickDates.map((d, idx) => {
                const { weekday, day } = formatShortDay(d);
                const active = d === selectedDate;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className={`flex min-w-[58px] shrink-0 flex-col items-center rounded-lg border py-2 px-2 transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'border-[#ededee] bg-[#ededee] text-[#111214]'
                        : 'border-white/[0.08] bg-[#111214] text-[#a1a3a8] hover:border-white/[0.18] hover:text-[#ededee]'
                    }`}
                  >
                    <span className={`text-[10px] ${active ? 'text-[#111214]/70' : 'text-[#7c7f87]'}`}>
                      {idx === 0 ? 'Today' : idx === 1 ? 'Tmrw' : weekday}
                    </span>
                    <span className="font-mono-num text-sm font-medium mt-0.5">{day}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Match Duration Chips */}
          <div className="lg:col-span-4 min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[#a1a3a8] mb-2.5">
              <Clock className="w-3.5 h-3.5 text-[#7c7f87]" strokeWidth={1.5} />
              <span>Match duration</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_DURATIONS.map((dur) => {
                const active = selectedDuration === dur.minutes;
                return (
                  <button
                    key={dur.minutes}
                    type="button"
                    onClick={() => setSelectedDuration(dur.minutes)}
                    className={`h-10 rounded-lg border px-3 font-mono-num text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'border-[#2bb673] bg-[#2bb673]/15 text-[#2bb673]'
                        : 'border-white/[0.08] bg-[#111214] text-[#a1a3a8] hover:border-white/[0.18] hover:text-[#ededee]'
                    }`}
                  >
                    {dur.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search Slots CTA */}
          <div className="lg:col-span-3 min-w-0">
            <button
              type="button"
              onClick={() =>
                onStartBooking({
                  dateStr: selectedDate,
                  durationMinutes: selectedDuration,
                  pitchId: primaryPitch?.id,
                })
              }
              className="flex w-full h-11 items-center justify-center gap-2 rounded-xl bg-[#2bb673] hover:bg-[#34c780] px-5 text-sm font-medium text-[#111214] transition-colors duration-150 active:scale-[0.98] cursor-pointer"
            >
              <span>Check live slots</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
            {primaryPitch && (
              <p className="mt-2 text-center font-mono-num text-[11px] text-[#7c7f87]">
                From {formatINR(estimatedTotal)} · {venue.booking_window_days}-day schedule
              </p>
            )}
          </div>
        </div>

        {/* 3-Step Flow Preview */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/[0.08]">
          {[
            {
              step: '01',
              title: 'Pick kickoff & duration',
              desc: '30-min slots from 1 hr up to 6 hrs (e.g. 6:00 AM – 8:30 AM).',
            },
            {
              step: '02',
              title: 'Add team & contact',
              desc: 'Enter your club name, captain name, and WhatsApp number.',
            },
            {
              step: '03',
              title: 'Confirm & pay at turf',
              desc: 'Lock your slot with zero online fees, share on WhatsApp, and pay at the counter.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-[#141518] p-3.5"
            >
              <span className="font-mono-num text-xs font-medium text-[#2bb673] mt-0.5">
                {item.step}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#ededee]">{item.title}</p>
                <p className="text-[11px] text-[#7c7f87] mt-0.5 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Squad Split Tactical Calculator */}
      {primaryPitch && (
        <div className="mt-6">
          <MatchSplitBar totalAmount={estimatedTotal} fallbackHourlyRate={primaryPitch.night_price} />
        </div>
      )}
    </section>
  );
}
