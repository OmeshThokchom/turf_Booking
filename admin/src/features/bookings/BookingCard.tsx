import {
  Bell,
  Check,
  CheckCircle2,
  IndianRupee,
  Loader2,
  MessageCircle,
  Phone,
  XCircle,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatINR,
  formatPaymentMethodLabel,
  formatSlotRange,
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

  return (
    <div className="rounded-3xl border border-white/10 bg-zinc-950/95 p-4 space-y-3 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-display font-bold text-sm text-white">{b.customer_name}</span>
            <StatusBadge status={b.status} />
            <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-400 uppercase">
              {b.source}
            </span>
          </div>
          <p className="text-xs text-emerald-300 font-semibold mt-1">
            {formatDisplayDate(b.booking_date)} · {formatSlotRange(b.start_hour, b.duration_hours)}
          </p>
          <p className="text-[11px] text-zinc-400">
            {pitchName} · ID: <span className="text-zinc-300 font-mono">{b.booking_code}</span>
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="font-display font-bold text-base text-white">{formatINR(b.total_amount)}</p>
          <p className={`text-[11px] font-semibold ${balance === 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
            {balance === 0 ? 'Paid Full' : `Due ${formatINR(balance)}`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-white/[0.03] border border-white/5 px-3 py-2 text-[11px] text-zinc-300">
        <span>Mode: {formatPaymentMethodLabel(b.payment_method)}</span>
        <span>·</span>
        <span>Paid: {formatINR(b.paid_amount)}</span>
        {b.upi_utr && (
          <>
            <span>·</span>
            <span className="text-emerald-300 font-mono">UTR: {b.upi_utr}</span>
          </>
        )}
        {b.customer_notes && <p className="w-full text-zinc-400 mt-0.5">Note: {b.customer_notes}</p>}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {b.status === 'pending' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange('confirmed')}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-2 text-xs font-bold text-zinc-950 transition cursor-pointer"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>Approve</span>
          </button>
        )}

        {b.status !== 'cancelled' && b.status !== 'no_show' && (
          <button
            type="button"
            disabled={busy}
            onClick={onOpenPayment}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 py-2 text-xs font-bold text-emerald-300 transition cursor-pointer"
          >
            <IndianRupee className="w-3.5 h-3.5" />
            <span>{balance === 0 ? 'Edit Pay' : 'Mark Paid'}</span>
          </button>
        )}

        {b.status === 'confirmed' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange('completed')}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/15 hover:bg-sky-500/25 py-2 text-xs font-bold text-sky-300 transition cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Completed</span>
          </button>
        )}

        {(b.status === 'pending' || b.status === 'confirmed') && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Cancel booking ${b.booking_code} and free the slot?`)) {
                onStatusChange('cancelled');
              }
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 py-2 text-xs font-bold text-rose-300 transition cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 pt-1 border-t border-white/5">
        <button
          type="button"
          onClick={onWhatsAppConfirm}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366]/15 border border-[#25D366]/35 hover:bg-[#25D366]/25 py-2 px-2.5 text-[11px] font-bold text-[#4ade80] transition cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>WA Confirm</span>
        </button>
        <button
          type="button"
          onClick={onWhatsAppReminder}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 py-2 px-2.5 text-[11px] font-semibold text-zinc-200 transition cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5 text-amber-300" />
          <span>WA Reminder</span>
        </button>
        <a
          href={`tel:${b.customer_phone}`}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 py-2 px-3 text-[11px] font-semibold text-zinc-200 transition"
        >
          <Phone className="w-3.5 h-3.5 text-emerald-400" />
          <span>Call</span>
        </a>
      </div>
    </div>
  );
}
