import { useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  formatPaymentMethodLabel,
  getBookingDurationMinutes,
  getBookingStartMinute,
  type LookupBookingResult,
} from '@shared';
import { lookupPublicBooking, type SavedRecentBooking } from '../../services/bookingService';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface TrackBookingModalProps {
  open: boolean;
  onClose: () => void;
  recentBookings: SavedRecentBooking[];
}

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
      const data = await lookupPublicBooking(bookingCode, phoneLast4);
      if (!data) {
        setError('No booking matches that ID and last 4 phone digits');
      } else {
        setResult(data);
      }
    } catch {
      setError('Could not look up booking right now');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || last4.replace(/\D/g, '').length < 4) {
      setError('Enter both your booking ID and the last 4 digits of your phone number');
      return;
    }
    runLookup(code, last4);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#17181b] p-6">
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <h3 className="text-base font-medium text-[#ededee]">Track booking</h3>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#7c7f87] hover:bg-[#202226] hover:text-[#ededee] transition-colors duration-150 cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs text-[#a1a3a8] mb-1.5">Booking ID</label>
            <input
              type="text"
              placeholder="ILSA-261217-A9F2"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3 font-mono-num text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#a1a3a8] mb-1.5">
              Last 4 digits of phone number
            </label>
            <input
              type="text"
              maxLength={4}
              inputMode="numeric"
              placeholder="4321"
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3 font-mono-num text-sm text-[#ededee] placeholder:text-[#555860] focus:border-white/[0.28] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full h-10 items-center justify-center gap-2 rounded-lg bg-[#ededee] hover:bg-white text-sm font-medium text-[#111214] transition-colors duration-150 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <Search className="w-4 h-4" strokeWidth={1.5} />
            )}
            <span>Check status</span>
          </button>
        </form>

        {recentBookings.length > 0 && !result && (
          <div className="mt-5 border-t border-white/[0.08] pt-4">
            <p className="text-xs text-[#7c7f87] mb-2">Recent on this device</p>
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
                  className="flex w-full h-9 items-center justify-between rounded-lg border border-white/[0.08] bg-[#141518] hover:bg-[#202226] px-3 text-left text-xs transition-colors duration-150 cursor-pointer"
                >
                  <span className="font-mono-num font-medium text-[#ededee]">{b.booking_code}</span>
                  <span className="font-mono-num text-[#7c7f87]">
                    {b.booking_date} · {b.slot_label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 rounded-lg border border-[#e5484d]/30 bg-[#e5484d]/10 p-3 text-xs text-[#f3a6a8]">
            {error}
          </p>
        )}

        {result && (
          <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#141518] p-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-mono-num font-medium text-[#ededee]">{result.booking_code}</span>
              <StatusBadge status={result.status} />
            </div>
            {result.team_name && (
              <p className="text-xs font-medium text-[#2bb673]">{result.team_name}</p>
            )}
            <p className="text-xs text-[#a1a3a8]">
              {result.pitch_name} · {formatDisplayDate(result.booking_date)} ·{' '}
              <span className="font-mono-num">
                {formatMinuteRange(
                  getBookingStartMinute(result),
                  getBookingDurationMinutes(result)
                )}{' '}
                ({formatDurationLabel(getBookingDurationMinutes(result))})
              </span>
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-white/[0.08] text-xs">
              <div>
                <p className="text-[#7c7f87]">Paid / Total</p>
                <p className="font-mono-num font-medium text-[#ededee] mt-0.5">
                  {formatINR(result.paid_amount)} / {formatINR(result.total_amount)}
                </p>
              </div>
              <div>
                <p className="text-[#7c7f87]">Method</p>
                <p className="font-medium text-[#ededee] mt-0.5">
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
