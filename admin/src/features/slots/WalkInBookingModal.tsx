import { useMemo, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import {
  calculateMinuteRangeTotal,
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteOfDay,
  formatMinuteRange,
  type BookingSource,
  type PaymentMethod,
  type Pitch,
  type VenueSettings,
} from '@shared';

const DURATION_OPTIONS = [30, 60, 90, 120, 150, 180, 210, 240, 300, 360];

interface WalkInBookingModalProps {
  venue: VenueSettings;
  pitch: Pitch;
  bookingDate: string;
  startMinute: number;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    durationMinutes: number;
    teamName: string;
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
  startMinute,
  saving,
  onClose,
  onSubmit,
}: WalkInBookingModalProps) {
  const closeMinute = venue.close_hour * 60;
  const defaultDuration = startMinute + 60 <= closeMinute ? 60 : 30;
  const initialPrice = calculateMinuteRangeTotal(
    pitch,
    bookingDate,
    startMinute,
    defaultDuration,
    venue.floodlight_start_hour
  );

  const [durationMinutes, setDurationMinutes] = useState(defaultDuration);
  const [teamName, setTeamName] = useState('');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [paidAmt, setPaidAmt] = useState(String(initialPrice));
  const [source, setSource] = useState<BookingSource>('walk_in');
  const [notes, setNotes] = useState('');

  const totalAmount = useMemo(
    () =>
      calculateMinuteRangeTotal(
        pitch,
        bookingDate,
        startMinute,
        durationMinutes,
        venue.floodlight_start_hour
      ),
    [pitch, bookingDate, startMinute, durationMinutes, venue.floodlight_start_hour]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      durationMinutes,
      teamName,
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
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-white/[0.11] bg-[#18191d] p-5 space-y-3.5 max-h-[90vh] overflow-y-auto shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div>
            <h3 className="text-base font-medium text-[#ededed]">Walk-in booking</h3>
            <p className="font-mono-num text-xs text-[#a1a1a6] mt-0.5">
              {pitch.name} · {formatDisplayDate(bookingDate)} ·{' '}
              {formatMinuteRange(startMinute, durationMinutes)}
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
              value={durationMinutes}
              onChange={(e) => {
                const dur = Number(e.target.value);
                setDurationMinutes(dur);
                const tot = calculateMinuteRangeTotal(
                  pitch,
                  bookingDate,
                  startMinute,
                  dur,
                  venue.floodlight_start_hour
                );
                setPaidAmt(String(tot));
              }}
              className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-2.5 font-mono-num text-xs text-[#ededed]"
            >
              {DURATION_OPTIONS.map((d) => (
                <option key={d} value={d} disabled={startMinute + d > closeMinute}>
                  {formatDurationLabel(d)} (till {formatMinuteOfDay(startMinute + d)})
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
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Team or club name</label>
          <input
            type="text"
            placeholder="Mayang Imphal FC (optional)"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Captain / contact name</label>
          <input
            type="text"
            required
            placeholder="Player or captain name"
            value={custName}
            onChange={(e) => setCustName(e.target.value)}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Contact number</label>
          <input
            type="tel"
            inputMode="numeric"
            placeholder="10-digit WhatsApp / phone"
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
