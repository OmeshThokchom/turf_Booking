import { useState } from 'react';
import { Check, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import type { Pitch, TrainingProgram, VenueSettings } from '@shared';
import { supabase } from '../lib/supabase';
import { hapticTap } from '../lib/native';

interface SettingsTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  programs: TrainingProgram[];
  onRefresh: () => Promise<void>;
}

export function SettingsTab({ venue, pitches, programs, onRefresh }: SettingsTabProps) {
  const [form, setForm] = useState<VenueSettings>(venue);
  const [savingVenue, setSavingVenue] = useState(false);
  const [savedToast, setSavedToast] = useState('');

  // Editable Pitches state
  const [pitchDrafts, setPitchDrafts] = useState<Pitch[]>(pitches);
  const [savingPitchId, setSavingPitchId] = useState<string | null>(null);
  const [addingPitch, setAddingPitch] = useState(false);

  // Editable Programs state
  const [programDrafts, setProgramDrafts] = useState<TrainingProgram[]>(programs);
  const [savingProgId, setSavingProgId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 2500);
  };

  const saveVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    hapticTap(true);
    setSavingVenue(true);
    try {
      const { error } = await supabase
        .from('venue_settings')
        .update({
          name: form.name.trim(),
          short_name: form.short_name.trim(),
          tagline: form.tagline.trim(),
          description: form.description.trim(),
          address: form.address.trim(),
          maps_url: form.maps_url.trim(),
          whatsapp_number: form.whatsapp_number.replace(/\D/g, ''),
          contact_phone: form.contact_phone.trim(),
          upi_id: form.upi_id.trim(),
          upi_payee_name: form.upi_payee_name.trim(),
          open_hour: Number(form.open_hour),
          close_hour: Number(form.close_hour),
          floodlight_start_hour: Number(form.floodlight_start_hour),
          advance_percent: Number(form.advance_percent),
          allow_cash_booking: form.allow_cash_booking,
          auto_confirm_cash: form.auto_confirm_cash,
          booking_window_days: Number(form.booking_window_days),
          cancellation_policy: form.cancellation_policy.trim(),
        })
        .eq('id', 1);
      if (error) throw error;
      await onRefresh();
      showToast('Venue settings saved & live on website!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save venue settings.');
    } finally {
      setSavingVenue(false);
    }
  };

  const savePitch = async (pitch: Pitch) => {
    hapticTap(true);
    setSavingPitchId(pitch.id);
    try {
      const { error } = await supabase
        .from('pitches')
        .update({
          name: pitch.name.trim(),
          size_label: pitch.size_label.trim(),
          description: pitch.description.trim(),
          day_price: Number(pitch.day_price),
          night_price: Number(pitch.night_price),
          weekend_day_price: Number(pitch.weekend_day_price),
          weekend_night_price: Number(pitch.weekend_night_price),
          is_active: pitch.is_active,
        })
        .eq('id', pitch.id);
      if (error) throw error;
      await onRefresh();
      showToast(`Saved ${pitch.name}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update pitch.');
    } finally {
      setSavingPitchId(null);
    }
  };

  const addNewPitch = async () => {
    setAddingPitch(true);
    try {
      const idx = pitchDrafts.length + 1;
      const { data, error } = await supabase
        .from('pitches')
        .insert({
          name: `ILSA Pitch ${idx}`,
          slug: `ilsa-pitch-${Date.now()}`,
          size_label: '5v5 Artificial Turf',
          description: 'Floodlit artificial turf pitch.',
          day_price: 800,
          night_price: 1200,
          weekend_day_price: 1000,
          weekend_night_price: 1400,
          sort_order: idx,
        })
        .select()
        .single();
      if (error) throw error;
      if (data) setPitchDrafts((prev) => [...prev, data as Pitch]);
      await onRefresh();
      showToast('New pitch added!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to add pitch.');
    } finally {
      setAddingPitch(false);
    }
  };

  const saveProgram = async (prog: TrainingProgram) => {
    setSavingProgId(prog.id);
    try {
      const { error } = await supabase
        .from('training_programs')
        .update({
          title: prog.title.trim(),
          schedule: prog.schedule.trim(),
          price_label: prog.price_label.trim(),
          description: prog.description.trim(),
          is_active: prog.is_active,
        })
        .eq('id', prog.id);
      if (error) throw error;
      await onRefresh();
      showToast(`Saved ${prog.title}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save program.');
    } finally {
      setSavingProgId(null);
    }
  };

  const addProgram = async () => {
    const { data, error } = await supabase
      .from('training_programs')
      .insert({
        title: 'New Training Batch',
        schedule: 'Mon – Fri · 4:00 PM – 5:30 PM',
        price_label: 'Contact for Fees',
        description: 'Football coaching and fitness conditioning session.',
        sort_order: programDrafts.length + 1,
      })
      .select()
      .single();
    if (!error && data) {
      setProgramDrafts((prev) => [...prev, data as TrainingProgram]);
      await onRefresh();
      showToast('Program added!');
    }
  };

  const deleteProgram = async (id: string) => {
    if (!window.confirm('Delete this program?')) return;
    const { error } = await supabase.from('training_programs').delete().eq('id', id);
    if (!error) {
      setProgramDrafts((prev) => prev.filter((p) => p.id !== id));
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6 pb-6">
      {savedToast && (
        <div className="sticky top-16 z-30 flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-950/95 px-4 py-2.5 text-xs font-bold text-emerald-300 shadow-lg">
          <Check className="w-4 h-4" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* 1. Venue, WhatsApp & UPI Settings */}
      <form
        onSubmit={saveVenue}
        className="rounded-3xl border border-white/10 bg-zinc-950/90 p-5 space-y-4"
      >
        <div>
          <h3 className="font-display font-bold text-white text-base">
            Venue, UPI & WhatsApp Settings
          </h3>
          <p className="text-xs text-zinc-400">
            Stored in Supabase — updates the public booking website immediately.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Arena Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Short Code</label>
            <input
              type="text"
              value={form.short_name}
              onChange={(e) => setForm({ ...form, short_name: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              WhatsApp Number (with 91)
            </label>
            <input
              type="tel"
              value={form.whatsapp_number}
              onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
              placeholder="919876543210"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-emerald-300 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              Display Contact Phone
            </label>
            <input
              type="text"
              value={form.contact_phone}
              onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              UPI ID (for Dynamic QR & Pay Link)
            </label>
            <input
              type="text"
              value={form.upi_id}
              onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
              placeholder="yourname@okaxis"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-emerald-300 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              UPI Payee Name
            </label>
            <input
              type="text"
              value={form.upi_payee_name}
              onChange={(e) => setForm({ ...form, upi_payee_name: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Open Hr (0-23)</label>
            <input
              type="number"
              min={0}
              max={23}
              value={form.open_hour}
              onChange={(e) => setForm({ ...form, open_hour: Number(e.target.value) })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Close Hr (1-24)</label>
            <input
              type="number"
              min={1}
              max={24}
              value={form.close_hour}
              onChange={(e) => setForm({ ...form, close_hour: Number(e.target.value) })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Lights Hr</label>
            <input
              type="number"
              min={0}
              max={23}
              value={form.floodlight_start_hour}
              onChange={(e) => setForm({ ...form, floodlight_start_hour: Number(e.target.value) })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">UPI Advance %</label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.advance_percent}
              onChange={(e) => setForm({ ...form, advance_percent: Number(e.target.value) })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.allow_cash_booking}
              onChange={(e) => setForm({ ...form, allow_cash_booking: e.target.checked })}
              className="accent-emerald-500 w-4 h-4"
            />
            <span>Allow Cash at Turf bookings</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.auto_confirm_cash}
              onChange={(e) => setForm({ ...form, auto_confirm_cash: e.target.checked })}
              className="accent-emerald-500 w-4 h-4"
            />
            <span>Auto-confirm cash bookings</span>
          </label>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Address</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
            Cancellation / Reschedule Policy
          </label>
          <textarea
            rows={2}
            value={form.cancellation_policy}
            onChange={(e) => setForm({ ...form, cancellation_policy: e.target.value })}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          disabled={savingVenue}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 py-3 text-sm font-bold text-zinc-950 cursor-pointer"
        >
          {savingVenue ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Save Venue Settings</span>
        </button>
      </form>

      {/* 2. Pitches & Hourly Pricing */}
      <div className="rounded-3xl border border-white/10 bg-zinc-950/90 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-white text-base">Pitches & Hourly Rates</h3>
            <p className="text-xs text-zinc-400">Edit day, floodlight night, and weekend rates (₹/hr)</p>
          </div>
          <button
            type="button"
            disabled={addingPitch}
            onClick={addNewPitch}
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Pitch</span>
          </button>
        </div>

        <div className="space-y-4">
          {pitchDrafts.map((pitch, idx) => (
            <div
              key={pitch.id}
              className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-3"
            >
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={pitch.name}
                  onChange={(e) =>
                    setPitchDrafts((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p))
                    )
                  }
                  className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm font-bold text-white"
                />
                <input
                  type="text"
                  value={pitch.size_label}
                  onChange={(e) =>
                    setPitchDrafts((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, size_label: e.target.value } : p))
                    )
                  }
                  className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-zinc-200"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Weekday Day ₹</label>
                  <input
                    type="number"
                    value={pitch.day_price}
                    onChange={(e) =>
                      setPitchDrafts((prev) =>
                        prev.map((p, i) =>
                          i === idx ? { ...p, day_price: Number(e.target.value) } : p
                        )
                      )
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/60 px-2.5 py-1.5 text-sm font-semibold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Weekday Night ₹</label>
                  <input
                    type="number"
                    value={pitch.night_price}
                    onChange={(e) =>
                      setPitchDrafts((prev) =>
                        prev.map((p, i) =>
                          i === idx ? { ...p, night_price: Number(e.target.value) } : p
                        )
                      )
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/60 px-2.5 py-1.5 text-sm font-semibold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Weekend Day ₹</label>
                  <input
                    type="number"
                    value={pitch.weekend_day_price}
                    onChange={(e) =>
                      setPitchDrafts((prev) =>
                        prev.map((p, i) =>
                          i === idx ? { ...p, weekend_day_price: Number(e.target.value) } : p
                        )
                      )
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/60 px-2.5 py-1.5 text-sm font-semibold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Weekend Night ₹</label>
                  <input
                    type="number"
                    value={pitch.weekend_night_price}
                    onChange={(e) =>
                      setPitchDrafts((prev) =>
                        prev.map((p, i) =>
                          i === idx ? { ...p, weekend_night_price: Number(e.target.value) } : p
                        )
                      )
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/60 px-2.5 py-1.5 text-sm font-semibold text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pitch.is_active}
                    onChange={(e) =>
                      setPitchDrafts((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, is_active: e.target.checked } : p))
                      )
                    }
                    className="accent-emerald-500 w-4 h-4"
                  />
                  <span>Visible on website</span>
                </label>

                <button
                  type="button"
                  disabled={savingPitchId === pitch.id}
                  onClick={() => savePitch(pitch)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3.5 py-1.5 text-xs font-bold text-zinc-950 cursor-pointer"
                >
                  {savingPitchId === pitch.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Save Pitch</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Training & Fitness Programs */}
      <div className="rounded-3xl border border-white/10 bg-zinc-950/90 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-white text-base">
              Training & Fitness Programs
            </h3>
            <p className="text-xs text-zinc-400">Displayed on the ILSA website with WhatsApp enquiry</p>
          </div>
          <button
            type="button"
            onClick={addProgram}
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        <div className="space-y-3">
          {programDrafts.map((prog, idx) => (
            <div
              key={prog.id}
              className="rounded-2xl border border-white/10 bg-black/40 p-3.5 space-y-2.5"
            >
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={prog.title}
                  onChange={(e) =>
                    setProgramDrafts((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, title: e.target.value } : p))
                    )
                  }
                  className="rounded-xl border border-white/15 bg-black/60 px-3 py-1.5 text-sm font-bold text-white"
                />
                <input
                  type="text"
                  value={prog.price_label}
                  onChange={(e) =>
                    setProgramDrafts((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, price_label: e.target.value } : p))
                    )
                  }
                  className="rounded-xl border border-white/15 bg-black/60 px-3 py-1.5 text-xs text-emerald-300"
                />
              </div>
              <input
                type="text"
                value={prog.schedule}
                onChange={(e) =>
                  setProgramDrafts((prev) =>
                    prev.map((p, i) => (i === idx ? { ...p, schedule: e.target.value } : p))
                  )
                }
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-1.5 text-xs text-zinc-200"
              />
              <textarea
                rows={2}
                value={prog.description}
                onChange={(e) =>
                  setProgramDrafts((prev) =>
                    prev.map((p, i) => (i === idx ? { ...p, description: e.target.value } : p))
                  )
                }
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-1.5 text-xs text-zinc-300"
              />
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => deleteProgram(prog.id)}
                  className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
                <button
                  type="button"
                  disabled={savingProgId === prog.id}
                  onClick={() => saveProgram(prog)}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  {savingProgId === prog.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Save</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
