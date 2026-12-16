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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#19191b] p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div>
            <h3 className="text-base font-medium text-[#ededed]">Walk-in booking</h3>
            <p className="font-mono-num text-xs text-[#a1a1a6] mt-0.5">
              {pitch.name} · {formatDisplayDate(bookingDate)} · {formatHour(startHour)}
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[#a1a1a6] mb-1.5">Duration</label>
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
              className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed]"
            >
              {[1, 2, 3, 4].map((d) => (
                <option key={d} value={d} disabled={startHour + d > venue.close_hour}>
                  {d} {d === 1 ? 'hour' : 'hours'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#a1a1a6] mb-1.5">Source</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as BookingSource)}
              className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed]"
            >
              <option value="walk_in">Walk-in</option>
              <option value="phone">Phone</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Player name</label>
          <input
            type="text"
            required
            placeholder="Player or team name"
            value={custName}
            onChange={(e) => setCustName(e.target.value)}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Phone number</label>
          <input
            type="tel"
            inputMode="numeric"
            placeholder="10-digit number"
            value={custPhone}
            onChange={(e) => setCustPhone(e.target.value)}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[#a1a1a6] mb-1.5">Payment mode</label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed]"
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="upi_cash">UPI + Cash</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#a1a1a6] mb-1.5">
              Paid now ({formatINR(totalAmount)})
            </label>
            <input
              type="number"
              min={0}
              value={paidAmt}
              onChange={(e) => setPaidAmt(e.target.value)}
              className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm font-medium text-[#ededed]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Notes</label>
          <input
            type="text"
            placeholder="Optional note"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex w-full h-10 items-center justify-center gap-2 rounded-lg bg-[#2bb673] hover:bg-[#34c780] font-mono-num text-sm font-medium text-[#141415] transition-colors duration-150 cursor-pointer"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />}
          <span>Confirm · {formatINR(totalAmount)}</span>
        </button>
      </form>
    </div>
  );
}
