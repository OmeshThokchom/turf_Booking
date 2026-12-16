import { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { formatINR, type Booking, type PaymentMethod } from '@shared';

interface PaymentModalProps {
  booking: Booking;
  busy: boolean;
  onClose: () => void;
  onSave: (params: {
    paidAmount: number;
    paymentMethod: PaymentMethod;
    upiUtr: string;
  }) => Promise<void>;
}

export function PaymentModal({ booking, busy, onClose, onSave }: PaymentModalProps) {
  const [paidInput, setPaidInput] = useState(String(booking.paid_amount || booking.total_amount));
  const [utrInput, setUtrInput] = useState(booking.upi_utr || '');
  const [method, setMethod] = useState<PaymentMethod>(booking.payment_method);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      paidAmount: Number(paidInput) || 0,
      paymentMethod: method,
      upiUtr: utrInput,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0c1711] p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-white">Record Payment</h3>
            <p className="text-xs text-zinc-400">
              {booking.customer_name} · Total {formatINR(booking.total_amount)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['upi', 'cash', 'upi_cash'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                method === m
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-white/10 bg-white/5 text-zinc-300'
              }`}
            >
              {m === 'upi' ? 'UPI' : m === 'cash' ? 'Cash' : 'UPI + Cash'}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Total Amount Received (₹)
          </label>
          <input
            type="number"
            min={0}
            required
            value={paidInput}
            onChange={(e) => setPaidInput(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm font-bold text-white focus:border-emerald-400 focus:outline-none"
          />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setPaidInput(String(booking.total_amount))}
              className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 cursor-pointer"
            >
              Full ({formatINR(booking.total_amount)})
            </button>
            <button
              type="button"
              onClick={() => setPaidInput(String(Math.round(booking.total_amount * 0.5)))}
              className="rounded-lg bg-white/5 border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 cursor-pointer"
            >
              50% ({formatINR(Math.round(booking.total_amount * 0.5))})
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            UPI UTR / Reference (Optional)
          </label>
          <input
            type="text"
            value={utrInput}
            onChange={(e) => setUtrInput(e.target.value)}
            placeholder="Enter UTR if paid by UPI"
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 py-3 text-sm font-bold text-zinc-950 cursor-pointer"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Save Payment & Confirm</span>
        </button>
      </form>
    </div>
  );
}
