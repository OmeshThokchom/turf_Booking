import { AlertCircle, Loader2 } from 'lucide-react';
import {
  formatDisplayDate,
  formatHour,
  formatINR,
  formatSlotRange,
  type PaymentMethod,
  type VenueSettings,
} from '@shared';
import { UpiQrCard } from '../../components/ui/UpiQrCard';

interface CheckoutFormProps {
  venue: VenueSettings;
  selectedDate: string;
  startHour: number | null;
  durationHours: number;
  totalAmount: number;
  upiAmountToShow: number;
  customerName: string;
  customerPhone: string;
  customerNotes: string;
  paymentMethod: PaymentMethod;
  upiUtr: string;
  submitting: boolean;
  errorMsg: string;
  onNameChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onNotesChange: (v: string) => void;
  onPaymentMethodChange: (m: PaymentMethod) => void;
  onUtrChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function CheckoutForm({
  venue,
  selectedDate,
  startHour,
  durationHours,
  totalAmount,
  upiAmountToShow,
  customerName,
  customerPhone,
  customerNotes,
  paymentMethod,
  upiUtr,
  submitting,
  errorMsg,
  onNameChange,
  onPhoneChange,
  onNotesChange,
  onPaymentMethodChange,
  onUtrChange,
  onSubmit,
}: CheckoutFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#17181b] p-5 sm:p-6 space-y-5 lg:sticky lg:top-20"
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
        <div>
          <h3 className="text-base font-medium text-[#ededee]">Booking summary</h3>
          <p className="text-xs text-[#7c7f87] mt-0.5">Select up to 6 consecutive hours</p>
        </div>
        {durationHours > 0 && (
          <span className="font-mono-num text-xs text-[#a1a3a8]">
            {durationHours} {durationHours === 1 ? 'hr' : 'hrs'}
          </span>
        )}
      </div>

      {startHour === null ? (
        <div className="rounded-lg border border-dashed border-white/[0.1] bg-[#141518] p-5 text-center">
          <p className="text-sm text-[#a1a3a8]">No slot selected</p>
          <p className="text-xs text-[#7c7f87] mt-1">
            Choose an open hour on the schedule to calculate the total.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-white/[0.08] bg-[#141518] p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-[#7c7f87]">Date</span>
            <span className="text-[#ededee]">{formatDisplayDate(selectedDate)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#7c7f87]">Kickoff</span>
            <span className="font-mono-num text-[#ededee]">
              {formatSlotRange(startHour, durationHours)}
            </span>
          </div>
          <div className="flex justify-between border-t border-white/[0.08] pt-2.5 mt-2">
            <span className="text-[#a1a3a8]">Total</span>
            <span className="font-mono-num text-base font-medium text-[#ededee]">
              {formatINR(totalAmount)}
            </span>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="block text-xs text-[#a1a3a8] mb-1.5">Player or captain name</label>
          <input
            type="text"
            required
            placeholder="Sanatomba Singh"
            value={customerName}
            onChange={(e) => onNameChange(e.target.value)}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs text-[#a1a3a8] mb-1.5">WhatsApp number</label>
          <div className="flex">
            <span className="inline-flex h-10 items-center rounded-l-lg border border-r-0 border-white/[0.1] bg-[#202226] px-3 font-mono-num text-xs text-[#a1a3a8]">
              +91
            </span>
            <input
              type="tel"
              required
              inputMode="numeric"
              placeholder="9876543210"
              value={customerPhone}
              onChange={(e) => onPhoneChange(e.target.value)}
              className="w-full h-10 rounded-r-lg border border-white/[0.1] bg-[#111214] px-3 font-mono-num text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#a1a3a8] mb-1.5">Notes (optional)</label>
          <input
            type="text"
            placeholder="7v7 match, extra bibs"
            value={customerNotes}
            onChange={(e) => onNotesChange(e.target.value)}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-xs text-[#a1a3a8]">Payment method</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {venue.allow_cash_booking && venue.advance_percent > 0 && (
            <button
              type="button"
              onClick={() => onPaymentMethodChange('upi_cash')}
              className={`rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 cursor-pointer ${
                paymentMethod === 'upi_cash'
                  ? 'border-[#2bb673]/70 bg-[#202226] text-[#ededee] btn-highlight'
                  : 'border-white/[0.08] bg-[#141518] text-[#a1a3a8] hover:border-white/[0.16]'
              }`}
            >
              <p className="text-xs font-medium">UPI advance</p>
              <p className="text-[11px] text-[#7c7f87] mt-0.5">+ cash at turf</p>
            </button>
          )}

          <button
            type="button"
            onClick={() => onPaymentMethodChange('upi')}
            className={`rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 cursor-pointer ${
              paymentMethod === 'upi'
                ? 'border-[#2bb673]/70 bg-[#202226] text-[#ededee] btn-highlight'
                : 'border-white/[0.08] bg-[#141518] text-[#a1a3a8] hover:border-white/[0.16]'
            }`}
          >
            <p className="text-xs font-medium">Full UPI</p>
            <p className="text-[11px] text-[#7c7f87] mt-0.5">Direct transfer</p>
          </button>

          {venue.allow_cash_booking && (
            <button
              type="button"
              onClick={() => onPaymentMethodChange('cash')}
              className={`rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 cursor-pointer ${
                paymentMethod === 'cash'
                  ? 'border-[#2bb673]/70 bg-[#202226] text-[#ededee] btn-highlight'
                  : 'border-white/[0.08] bg-[#141518] text-[#a1a3a8] hover:border-white/[0.16]'
              }`}
            >
              <p className="text-xs font-medium">Cash at turf</p>
              <p className="text-[11px] text-[#7c7f87] mt-0.5">Pay on arrival</p>
            </button>
          )}
        </div>

        {paymentMethod !== 'cash' && totalAmount > 0 && (
          <div className="space-y-3">
            <UpiQrCard
              upiId={venue.upi_id}
              payeeName={venue.upi_payee_name}
              amount={upiAmountToShow}
              note={`ILSA ${selectedDate} ${startHour !== null ? formatHour(startHour) : ''}`}
              label={
                paymentMethod === 'upi_cash'
                  ? `UPI advance (${venue.advance_percent}%) · Balance in cash`
                  : 'Full UPI payment'
              }
            />

            <div>
              <label className="block text-xs text-[#7c7f87] mb-1">
                UPI UTR reference (optional)
              </label>
              <input
                type="text"
                placeholder="12-digit UTR"
                value={upiUtr}
                onChange={(e) => onUtrChange(e.target.value)}
                className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 font-mono-num text-xs text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-lg border border-[#e5484d]/30 bg-[#e5484d]/10 p-3 text-xs text-[#f3a6a8]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#e5484d]" strokeWidth={1.5} />
          <span>{errorMsg}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || startHour === null}
        className="flex w-full h-11 items-center justify-center gap-2 rounded-lg bg-[#2bb673] hover:bg-[#34c780] disabled:bg-[#202226] disabled:text-[#6a6d75] px-5 text-sm font-medium text-[#111214] transition-colors duration-150 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            <span>Locking slot</span>
          </>
        ) : (
          <span className="font-mono-num">
            {startHour === null
              ? 'Select a slot to book'
              : `Confirm booking · ${formatINR(totalAmount)}`}
          </span>
        )}
      </button>

      <p className="text-xs text-[#7c7f87] leading-relaxed">{venue.cancellation_policy}</p>
    </form>
  );
}
