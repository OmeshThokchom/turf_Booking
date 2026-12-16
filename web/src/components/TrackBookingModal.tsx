import { useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import {
  formatDisplayDate,
  formatINR,
  formatPaymentMethodLabel,
  formatSlotRange,
  type LookupBookingResult,
} from '@shared';
import { supabase } from '../lib/supabase';

export interface SavedRecentBooking {
  booking_code: string;
  phone_last4: string;
  booking_date: string;
  slot_label: string;
}

interface TrackBookingModalProps {
  open: boolean;
  onClose: () => void;
  recentBookings: SavedRecentBooking[];
}

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
  confirmed: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
  completed: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
  cancelled: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
  no_show: 'bg-zinc-700 text-zinc-300 border-zinc-600',
};

export function TrackBookingModal({ open, onClose, recentBookings }: TrackBookingModalProps) {
  const [code, setCode] = useState('');
  const [last4, setLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<LookupBookingResult | null>(null);

  if (!open) return null;

  const runLookup = async (bookingCode: string, phoneLast4: string) => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data, error: rpcErr } = await supabase.rpc('lookup_booking', {
        p_booking_code: bookingCode.trim(),
        p_phone_last4: phoneLast4.trim(),
      });
      if (rpcErr) throw rpcErr;
      if (!data) {
        setError('No booking found matching that Booking ID and last 4 phone digits.');
      } else {
        setResult(data as LookupBookingResult);
      }
    } catch {
      setError('Could not look up booking right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || last4.replace(/\D/g, '').length < 4) {
      setError('Enter both your Booking ID and the last 4 digits of your phone number.');
      return;
    }
    runLookup(code, last4);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0b1510] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-bold text-white">Track My Booking</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Booking ID</label>
            <input
              type="text"
              placeholder="e.g. ILSA-261217-A9F2"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Last 4 Digits of Phone Number
            </label>
            <input
              type="text"
              maxLength={4}
              inputMode="numeric"
              placeholder="e.g. 4321"
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-2.5 text-sm font-bold text-zinc-950 transition cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Check Status</span>
          </button>
        </form>

        {recentBookings.length > 0 && !result && (
          <div className="mt-4 border-t border-white/10 pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              Your Recent Bookings on This Device
            </p>
            <div className="space-y-1.5">
              {recentBookings.slice(0, 3).map((b) => (
                <button
                  key={b.booking_code}
                  type="button"
                  onClick={() => {
                    setCode(b.booking_code);
                    setLast4(b.phone_last4);
                    runLookup(b.booking_code, b.phone_last4);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] px-3 py-2 text-left text-xs transition cursor-pointer"
                >
                  <span className="font-semibold text-emerald-300">{b.booking_code}</span>
                  <span className="text-zinc-400">
                    {b.booking_date} · {b.slot_label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">
            {error}
          </p>
        )}

        {result && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/40 p-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-white">{result.booking_code}</span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                  STATUS_BADGE[result.status] || 'bg-zinc-800 text-zinc-200'
                }`}
              >
                {result.status}
              </span>
            </div>
            <p className="text-xs text-zinc-300">
              {result.pitch_name} · {formatDisplayDate(result.booking_date)} ·{' '}
              {formatSlotRange(result.start_hour, result.duration_hours)}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-xs">
              <div>
                <p className="text-zinc-400">Paid / Total</p>
                <p className="font-semibold text-white">
                  {formatINR(result.paid_amount)} / {formatINR(result.total_amount)}
                </p>
              </div>
              <div>
                <p className="text-zinc-400">Payment Mode</p>
                <p className="font-semibold text-white">
                  {formatPaymentMethodLabel(result.payment_method)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
