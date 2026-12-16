import { useState } from 'react';
import { Check, CheckCircle2, Copy, MessageCircle } from 'lucide-react';
import {
  buildCustomerToTurfWhatsAppMessage,
  buildWhatsAppUrl,
  calculateSuggestedAdvance,
  formatDisplayDate,
  formatINR,
  formatPaymentMethodLabel,
  formatSlotRange,
  type PublicBookingReceipt,
  type VenueSettings,
} from '@shared';
import { UpiQrCard } from '../../components/ui/UpiQrCard';

export interface ReceiptViewState {
  data: PublicBookingReceipt;
  customerName: string;
  customerPhone: string;
  upiUtr: string;
}

interface BookingReceiptCardProps {
  venue: VenueSettings;
  receipt: ReceiptViewState;
  onBookAnother: () => void;
}

export function BookingReceiptCard({ venue, receipt, onBookAnother }: BookingReceiptCardProps) {
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(receipt.data.booking_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    venue.whatsapp_number,
    buildCustomerToTurfWhatsAppMessage({
      venue,
      bookingCode: receipt.data.booking_code,
      pitchName: receipt.data.pitch_name,
      bookingDate: receipt.data.booking_date,
      startHour: receipt.data.start_hour,
      durationHours: receipt.data.duration_hours,
      customerName: receipt.customerName,
      customerPhone: receipt.customerPhone,
      totalAmount: receipt.data.total_amount,
      paymentMethod: receipt.data.payment_method,
      upiUtr: receipt.upiUtr,
    })
  );

  const advanceAmt = calculateSuggestedAdvance(receipt.data.total_amount, venue);
  const upiAmount =
    receipt.data.payment_method === 'upi_cash' && advanceAmt > 0
      ? advanceAmt
      : receipt.data.total_amount;

  return (
    <div className="mb-8 rounded-3xl border border-emerald-400/40 bg-gradient-to-b from-emerald-950/70 to-zinc-950 p-6 sm:p-8 shadow-2xl shadow-emerald-950/60">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              {receipt.data.status === 'confirmed'
                ? 'Booking Confirmed'
                : 'Slot Locked · Pending Verification'}
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
              Booking ID: {receipt.data.booking_code}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-300 mt-0.5">
              {receipt.data.pitch_name} · {formatDisplayDate(receipt.data.booking_date)} ·{' '}
              {formatSlotRange(receipt.data.start_hour, receipt.data.duration_hours)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
        >
          {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          <span>{copiedCode ? 'Copied ID' : 'Copy Booking ID'}</span>
        </button>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12 items-start">
        <div className="lg:col-span-6 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
              <p className="text-xs text-zinc-400">Player</p>
              <p className="font-semibold text-white mt-0.5">{receipt.customerName}</p>
              <p className="text-xs text-zinc-400">{receipt.customerPhone}</p>
            </div>
            <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
              <p className="text-xs text-zinc-400">Total Amount</p>
              <p className="font-bold text-emerald-300 text-lg mt-0.5">
                {formatINR(receipt.data.total_amount)}
              </p>
              <p className="text-xs text-zinc-400">
                {formatPaymentMethodLabel(receipt.data.payment_method)}
              </p>
            </div>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] hover:bg-[#22c55e] px-5 py-3.5 text-sm sm:text-base font-bold text-zinc-950 transition shadow-lg shadow-emerald-500/20"
          >
            <MessageCircle className="w-5 h-5" />
            <span>
              {receipt.data.payment_method === 'cash'
                ? 'Confirm Booking on WhatsApp'
                : 'Share Booking & UPI Screenshot on WhatsApp'}
            </span>
          </a>

          <button
            type="button"
            onClick={onBookAnother}
            className="w-full rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 py-2.5 text-xs font-medium text-zinc-300 transition cursor-pointer"
          >
            Book Another Slot
          </button>
        </div>

        {receipt.data.payment_method !== 'cash' && (
          <div className="lg:col-span-6">
            <UpiQrCard
              upiId={venue.upi_id}
              payeeName={venue.upi_payee_name}
              amount={upiAmount}
              note={`ILSA ${receipt.data.booking_code}`}
              label={
                receipt.data.payment_method === 'upi_cash'
                  ? `Pay ${venue.advance_percent}% Advance via UPI`
                  : 'Pay Full Amount via UPI'
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
