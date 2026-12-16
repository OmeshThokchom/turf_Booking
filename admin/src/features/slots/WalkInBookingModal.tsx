import { useMemo, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import {
  calculateRangeTotal,
  formatDisplayDate,
  formatHour,
  formatINR,
  getHourlyPrice,
  type BookingSource,
  type PaymentMethod,
  type Pitch,
  type VenueSettings,
} from '@shared';

interface WalkInBookingModalProps {
  venue: VenueSettings;
  pitch: Pitch;
  bookingDate: string;
  startHour: number;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    durationHours: number;
    customerName: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
    totalAmount: number;
    paidAmount: number;
    source: BookingSource;
    adminNotes: string;
  }) => Promise<void>;
}

export function WalkInBookingModal({
  venue,
  pitch,
  bookingDate,
  startHour,
  saving,
  onClose,
  onSubmit,
}: WalkInBookingModalProps) {
  const initialPrice = getHourlyPrice(pitch, bookingDate, startHour, venue.floodlight_start_hour);

  const [duration, setDuration] = useState(1);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [paidAmt, setPaidAmt] = useState(String(initialPrice));
  const [source, setSource] = useState<BookingSource>('walk_in');
  const [notes, setNotes] = useState('');

  const totalAmount = useMemo(
    () => calculateRangeTotal(pitch, bookingDate, startHour, duration, venue.floodlight_start_hour),
    [pitch, bookingDate, startHour, duration, venue.floodlight_start_hour]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      durationHours: duration,
      customerName: custName,
      customerPhone: custPhone,
      paymentMethod: payMethod,
      totalAmount,
      paidAmount: Number(paidAmt) || 0,
      source,
      adminNotes: notes,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0c1711] p-5 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-white">Walk-in / Phone Booking</h3>
            <p className="text-xs text-emerald-300">
              {pitch.name} · {formatDisplayDate(bookingDate)} · {formatHour(startHour)}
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

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Duration</label>
            <select
              value={duration}
              onChange={(e) => {
                const dur = Number(e.target.value);
                setDuration(dur);
                const tot = calculateRangeTotal(
                  pitch,
                  bookingDate,
                  startHour,
                  dur,
                  venue.floodlight_start_hour
                );
                setPaidAmt(String(tot));
              }}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            >
              {[1, 2, 3, 4].map((d) => (
                <option key={d} value={d} disabled={startHour + d > venue.close_hour}>
                  {d} {d === 1 ? 'Hour' : 'Hours'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Source</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as BookingSource)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            >
              <option value="walk_in">Walk-in</option>
              <option value="phone">Phone Call</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">Player Name *</label>
          <input
            type="text"
            required
            placeholder="Player or team name"
            value={custName}
            onChange={(e) => setCustName(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Phone / WhatsApp Number
          </label>
          <input
            type="tel"
            inputMode="numeric"
            placeholder="10-digit number"
            value={custPhone}
            onChange={(e) => setCustPhone(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Payment Mode</label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm text-white"
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="upi_cash">UPI + Cash</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Paid Now (Total {formatINR(totalAmount)})
            </label>
            <input
              type="number"
              min={0}
              value={paidAmt}
              onChange={(e) => setPaidAmt(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm font-bold text-emerald-300"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">Admin Notes</label>
          <input
            type="text"
            placeholder="Optional note"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 py-3 text-sm font-bold text-zinc-950 cursor-pointer"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Confirm Walk-in · {formatINR(totalAmount)}</span>
        </button>
      </form>
    </div>
  );
}
