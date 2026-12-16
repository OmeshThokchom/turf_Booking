import { AlertCircle, Clock, Loader2, User, Wallet } from 'lucide-react';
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
      className="lg:col-span-5 rounded-3xl border border-white/10 bg-zinc-950/90 p-5 sm:p-6 space-y-5 lg:sticky lg:top-20"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-white">Booking Summary</h3>
          <p className="text-xs text-zinc-400">Lock your slot instantly</p>
        </div>
        {durationHours > 0 && (
          <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-bold text-emerald-300">
            {durationHours} {durationHours === 1 ? 'Hour' : 'Hours'}
          </span>
        )}
      </div>

      {startHour === null ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
          <Clock className="w-7 h-7 text-emerald-400/70 mx-auto mb-2" />
          <p className="text-sm font-semibold text-zinc-200">No time slot selected yet</p>
          <p className="text-xs text-zinc-400 mt-1">
            Tap an available green slot on the left to begin. Tap adjacent slots for 2+ hours.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-400">Date</span>
            <span className="font-semibold text-white">{formatDisplayDate(selectedDate)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Time</span>
            <span className="font-semibold text-emerald-300">
              {formatSlotRange(startHour, durationHours)}
            </span>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-2 mt-2 text-base">
            <span className="font-semibold text-white">Total Payable</span>
            <span className="font-display font-bold text-emerald-300 text-lg">
              {formatINR(totalAmount)}
            </span>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
            Player / Team Captain Name *
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              placeholder="e.g. Sanatomba Singh"
              value={customerName}
              onChange={(e) => onNameChange(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/50 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
            WhatsApp Mobile Number *
          </label>
          <div className="flex">
            <span className="inline-flex items-center rounded-l-xl border border-r-0 border-white/15 bg-white/5 px-3 text-sm text-zinc-400">
              +91
            </span>
            <input
              type="tel"
              required
              inputMode="numeric"
              placeholder="10-digit WhatsApp number"
              value={customerPhone}
              onChange={(e) => onPhoneChange(e.target.value)}
              className="w-full rounded-r-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
            Notes (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. 7v7 friendly match, need bibs/football"
            value={customerNotes}
            onChange={(e) => onNotesChange(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-3">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
          <Wallet className="w-3.5 h-3.5 text-emerald-400" />
          <span>Payment Mode (Manual UPI or Cash)</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {venue.allow_cash_booking && venue.advance_percent > 0 && (
            <button
              type="button"
              onClick={() => onPaymentMethodChange('upi_cash')}
              className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                paymentMethod === 'upi_cash'
                  ? 'border-emerald-400 bg-emerald-500/15 text-white'
                  : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25'
              }`}
            >
              <p className="text-xs font-bold">UPI Advance</p>
              <p className="text-[10px] text-zinc-400 mt-0.5">+ Cash at turf</p>
            </button>
          )}

          <button
            type="button"
            onClick={() => onPaymentMethodChange('upi')}
            className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
              paymentMethod === 'upi'
                ? 'border-emerald-400 bg-emerald-500/15 text-white'
                : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25'
            }`}
          >
            <p className="text-xs font-bold">Full UPI</p>
            <p className="text-[10px] text-zinc-400 mt-0.5">GPay / PhonePe</p>
          </button>

          {venue.allow_cash_booking && (
            <button
              type="button"
              onClick={() => onPaymentMethodChange('cash')}
              className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                paymentMethod === 'cash'
                  ? 'border-emerald-400 bg-emerald-500/15 text-white'
                  : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25'
              }`}
            >
              <p className="text-xs font-bold">Cash at Turf</p>
              <p className="text-[10px] text-zinc-400 mt-0.5">Pay on arrival</p>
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
                  ? `Advance UPI (${venue.advance_percent}%) · Balance Cash at Turf`
                  : 'Full UPI Payment'
              }
            />

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                UPI UTR / Transaction Ref (Optional — or share screenshot on WhatsApp)
              </label>
              <input
                type="text"
                placeholder="e.g. 435120987654"
                value={upiUtr}
                onChange={(e) => onUtrChange(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-950/40 p-3 text-xs text-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || startHour === null}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 px-5 py-3.5 text-sm sm:text-base font-bold text-zinc-950 transition shadow-lg shadow-emerald-500/20 cursor-pointer disabled:cursor-not-allowed"
      >
        {submitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Locking Your Slot...</span>
          </>
        ) : (
          <span>
            {startHour === null
              ? 'Select a Slot to Book'
              : `Confirm Booking · ${formatINR(totalAmount)}`}
          </span>
        )}
      </button>

      <p className="text-[11px] text-zinc-500 text-center leading-relaxed">
        {venue.cancellation_policy}
      </p>
    </form>
  );
}
