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
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-white/[0.11] bg-[#18191d] p-5 space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div>
            <h3 className="text-base font-medium text-[#ededed]">Record payment</h3>
            <p className="text-xs text-[#85858b] font-mono-num mt-0.5">
              {booking.customer_name} · Total {formatINR(booking.total_amount)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#85858b] hover:bg-[#232325] hover:text-[#ededed] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['upi', 'cash', 'upi_cash'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`h-9 rounded-lg border text-xs font-medium transition-colors duration-150 cursor-pointer ${
                method === m
                  ? 'border-[#2bb673]/70 bg-[#232325] text-[#ededed] btn-highlight'
                  : 'border-white/[0.08] bg-[#141415] text-[#a1a1a6]'
              }`}
            >
              {m === 'upi' ? 'UPI' : m === 'cash' ? 'Cash' : 'UPI + Cash'}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Amount received (₹)</label>
          <input
            type="number"
            min={0}
            required
            value={paidInput}
            onChange={(e) => setPaidInput(e.target.value)}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm font-medium text-[#ededed] focus:border-white/[0.28] focus:outline-none"
          />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setPaidInput(String(booking.total_amount))}
              className="rounded-md bg-[#232325] border border-white/[0.08] px-2.5 py-1 font-mono-num text-xs text-[#ededed] hover:bg-[#2b2b2e] cursor-pointer"
            >
              Full ({formatINR(booking.total_amount)})
            </button>
            <button
              type="button"
              onClick={() => setPaidInput(String(Math.round(booking.total_amount * 0.5)))}
              className="rounded-md bg-[#232325] border border-white/[0.08] px-2.5 py-1 font-mono-num text-xs text-[#a1a1a6] hover:text-[#ededed] cursor-pointer"
            >
              50% ({formatINR(Math.round(booking.total_amount * 0.5))})
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">UPI UTR reference (optional)</label>
          <input
            type="text"
            value={utrInput}
            onChange={(e) => setUtrInput(e.target.value)}
            placeholder="12-digit UTR"
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="flex w-full h-10 items-center justify-center gap-2 rounded-lg bg-[#2bb673] hover:bg-[#34c780] text-sm font-medium text-[#141415] transition-colors duration-150 cursor-pointer"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />}
          <span>Save payment and confirm</span>
        </button>
      </form>
    </div>
  );
}
