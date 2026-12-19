import {
  Banknote,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  Clock,
  Loader2,
  Phone,
  X,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  formatPaymentMethodLabel,
  getBookingDurationMinutes,
  getBookingStartMinute,
  normalizeBookingAddons,
  sumSelectedAddons,
  type Booking,
  type BookingStatus,
} from '@shared';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useDialog } from '../../components/ui/DialogProvider';
import { WhatsAppIcon } from '../../components/ui/WhatsAppIcon';
import { buildTelUrl, hapticTap } from '../../lib/native';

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
  const { confirm } = useDialog();
  const balance = Math.max(0, b.total_amount - b.paid_amount);
  const startMinute = getBookingStartMinute(b);
  const durationMinutes = getBookingDurationMinutes(b);
  const team = b.team_name?.trim();
  const canCancel = b.status === 'pending' || b.status === 'confirmed';
  const hasBalanceDue = balance > 0 && b.status !== 'cancelled' && b.status !== 'no_show';
  const bookingAddons = normalizeBookingAddons(b.addons);
  const addonsAmt = b.addons_amount ?? sumSelectedAddons(bookingAddons);

  return (
    <div className="admin-glass overflow-hidden rounded-2xl border border-white/[0.09] bg-[#18191d]">
      {/* Top Section: Identity + Financial Summary */}
      <div className="p-4 pb-3.5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            {/* Eyebrow: Code · Source · Status */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono-num text-[11px] font-medium text-[#8e9098]">
                {b.booking_code}
              </span>
              <span className="h-1 w-1 rounded-full bg-white/20" />
              <span className="text-[11px] capitalize text-[#74767e]">
                {b.source.replace('_', ' ')}
              </span>
              <StatusBadge status={b.status} />
            </div>

            {/* Squad & Captain */}
            <div className="flex items-baseline gap-2 min-w-0">
              <h3 className="text-[15px] font-semibold text-white truncate">
                {team || b.customer_name}
              </h3>
              {team && (
                <span className="text-xs text-[#8e9098] truncate">{b.customer_name}</span>
              )}
            </div>
          </div>

          {/* Right: Total & Due */}
          <div className="text-right shrink-0">
            <p className="font-mono-num text-[15px] font-semibold text-white leading-tight">
              {formatINR(b.total_amount)}
            </p>
            <p
              className={`font-mono-num text-[11px] font-medium mt-0.5 ${
                balance === 0 ? 'text-[#4cc38a]' : 'text-[#eab354]'
              }`}
            >
              {balance === 0 ? 'Paid' : `Due ${formatINR(balance)}`}
            </p>
          </div>
        </div>

        {/* Clean Hairline Schedule & Pitch Info (no awkward line breaks) */}
        <div className="pt-2.5 border-t border-white/[0.06] space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[#d4d5dc] whitespace-nowrap">
                <Calendar className="w-3.5 h-3.5 text-[#74767e] shrink-0" strokeWidth={1.6} />
                <span>{formatDisplayDate(b.booking_date).replace(/, \d{4}$/, '')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-num font-medium text-[#4cc38a] whitespace-nowrap">
                <Clock className="w-3.5 h-3.5 text-[#2bb673] shrink-0" strokeWidth={1.6} />
                <span>{formatMinuteRange(startMinute, durationMinutes)}</span>
              </span>
            </div>

            <span className="shrink-0 rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono-num text-[10.5px] text-[#a1a1a6]">
              {formatDurationLabel(durationMinutes)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-[#7c7e86]">
            <span className="truncate">
              {pitchName} · {formatPaymentMethodLabel(b.payment_method)}
              {b.paid_amount > 0 ? ` · Paid ${formatINR(b.paid_amount)}` : ''}
            </span>
            <span className="font-mono-num shrink-0 text-[#9fa1aa]">{b.customer_phone}</span>
          </div>

          {(b.upi_utr || b.customer_notes) && (
            <p className="text-[11px] text-[#8e9098] truncate pt-0.5">
              {b.upi_utr ? `UTR ${b.upi_utr}` : ''}
              {b.upi_utr && b.customer_notes ? ' · ' : ''}
              {b.customer_notes || ''}
            </p>
          )}

          {bookingAddons.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {bookingAddons.map((a) => (
                <span
                  key={a.addon_id || a.slug}
                  className="inline-flex items-center gap-1 rounded-md border border-[#2bb673]/25 bg-[#2bb673]/10 px-2 py-0.5 font-mono-num text-[10.5px] text-[#7ee0ae]"
                >
                  <span>
                    {a.qty}× {a.name}
                  </span>
                </span>
              ))}
              {addonsAmt > 0 && (
                <span className="font-mono-num text-[10.5px] text-[#9fa1aa]">
                  (+{formatINR(addonsAmt)})
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Unified Bottom Action Bar: Primary CTA Left + Uniform Icon Rail Right */}
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] bg-black/25 px-3.5 py-2.5">
        {/* Left: Primary Workflow CTA */}
        <div className="flex items-center gap-1.5 min-w-0">
          {b.status === 'pending' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onStatusChange('confirmed')}
              className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2bb673] active:bg-[#34c780] disabled:opacity-60 px-3 text-xs font-semibold text-[#0e1411] transition-colors cursor-pointer whitespace-nowrap"
            >
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2} />
              ) : (
                <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
              )}
              <span>Approve</span>
            </button>
          )}

          {b.status === 'confirmed' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onStatusChange('completed')}
              className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2bb673]/30 bg-[#2bb673]/12 active:bg-[#2bb673]/22 disabled:opacity-60 px-3 text-xs font-medium text-[#58d294] transition-colors cursor-pointer whitespace-nowrap"
            >
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.8} />
              ) : (
                <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.8} />
              )}
              <span>Done</span>
            </button>
          )}

          {b.status !== 'pending' && b.status !== 'confirmed' && hasBalanceDue && (
            <button
              type="button"
              disabled={busy}
              onClick={onOpenPayment}
              className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#d99b38]/35 bg-[#d99b38]/12 active:bg-[#d99b38]/22 px-3 text-xs font-medium text-[#eab354] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Banknote className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span>{b.paid_amount > 0 ? 'Collect due' : 'Mark paid'}</span>
            </button>
          )}
        </div>

        {/* Right: Crisp Icon Action Rail */}
        <div className="flex items-center gap-1.5 shrink-0">
          {hasBalanceDue && (b.status === 'pending' || b.status === 'confirmed') && (
            <button
              type="button"
              disabled={busy}
              onClick={onOpenPayment}
              aria-label={b.paid_amount > 0 ? 'Collect remaining balance' : 'Record payment'}
              title={b.paid_amount > 0 ? 'Collect remaining balance' : 'Mark paid / record payment'}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#d99b38]/35 bg-[#d99b38]/12 text-[#eab354] active:bg-[#d99b38]/22 transition-colors cursor-pointer active:scale-95"
            >
              <Banknote className="w-4 h-4" strokeWidth={1.7} />
            </button>
          )}

          <button
            type="button"
            onClick={onWhatsAppConfirm}
            aria-label="Send WhatsApp confirmation"
            title="Send WhatsApp confirmation"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#25d366]/30 bg-[#25d366]/12 text-[#25d366] active:bg-[#25d366]/24 transition-colors cursor-pointer active:scale-95"
          >
            <WhatsAppIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onWhatsAppReminder}
            aria-label="Send WhatsApp reminder"
            title="Send WhatsApp reminder"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#1c1d22] text-[#a1a1a6] active:bg-[#272930] active:text-white transition-colors cursor-pointer active:scale-95"
          >
            <Bell className="w-3.5 h-3.5" strokeWidth={1.7} />
          </button>

          <a
            href={buildTelUrl(b.customer_phone)}
            onClick={() => hapticTap()}
            aria-label={`Call ${b.customer_name}`}
            title={`Call ${b.customer_phone}`}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#1c1d22] text-[#a1a1a6] active:bg-[#272930] active:text-white transition-colors active:scale-95"
          >
            <Phone className="w-3.5 h-3.5" strokeWidth={1.7} />
          </a>

          {canCancel && (
            <button
              type="button"
              disabled={busy}
              aria-label="Cancel booking"
              title="Cancel booking"
              onClick={async () => {
                const ok = await confirm({
                  title: `Cancel booking ${b.booking_code}?`,
                  description: `This will cancel ${team || b.customer_name}'s reservation and release the slot immediately.`,
                  confirmLabel: 'Cancel booking',
                  cancelLabel: 'Keep booking',
                  tone: 'danger',
                });
                if (ok) onStatusChange('cancelled');
              }}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#e5484d]/25 bg-[#e5484d]/10 text-[#f07175] active:bg-[#e5484d]/22 transition-colors cursor-pointer active:scale-95"
            >
              <X className="w-4 h-4" strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
