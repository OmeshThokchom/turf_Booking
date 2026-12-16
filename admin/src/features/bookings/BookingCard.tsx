import { ArrowUpRight, Check, Loader2, Phone } from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  formatPaymentMethodLabel,
  getBookingDurationMinutes,
  getBookingStartMinute,
  type Booking,
  type BookingStatus,
} from '@shared';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface BookingCardProps {
  booking: Booking;
  pitchName: string;
  busy: boolean;
  onStatusChange: (nextStatus: BookingStatus) => void;
  onOpenPayment: () => void;
  onWhatsAppConfirm: () => void;
  onWhatsAppReminder: () => void;
}

export function BookingCard({
  booking: b,
  pitchName,
  busy,
  onStatusChange,
  onOpenPayment,
  onWhatsAppConfirm,
  onWhatsAppReminder,
}: BookingCardProps) {
  const balance = Math.max(0, b.total_amount - b.paid_amount);
  const startMinute = getBookingStartMinute(b);
  const durationMinutes = getBookingDurationMinutes(b);

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {b.team_name?.trim() && (
              <span className="text-sm font-medium text-[#2bb673]">{b.team_name.trim()}</span>
            )}
            <span className="text-sm font-medium text-[#ededed]">{b.customer_name}</span>
            <StatusBadge status={b.status} />
            <span className="text-xs text-[#85858b]">{b.source.replace('_', ' ')}</span>
          </div>
          <p className="font-mono-num text-xs text-[#ededed] mt-1">
            {formatDisplayDate(b.booking_date)} · {formatMinuteRange(startMinute, durationMinutes)}{' '}
            <span className="text-[#85858b]">({formatDurationLabel(durationMinutes)})</span>
          </p>
          <p className="text-xs text-[#85858b] mt-0.5">
            {pitchName} · <span className="font-mono-num text-[#a1a1a6]">{b.booking_code}</span> ·{' '}
            <span className="font-mono-num text-[#a1a1a6]">{b.customer_phone}</span>
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono-num text-sm font-medium text-[#ededed]">
            {formatINR(b.total_amount)}
          </p>
          <p
            className={`font-mono-num text-xs mt-0.5 ${
              balance === 0 ? 'text-[#4cc38a]' : 'text-[#d99b38]'
            }`}
          >
            {balance === 0 ? 'Paid' : `Due ${formatINR(balance)}`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-[#141415] border border-white/[0.06] px-3 py-2 text-xs text-[#a1a1a6]">
        <span>{formatPaymentMethodLabel(b.payment_method)}</span>
        <span className="text-[#85858b]">·</span>
        <span className="font-mono-num">Paid {formatINR(b.paid_amount)}</span>
        {b.upi_utr && (
          <>
            <span className="text-[#85858b]">·</span>
            <span className="font-mono-num text-[#ededed]">UTR {b.upi_utr}</span>
          </>
        )}
        {b.customer_notes && <p className="w-full text-[#85858b] mt-0.5">{b.customer_notes}</p>}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {b.status === 'pending' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange('confirmed')}
            className="h-9 flex items-center justify-center gap-1.5 rounded-lg bg-[#2bb673] hover:bg-[#34c780] text-xs font-medium text-[#141415] transition-colors duration-150 cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <Check className="w-4 h-4" strokeWidth={1.5} />
            )}
            <span>Approve</span>
          </button>
        )}

        {b.status !== 'cancelled' && b.status !== 'no_show' && (
          <button
            type="button"
            disabled={busy}
            onClick={onOpenPayment}
            className="h-9 flex items-center justify-center rounded-lg border border-white/[0.1] bg-[#232325] hover:bg-[#2b2b2e] text-xs font-medium text-[#ededed] transition-colors duration-150 cursor-pointer"
          >
            {balance === 0 ? 'Edit payment' : 'Mark paid'}
          </button>
        )}

        {b.status === 'confirmed' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange('completed')}
            className="h-9 flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] hover:bg-[#232325] text-xs font-medium text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
          >
            Complete
          </button>
        )}

        {(b.status === 'pending' || b.status === 'confirmed') && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Cancel booking ${b.booking_code} and release the slot?`)) {
                onStatusChange('cancelled');
              }
            }}
            className="h-9 flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] hover:border-[#e5484d]/40 text-xs font-medium text-[#e5484d] transition-colors duration-150 cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.06]">
        <button
          type="button"
          onClick={onWhatsAppConfirm}
          className="flex-1 h-8 inline-flex items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-[#141415] hover:bg-[#232325] px-2.5 text-xs font-medium text-[#ededed] transition-colors duration-150 cursor-pointer"
        >
          <span>WhatsApp confirm</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
        </button>
        <button
          type="button"
          onClick={onWhatsAppReminder}
          className="flex-1 h-8 inline-flex items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-[#141415] hover:bg-[#232325] px-2.5 text-xs text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
        >
          <span>WhatsApp reminder</span>
        </button>
        <a
          href={`tel:${b.customer_phone}`}
          className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#141415] hover:bg-[#232325] px-3 text-xs text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150"
        >
          <Phone className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
          <span>Call</span>
        </a>
      </div>
    </div>
  );
}
