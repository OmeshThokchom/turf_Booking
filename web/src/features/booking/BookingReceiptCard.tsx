import { useState } from 'react';
import { Check, Copy, ArrowUpRight } from 'lucide-react';
import {
  buildCustomerToTurfWhatsAppMessage,
  buildWhatsAppUrl,
  calculateSuggestedAdvance,
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  formatPaymentMethodLabel,
  getBookingDurationMinutes,
  getBookingStartMinute,
  type PublicBookingReceipt,
  type VenueSettings,
} from '@shared';
import { UpiQrCard } from '../../components/ui/UpiQrCard';
import { StatusBadge } from '../../components/ui/StatusBadge';

export interface ReceiptViewState {
  data: PublicBookingReceipt;
  teamName: string;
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

  const startMinute = getBookingStartMinute(receipt.data);
  const durationMinutes = getBookingDurationMinutes(receipt.data);
  const resolvedTeamName = receipt.teamName || receipt.data.team_name || '';

  const whatsappUrl = buildWhatsAppUrl(
    venue.whatsapp_number,
    buildCustomerToTurfWhatsAppMessage({
      venue,
      bookingCode: receipt.data.booking_code,
      pitchName: receipt.data.pitch_name,
      bookingDate: receipt.data.booking_date,
      startMinute,
      durationMinutes,
      teamName: resolvedTeamName,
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
    <div className="mb-8 rounded-2xl border border-white/[0.12] bg-[#17181b] p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="font-mono-num text-lg font-medium text-[#ededee]">
              {receipt.data.booking_code}
            </h3>
            <StatusBadge status={receipt.data.status} />
          </div>
          <p className="text-sm text-[#a1a3a8] mt-1">
            {receipt.data.pitch_name} · {formatDisplayDate(receipt.data.booking_date)} ·{' '}
            <span className="font-mono-num">
              {formatMinuteRange(startMinute, durationMinutes)} ({formatDurationLabel(durationMinutes)})
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#202226] hover:bg-[#272a2f] px-3.5 text-xs font-medium text-[#ededee] transition-colors duration-150 cursor-pointer"
        >
          {copiedCode ? (
            <Check className="w-4 h-4 text-[#2bb673]" strokeWidth={1.5} />
          ) : (
            <Copy className="w-4 h-4 text-[#a1a3a8]" strokeWidth={1.5} />
          )}
          <span>{copiedCode ? 'Copied' : 'Copy booking ID'}</span>
        </button>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12 items-start">
        <div className={receipt.data.payment_method !== 'cash' ? 'lg:col-span-6 space-y-3' : 'lg:col-span-12 space-y-3'}>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-[#141518] border border-white/[0.08] p-3.5">
              <p className="text-xs text-[#7c7f87]">
                {resolvedTeamName ? 'Team & contact' : 'Contact'}
              </p>
              {resolvedTeamName && (
                <p className="font-medium text-[#2bb673] mt-1 truncate">{resolvedTeamName}</p>
              )}
              <p className={`font-medium text-[#ededee] ${resolvedTeamName ? 'text-xs mt-0.5' : 'mt-1'}`}>
                {receipt.customerName}
              </p>
              <p className="font-mono-num text-xs text-[#a1a3a8] mt-0.5">{receipt.customerPhone}</p>
            </div>
            <div className="rounded-lg bg-[#141518] border border-white/[0.08] p-3.5">
              <p className="text-xs text-[#7c7f87]">Total</p>
              <p className="font-mono-num text-base font-medium text-[#ededee] mt-1">
                {formatINR(receipt.data.total_amount)}
              </p>
              <p className="text-xs text-[#a1a3a8] mt-0.5">
                {formatPaymentMethodLabel(receipt.data.payment_method)}
              </p>
            </div>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="flex w-full h-11 items-center justify-center gap-2 rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-5 text-sm font-medium text-[#111214] transition-colors duration-150"
          >
            <span>
              {receipt.data.payment_method === 'cash'
                ? 'Send booking on WhatsApp'
                : 'Send booking and UPI screenshot on WhatsApp'}
            </span>
            <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
          </a>

          <button
            type="button"
            onClick={onBookAnother}
            className="w-full h-9 rounded-lg border border-white/[0.08] bg-[#141518] hover:bg-[#202226] text-xs font-medium text-[#a1a3a8] hover:text-[#ededee] transition-colors duration-150 cursor-pointer"
          >
            Book another slot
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
                  ? `Pay ${venue.advance_percent}% advance via UPI`
                  : 'Pay full amount via UPI'
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
