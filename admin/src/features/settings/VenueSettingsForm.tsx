import { useState } from 'react';
import { Building2, Loader2, Save } from 'lucide-react';
import type { VenueSettings } from '@shared';
import { hapticTap } from '../../lib/native';
import { useDialog } from '../../components/ui/DialogProvider';
import { saveVenueSettings } from '../../services/adminService';

interface VenueSettingsFormProps {
  venue: VenueSettings;
  onSaved: (msg: string) => Promise<void>;
}

export function VenueSettingsForm({ venue, onSaved }: VenueSettingsFormProps) {
  const { toast } = useDialog();
  const [form, setForm] = useState<VenueSettings>(venue);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    hapticTap(true);
    setSaving(true);
    try {
      await saveVenueSettings(form);
      await onSaved('Venue settings saved');
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Failed to save venue settings',
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-5 space-y-4"
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] text-[#2bb673]">
          <Building2 className="w-4 h-4" strokeWidth={1.7} />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-[#ededed]">Venue, UPI and WhatsApp</h3>
          <p className="text-xs text-[#85858b] mt-0.5">
            Updates sync directly to the public booking website.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Arena name</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Short code</label>
          <input
            type="text"
            value={form.short_name}
            onChange={(e) => setForm({ ...form, short_name: e.target.value })}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed]"
          />
        </div>

        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">WhatsApp number (with 91)</label>
          <input
            type="tel"
            value={form.whatsapp_number}
            onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
            placeholder="919876543210"
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm text-[#ededed]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Display contact phone</label>
          <input
            type="text"
            value={form.contact_phone}
            onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm text-[#ededed]"
          />
        </div>

        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">UPI ID</label>
          <input
            type="text"
            value={form.upi_id}
            onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
            placeholder="yourname@okaxis"
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm text-[#ededed]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">UPI payee name</label>
          <input
            type="text"
            value={form.upi_payee_name}
            onChange={(e) => setForm({ ...form, upi_payee_name: e.target.value })}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Open hr</label>
          <input
            type="number"
            min={0}
            max={23}
            value={form.open_hour}
            onChange={(e) => setForm({ ...form, open_hour: Number(e.target.value) })}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm text-[#ededed]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Close hr</label>
          <input
            type="number"
            min={1}
            max={24}
            value={form.close_hour}
            onChange={(e) => setForm({ ...form, close_hour: Number(e.target.value) })}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm text-[#ededed]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Floodlights hr</label>
          <input
            type="number"
            min={0}
            max={23}
            value={form.floodlight_start_hour}
            onChange={(e) => setForm({ ...form, floodlight_start_hour: Number(e.target.value) })}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm text-[#ededed]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">UPI advance %</label>
          <input
            type="number"
            min={0}
            max={100}
            value={form.advance_percent}
            onChange={(e) => setForm({ ...form, advance_percent: Number(e.target.value) })}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 font-mono-num text-sm text-[#ededed]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-5 pt-1">
        <label className="inline-flex items-center gap-2 text-xs text-[#ededed] cursor-pointer">
          <input
            type="checkbox"
            checked={form.allow_cash_booking}
            onChange={(e) => setForm({ ...form, allow_cash_booking: e.target.checked })}
            className="accent-[#2bb673] w-4 h-4"
          />
          <span>Allow cash at turf bookings</span>
        </label>

        <label className="inline-flex items-center gap-2 text-xs text-[#ededed] cursor-pointer">
          <input
            type="checkbox"
            checked={form.auto_confirm_cash}
            onChange={(e) => setForm({ ...form, auto_confirm_cash: e.target.checked })}
            className="accent-[#2bb673] w-4 h-4"
          />
          <span>Auto-confirm cash bookings</span>
        </label>
      </div>

      <div>
        <label className="block text-xs text-[#a1a1a6] mb-1.5">Address</label>
        <input
          type="text"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed]"
        />
      </div>

      <div>
        <label className="block text-xs text-[#a1a1a6] mb-1.5">Cancellation policy</label>
        <textarea
          rows={2}
          value={form.cancellation_policy}
          onChange={(e) => setForm({ ...form, cancellation_policy: e.target.value })}
          className="w-full rounded-lg border border-white/[0.1] bg-[#141415] p-3 text-sm text-[#ededed]"
        />
      </div>

      <div className="flex justify-end pt-2 border-t border-white/[0.06]">
        <button
          type="submit"
          disabled={saving}
          className="h-9 w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ededed] hover:bg-white disabled:opacity-60 px-4 text-xs font-semibold text-[#111214] transition-colors cursor-pointer"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.8} />
          ) : (
            <Save className="w-3.5 h-3.5" strokeWidth={1.8} />
          )}
          <span>Save venue settings</span>
        </button>
      </div>
    </form>
  );
}
