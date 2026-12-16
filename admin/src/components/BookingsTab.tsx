import { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  IndianRupee,
  Loader2,
  MessageCircle,
  Phone,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  buildAdminConfirmWhatsAppMessage,
  buildAdminReminderWhatsAppMessage,
  buildWhatsAppUrl,
  formatDisplayDate,
  formatINR,
  formatPaymentMethodLabel,
  formatSlotRange,
  getIstNow,
  type Booking,
  type BookingStatus,
  type Pitch,
  type VenueSettings,
} from '@shared';
import { supabase } from '../lib/supabase';
import { hapticTap, openExternalUrl } from '../lib/native';

interface BookingsTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  bookings: Booking[];
  onRefresh: () => Promise<void>;
}

type FilterKey = 'pending' | 'today' | 'upcoming' | 'all';

const STATUS_STYLE: Record<BookingStatus, string> = {
  pending: 'bg-amber-500/20 text-amber-300 border-amber-400/35',
  confirmed: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
  completed: 'bg-sky-500/20 text-sky-300 border-sky-400/35',
  cancelled: 'bg-rose-500/20 text-rose-300 border-rose-400/35',
  no_show: 'bg-zinc-700/80 text-zinc-300 border-zinc-600',
};

export function BookingsTab({ venue, pitches, bookings, onRefresh }: BookingsTabProps) {
  const todayStr = getIstNow().dateStr;
  const [filter, setFilter] = useState<FilterKey>('pending');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Payment editor modal state
  const [payModalBooking, setPayModalBooking] = useState<Booking | null>(null);
  const [paidInput, setPaidInput] = useState('');
  const [utrInput, setUtrInput] = useState('');
  const [payMethodInput, setPayMethodInput] = useState<'upi' | 'cash' | 'upi_cash'>('upi');

  const pitchNameMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of pitches) m.set(p.id, p.name);
    return m;
  }, [pitches]);

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'pending').length,
    [bookings]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filter === 'pending' && b.status !== 'pending') return false;
      if (filter === 'today' && b.booking_date !== todayStr) return false;
      if (filter === 'upcoming' && (b.booking_date < todayStr || b.status === 'cancelled' || b.status === 'no_show')) {
        return false;
      }
      if (q) {
        const hay = `${b.booking_code} ${b.customer_name} ${b.customer_phone} ${b.upi_utr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, filter, query, todayStr]);

  const updateStatus = async (booking: Booking, nextStatus: BookingStatus) => {
    hapticTap(true);
    setBusyId(booking.id);
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: nextStatus })
        .eq('id', booking.id);
      if (error) throw error;
      await onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update booking.');
    } finally {
      setBusyId(null);
    }
  };

  const openPaymentModal = (booking: Booking) => {
    hapticTap();
    setPayModalBooking(booking);
    setPaidInput(String(booking.paid_amount || booking.total_amount));
    setUtrInput(booking.upi_utr || '');
    setPayMethodInput(booking.payment_method);
  };

  const savePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalBooking) return;
    setBusyId(payModalBooking.id);
    try {
      const paid = Math.max(0, Number(paidInput) || 0);
      const payment_status =
        paid >= payModalBooking.total_amount && payModalBooking.total_amount > 0
          ? 'paid'
          : paid > 0
            ? 'partial'
            : 'unpaid';

      const updates: Record<string, unknown> = {
        paid_amount: paid,
        payment_status,
        payment_method: payMethodInput,
        upi_utr: utrInput.trim(),
      };
      // Auto-confirm pending booking once payment is recorded
      if (payModalBooking.status === 'pending' && paid > 0) {
        updates.status = 'confirmed';
      }

      const { error } = await supabase
        .from('bookings')
        .update(updates)
        .eq('id', payModalBooking.id);
      if (error) throw error;

      setPayModalBooking(null);
      await onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not update payment.');
    } finally {
      setBusyId(null);
    }
  };

  const sendWhatsAppConfirm = (booking: Booking) => {
    hapticTap();
    const pitchName = booking.pitches?.name || pitchNameMap.get(booking.pitch_id) || 'Main Turf';
    const msg = buildAdminConfirmWhatsAppMessage(venue, booking, pitchName);
    openExternalUrl(buildWhatsAppUrl(booking.customer_phone, msg));
  };

  const sendWhatsAppReminder = (booking: Booking) => {
    hapticTap();
    const pitchName = booking.pitches?.name || pitchNameMap.get(booking.pitch_id) || 'Main Turf';
    const msg = buildAdminReminderWhatsAppMessage(venue, booking, pitchName);
    openExternalUrl(buildWhatsAppUrl(booking.customer_phone, msg));
  };

  return (
    <div className="space-y-4">
      {/* Search + Filter Pills */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player, phone, Booking ID or UTR..."
            className="w-full rounded-2xl border border-white/10 bg-zinc-900/90 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {(
            [
              { key: 'pending', label: `Pending (${pendingCount})` },
              { key: 'today', label: 'Today' },
              { key: 'upcoming', label: 'Upcoming' },
              { key: 'all', label: 'All' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  hapticTap();
                  setFilter(tab.key);
                }}
                className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                    : 'border-white/10 bg-zinc-900/80 text-zinc-300 hover:border-white/25'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Booking Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] p-10 text-center">
          <p className="text-sm font-semibold text-zinc-300">No bookings in this view</p>
          <p className="text-xs text-zinc-500 mt-1">
            {filter === 'pending'
              ? 'All caught up! New website bookings appear here in real time.'
              : 'Try switching filters or add a walk-in booking from the Slots tab.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const pitchName = b.pitches?.name || pitchNameMap.get(b.pitch_id) || 'Main Turf';
            const balance = Math.max(0, b.total_amount - b.paid_amount);
            const busy = busyId === b.id;

            return (
              <div
                key={b.id}
                className="rounded-3xl border border-white/10 bg-zinc-950/95 p-4 space-y-3 shadow-lg"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-sm text-white">
                        {b.customer_name}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          STATUS_STYLE[b.status]
                        }`}
                      >
                        {b.status.replace('_', ' ')}
                      </span>
                      <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-400 uppercase">
                        {b.source}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-300 font-semibold mt-1">
                      {formatDisplayDate(b.booking_date)} · {formatSlotRange(b.start_hour, b.duration_hours)}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {pitchName} · ID: <span className="text-zinc-300 font-mono">{b.booking_code}</span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-display font-bold text-base text-white">
                      {formatINR(b.total_amount)}
                    </p>
                    <p
                      className={`text-[11px] font-semibold ${
                        balance === 0 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {balance === 0 ? 'Paid Full' : `Due ${formatINR(balance)}`}
                    </p>
                  </div>
                </div>

                {/* Details strip */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-white/[0.03] border border-white/5 px-3 py-2 text-[11px] text-zinc-300">
                  <span>Mode: {formatPaymentMethodLabel(b.payment_method)}</span>
                  <span>·</span>
                  <span>Paid: {formatINR(b.paid_amount)}</span>
                  {b.upi_utr && (
                    <>
                      <span>·</span>
                      <span className="text-emerald-300 font-mono">UTR: {b.upi_utr}</span>
                    </>
                  )}
                  {b.customer_notes && (
                    <p className="w-full text-zinc-400 mt-0.5">Note: {b.customer_notes}</p>
                  )}
                </div>

                {/* Primary Actions */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {b.status === 'pending' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateStatus(b, 'confirmed')}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-2 text-xs font-bold text-zinc-950 transition cursor-pointer"
                    >
                      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      <span>Approve</span>
                    </button>
                  )}

                  {b.status !== 'cancelled' && b.status !== 'no_show' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openPaymentModal(b)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 py-2 text-xs font-bold text-emerald-300 transition cursor-pointer"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      <span>{balance === 0 ? 'Edit Pay' : 'Mark Paid'}</span>
                    </button>
                  )}

                  {b.status === 'confirmed' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateStatus(b, 'completed')}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/15 hover:bg-sky-500/25 py-2 text-xs font-bold text-sky-300 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completed</span>
                    </button>
                  )}

                  {(b.status === 'pending' || b.status === 'confirmed') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm(`Cancel booking ${b.booking_code} and free the slot?`)) {
                          updateStatus(b, 'cancelled');
                        }
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 py-2 text-xs font-bold text-rose-300 transition cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  )}
                </div>

                {/* WhatsApp + Call Strip */}
                <div className="flex flex-wrap gap-2 pt-1 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => sendWhatsAppConfirm(b)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366]/15 border border-[#25D366]/35 hover:bg-[#25D366]/25 py-2 px-2.5 text-[11px] font-bold text-[#4ade80] transition cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WA Confirm</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => sendWhatsAppReminder(b)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 py-2 px-2.5 text-[11px] font-semibold text-zinc-200 transition cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5 text-amber-300" />
                    <span>WA Reminder</span>
                  </button>
                  <a
                    href={`tel:${b.customer_phone}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 py-2 px-3 text-[11px] font-semibold text-zinc-200 transition"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Call</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Payment Recording Modal */}
      {payModalBooking && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
          <form
            onSubmit={savePayment}
            className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0c1711] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-white">Record Payment</h3>
                <p className="text-xs text-zinc-400">
                  {payModalBooking.customer_name} · Total {formatINR(payModalBooking.total_amount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayModalBooking(null)}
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
                  onClick={() => setPayMethodInput(m)}
                  className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                    payMethodInput === m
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
                  onClick={() => setPaidInput(String(payModalBooking.total_amount))}
                  className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 cursor-pointer"
                >
                  Full ({formatINR(payModalBooking.total_amount)})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPaidInput(String(Math.round(payModalBooking.total_amount * 0.5)))
                  }
                  className="rounded-lg bg-white/5 border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 cursor-pointer"
                >
                  50% ({formatINR(Math.round(payModalBooking.total_amount * 0.5))})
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
              disabled={busyId === payModalBooking.id}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 py-3 text-sm font-bold text-zinc-950 cursor-pointer"
            >
              {busyId === payModalBooking.id && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Payment & Confirm</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
