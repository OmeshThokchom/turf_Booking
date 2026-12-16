import type { BookingStatus } from '@shared';

const STATUS_DOT: Record<BookingStatus, string> = {
  pending: 'bg-[#d99b38]',
  confirmed: 'bg-[#2bb673]',
  completed: 'bg-[#a1a3a8]',
  cancelled: 'bg-[#e5484d]',
  no_show: 'bg-[#7c7f87]',
};

const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No show',
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#202226] px-2 py-0.5 text-xs font-medium text-[#ededee]">
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
      <span>{STATUS_LABEL[status]}</span>
    </span>
  );
}
