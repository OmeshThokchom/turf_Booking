import type { BookingStatus } from '@shared';

const STATUS_STYLE: Record<BookingStatus, string> = {
  pending: 'bg-amber-500/20 text-amber-300 border-amber-400/35',
  confirmed: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
  completed: 'bg-sky-500/20 text-sky-300 border-sky-400/35',
  cancelled: 'bg-rose-500/20 text-rose-300 border-rose-400/35',
  no_show: 'bg-zinc-700/80 text-zinc-300 border-zinc-600',
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_STYLE[status]}`}
    >
      {status.replace('_', ' ')}
    </span>
  );
}
