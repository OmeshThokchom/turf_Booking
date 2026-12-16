import { useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import type { VenueSettings } from '@shared';
import { hapticTap } from '../../lib/native';
import { saveVenueSettings } from '../../services/adminService';

interface VenueSettingsFormProps {
  venue: VenueSettings;
  onSaved: (msg: string) => Promise<void>;
}

export function VenueSettingsForm({ venue, onSaved }: VenueSettingsFormProps) {
  const [form, setForm] = useState<VenueSettings>(venue);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    hapticTap(true);
    setSaving(true);
    try {
      await saveVenueSettings(form);
      await onSaved('Venue settings saved & live on website!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save venue settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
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
        disabled={saving}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 py-3 text-sm font-bold text-zinc-950 cursor-pointer"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        <span>Save Venue Settings</span>
      </button>
    </form>
  );
}
