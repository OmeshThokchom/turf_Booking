import type { BookingStatus } from '@shared';

const STATUS_DOT: Record<BookingStatus, string> = {
  pending: 'bg-[#d99b38]',
  confirmed: 'bg-[#2bb673]',
  completed: 'bg-[#a1a1a6]',
  cancelled: 'bg-[#e5484d]',
  no_show: 'bg-[#85858b]',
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
    <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#232325] px-2 py-0.5 text-[11px] font-medium text-[#ededed]">
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
      <span>{STATUS_LABEL[status]}</span>
    </span>
  );
}
