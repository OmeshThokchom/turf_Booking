import type { BookingStatus } from '@shared';

const STATUS_BADGE_MAP: Record<BookingStatus, string> = {
  pending: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
  confirmed: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
  completed: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
  cancelled: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
  no_show: 'bg-zinc-700 text-zinc-300 border-zinc-600',
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
        STATUS_BADGE_MAP[status] || 'bg-zinc-800 text-zinc-200 border-zinc-700'
      }`}
    >
      {status.replace('_', ' ')}
    </span>
  );
}
