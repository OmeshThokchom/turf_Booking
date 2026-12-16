import { useState } from 'react';
import { Loader2, Plus, Save } from 'lucide-react';
import type { Pitch } from '@shared';
import { hapticTap } from '../../lib/native';
import { createPitch, updatePitch } from '../../services/adminService';

interface PitchPricingManagerProps {
  initialPitches: Pitch[];
  onSaved: (msg: string) => Promise<void>;
}

export function PitchPricingManager({ initialPitches, onSaved }: PitchPricingManagerProps) {
  const [drafts, setDrafts] = useState<Pitch[]>(initialPitches);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const patchDraft = (idx: number, patch: Partial<Pitch>) => {
    setDrafts((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const handleSave = async (pitch: Pitch) => {
    hapticTap(true);
    setSavingId(pitch.id);
    try {
      await updatePitch(pitch);
      await onSaved(`Saved ${pitch.name}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update pitch.');
    } finally {
      setSavingId(null);
    }
  };

  const handleAdd = async () => {
    setAdding(true);
    try {
      const created = await createPitch(drafts.length + 1);
      setDrafts((prev) => [...prev, created]);
      await onSaved('New pitch added!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to add pitch.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-zinc-950/90 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-white text-base">Pitches & Hourly Rates</h3>
          <p className="text-xs text-zinc-400">
            Edit day, floodlight night, and weekend rates (₹/hr)
          </p>
        </div>
        <button
          type="button"
          disabled={adding}
          onClick={handleAdd}
          className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Pitch</span>
        </button>
      </div>

      <div className="space-y-4">
        {drafts.map((pitch, idx) => (
          <div
            key={pitch.id}
            className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-3"
          >
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={pitch.name}
                onChange={(e) => patchDraft(idx, { name: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm font-bold text-white"
              />
              <input
                type="text"
                value={pitch.size_label}
                onChange={(e) => patchDraft(idx, { size_label: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-zinc-200"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { key: 'day_price', label: 'Weekday Day ₹' },
                  { key: 'night_price', label: 'Weekday Night ₹' },
                  { key: 'weekend_day_price', label: 'Weekend Day ₹' },
                  { key: 'weekend_night_price', label: 'Weekend Night ₹' },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label className="block text-[10px] text-zinc-400 mb-1">{field.label}</label>
                  <input
                    type="number"
                    value={pitch[field.key]}
                    onChange={(e) => patchDraft(idx, { [field.key]: Number(e.target.value) })}
                    className="w-full rounded-xl border border-white/15 bg-black/60 px-2.5 py-1.5 text-sm font-semibold text-white"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pitch.is_active}
                  onChange={(e) => patchDraft(idx, { is_active: e.target.checked })}
                  className="accent-emerald-500 w-4 h-4"
                />
                <span>Visible on website</span>
              </label>

              <button
                type="button"
                disabled={savingId === pitch.id}
                onClick={() => handleSave(pitch)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3.5 py-1.5 text-xs font-bold text-zinc-950 cursor-pointer"
              >
                {savingId === pitch.id ? (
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
  );
}
