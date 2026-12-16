import { useEffect, useMemo, useState } from 'react';
import { Ban, Calendar, Loader2, LockOpen, Plus, X } from 'lucide-react';
import {
  addDaysToDateStr,
  calculateRangeTotal,
  formatDisplayDate,
  formatHour,
  formatINR,
  formatShortDay,
  getHourlyPrice,
  getIstNow,
  type Booking,
  type BookingSource,
  type PaymentMethod,
  type Pitch,
  type SlotReservation,
  type VenueSettings,
} from '@shared';
import { supabase } from '../lib/supabase';
import { hapticTap } from '../lib/native';

interface SlotsTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  bookings: Booking[];
  onRefresh: () => Promise<void>;
}

export function SlotsTab({ venue, pitches, bookings, onRefresh }: SlotsTabProps) {
  const istNow = useMemo(() => getIstNow(), []);
  const dateStrip = useMemo(
    () => Array.from({ length: 14 }, (_, i) => addDaysToDateStr(istNow.dateStr, i)),
    [istNow.dateStr]
  );

  const [selectedPitchId, setSelectedPitchId] = useState(pitches[0]?.id ?? '');
  const [selectedDate, setSelectedDate] = useState(istNow.dateStr);
  const [reservations, setReservations] = useState<SlotReservation[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Walk-in Booking Modal
  const [walkInHour, setWalkInHour] = useState<number | null>(null);
  const [duration, setDuration] = useState(1);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [paidAmt, setPaidAmt] = useState('0');
  const [source, setSource] = useState<BookingSource>('walk_in');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedPitchId && pitches.length > 0) setSelectedPitchId(pitches[0].id);
  }, [pitches, selectedPitchId]);

  const activePitch = pitches.find((p) => p.id === selectedPitchId) ?? pitches[0];

  const fetchDaySlots = async () => {
    if (!activePitch) return;
    setLoadingSlots(true);
    const { data } = await supabase
      .from('slot_reservations')
      .select('*')
      .eq('pitch_id', activePitch.id)
      .eq('slot_date', selectedDate);
    setReservations((data as SlotReservation[]) || []);
    setLoadingSlots(false);
  };

  useEffect(() => {
    fetchDaySlots();
  }, [activePitch?.id, selectedDate, bookings]);

  const hours = useMemo(() => {
    const arr: number[] = [];
    for (let h = venue.open_hour; h < venue.close_hour; h++) arr.push(h);
    return arr;
  }, [venue.open_hour, venue.close_hour]);

  const resByHour = useMemo(() => {
    const m = new Map<number, SlotReservation>();
    for (const r of reservations) m.set(r.slot_hour, r);
    return m;
  }, [reservations]);

  const bookingById = useMemo(() => {
    const m = new Map<string, Booking>();
    for (const b of bookings) m.set(b.id, b);
    return m;
  }, [bookings]);

  const openWalkIn = (hour: number) => {
    hapticTap();
    setWalkInHour(hour);
    setDuration(1);
    setCustName('');
    setCustPhone('');
    setPayMethod('cash');
    setNotes('');
    if (activePitch) {
      const price = getHourlyPrice(activePitch, selectedDate, hour, venue.floodlight_start_hour);
      setPaidAmt(String(price));
    }
  };

  const handleToggleBlock = async (hour: number) => {
    if (!activePitch) return;
    hapticTap(true);
    const existing = resByHour.get(hour);
    let reason = 'Maintenance / Training Block';
    if (!existing) {
      const input = window.prompt('Block reason (e.g. Academy Training, Maintenance):', reason);
      if (input === null) return;
      reason = input || reason;
    }

    const { error } = await supabase.rpc('admin_toggle_slot_block', {
      p_pitch_id: activePitch.id,
      p_slot_date: selectedDate,
      p_slot_hour: hour,
      p_reason: reason,
    });
    if (error) {
      alert(error.message);
      return;
    }
    await fetchDaySlots();
  };

  const walkInTotal = useMemo(() => {
    if (!activePitch || walkInHour === null) return 0;
    return calculateRangeTotal(
      activePitch,
      selectedDate,
      walkInHour,
      duration,
      venue.floodlight_start_hour
    );
  }, [activePitch, selectedDate, walkInHour, duration, venue.floodlight_start_hour]);

  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePitch || walkInHour === null) return;
    setSaving(true);
    try {
      const { error } = await supabase.rpc('admin_create_booking', {
        p_pitch_id: activePitch.id,
        p_booking_date: selectedDate,
        p_start_hour: walkInHour,
        p_duration_hours: duration,
        p_customer_name: custName.trim() || 'Walk-in Player',
        p_customer_phone: custPhone.replace(/\D/g, '') || '0000000000',
        p_payment_method: payMethod,
        p_total_amount: walkInTotal,
        p_paid_amount: Math.max(0, Number(paidAmt) || 0),
        p_upi_utr: '',
        p_source: source,
        p_admin_notes: notes.trim(),
      });
      if (error) throw error;
      setWalkInHour(null);
      await onRefresh();
      await fetchDaySlots();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not create walk-in booking.');
    } finally {
      setSaving(false);
    }
  };

  if (!activePitch) {
    return (
      <div className="rounded-3xl border border-white/10 p-6 text-center text-sm text-zinc-400">
        Add a pitch in Settings to manage slots.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Pitch Selector */}
      {pitches.length > 1 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {pitches.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPitchId(p.id)}
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                p.id === activePitch.id
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-white/10 bg-zinc-900 text-zinc-400'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {/* Date Strip */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>{formatDisplayDate(selectedDate)}</span>
          </span>
          {loadingSlots && <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />}
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {dateStrip.map((d, i) => {
            const { weekday, day } = formatShortDay(d);
            const active = d === selectedDate;
            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  hapticTap();
                  setSelectedDate(d);
                }}
                className={`flex min-w-[58px] flex-col items-center rounded-2xl border py-2 px-2 shrink-0 cursor-pointer ${
                  active
                    ? 'border-emerald-400 bg-emerald-500 text-zinc-950 font-bold'
                    : 'border-white/10 bg-zinc-900/80 text-zinc-300'
                }`}
              >
                <span className="text-[10px] uppercase">
                  {i === 0 ? 'Today' : weekday}
                </span>
                <span className="font-display text-lg font-bold leading-tight">{day}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hourly Slot Board */}
      <div className="space-y-2">
        {hours.map((hour) => {
          const res = resByHour.get(hour);
          const booking = res?.booking_id ? bookingById.get(res.booking_id) : undefined;
          const price = getHourlyPrice(activePitch, selectedDate, hour, venue.floodlight_start_hour);

          return (
            <div
              key={hour}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                res?.reservation_type === 'confirmed'
                  ? 'border-emerald-500/30 bg-emerald-950/25'
                  : res?.reservation_type === 'pending'
                    ? 'border-amber-500/35 bg-amber-950/25'
                    : res?.reservation_type === 'blocked'
                      ? 'border-zinc-700 bg-zinc-900/90'
                      : 'border-white/10 bg-zinc-950/80'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm text-white">
                    {formatHour(hour)}
                  </span>
                  <span className="text-[11px] text-zinc-400">{formatINR(price)}</span>
                </div>

                {res ? (
                  <p className="text-xs mt-0.5 truncate">
                    {res.reservation_type === 'blocked' ? (
                      <span className="text-zinc-400">Blocked: {res.block_reason}</span>
                    ) : booking ? (
                      <span
                        className={
                          res.reservation_type === 'pending'
                            ? 'text-amber-300 font-semibold'
                            : 'text-emerald-300 font-semibold'
                        }
                      >
                        {booking.customer_name} ({booking.status}) · {booking.booking_code}
                      </span>
                    ) : (
                      <span className="text-zinc-300 uppercase">{res.reservation_type}</span>
                    )}
                  </p>
                ) : (
                  <p className="text-[11px] text-zinc-500 mt-0.5">Available for booking</p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!res && (
                  <>
                    <button
                      type="button"
                      onClick={() => openWalkIn(hour)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-xs font-bold text-zinc-950 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Book</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBlock(hour)}
                      className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                      title="Block slot"
                    >
                      <Ban className="w-4 h-4" />
                    </button>
                  </>
                )}

                {res?.reservation_type === 'blocked' && (
                  <button
                    type="button"
                    onClick={() => handleToggleBlock(hour)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <LockOpen className="w-3.5 h-3.5" />
                    <span>Unblock</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Walk-In Booking Modal */}
      {walkInHour !== null && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
          <form
            onSubmit={handleCreateWalkIn}
            className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0c1711] p-5 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-white">Walk-in / Phone Booking</h3>
                <p className="text-xs text-emerald-300">
                  {activePitch.name} · {formatDisplayDate(selectedDate)} · {formatHour(walkInHour)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWalkInHour(null)}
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
                      activePitch,
                      selectedDate,
                      walkInHour,
                      dur,
                      venue.floodlight_start_hour
                    );
                    setPaidAmt(String(tot));
                  }}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
                >
                  {[1, 2, 3, 4].map((d) => (
                    <option key={d} value={d} disabled={walkInHour + d > venue.close_hour}>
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
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Payment Mode
                </label>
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
                  Paid Now (Total {formatINR(walkInTotal)})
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
              <span>Confirm Walk-in · {formatINR(walkInTotal)}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
