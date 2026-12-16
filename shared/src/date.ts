/**
 * India Standard Time (Asia/Kolkata) date & slot formatting utilities.
 */

export function getIstNow(): { dateStr: string; hour: number; minute: number; totalMinutes: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  const hourNum = Number(get('hour')) % 24;
  const minuteNum = Number(get('minute'));
  return {
    dateStr: `${get('year')}-${get('month')}-${get('day')}`,
    hour: hourNum,
    minute: minuteNum,
    totalMinutes: hourNum * 60 + minuteNum,
  };
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function isWeekendDateStr(dateStr: string): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 || dow === 6;
}

export function formatHour(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const suffix = normalized >= 12 ? 'PM' : 'AM';
  const h12 = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${h12}:00 ${suffix}`;
}

export function formatSlotRange(startHour: number, durationHours: number): string {
  return `${formatHour(startHour)} – ${formatHour(startHour + durationHours)}`;
}

export function formatMinuteOfDay(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function formatMinuteRange(startMinute: number, durationMinutes: number): string {
  return `${formatMinuteOfDay(startMinute)} – ${formatMinuteOfDay(startMinute + durationMinutes)}`;
}

export function formatDurationLabel(durationMinutes: number): string {
  if (durationMinutes < 60) return `${durationMinutes} min`;
  const hrs = durationMinutes / 60;
  if (Number.isInteger(hrs)) {
    return hrs === 1 ? '1 hr' : `${hrs} hrs`;
  }
  return `${Number(hrs.toFixed(1))} hrs`;
}

export function getBookingStartMinute(booking: { start_minute?: number | null; start_hour: number }): number {
  return typeof booking.start_minute === 'number' ? booking.start_minute : booking.start_hour * 60;
}

export function getBookingDurationMinutes(booking: { duration_minutes?: number | null; duration_hours: number }): number {
  return typeof booking.duration_minutes === 'number' ? booking.duration_minutes : booking.duration_hours * 60;
}

export function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function formatShortDay(dateStr: string): { weekday: string; day: string; month: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return {
    weekday: new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', weekday: 'short' }).format(dt),
    day: String(d),
    month: new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', month: 'short' }).format(dt),
  };
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
