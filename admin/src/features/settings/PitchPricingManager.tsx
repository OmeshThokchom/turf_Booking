import { useState } from 'react';
import { IndianRupee, Loader2, Plus, Save } from 'lucide-react';
import type { Pitch } from '@shared';
import { hapticTap } from '../../lib/native';
import { useDialog } from '../../components/ui/DialogProvider';
import { createPitch, updatePitch } from '../../services/adminService';

interface PitchPricingManagerProps {
  initialPitches: Pitch[];
  onSaved: (msg: string) => Promise<void>;
}

export function PitchPricingManager({ initialPitches, onSaved }: PitchPricingManagerProps) {
  const { toast } = useDialog();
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
      toast({
        message: err instanceof Error ? err.message : 'Failed to update pitch',
        tone: 'error',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleAdd = async () => {
    setAdding(true);
    try {
      const created = await createPitch(drafts.length + 1);
      setDrafts((prev) => [...prev, created]);
      await onSaved('Pitch added');
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Failed to add pitch',
        tone: 'error',
      });
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] text-[#2bb673]">
            <IndianRupee className="w-4 h-4" strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#ededed] truncate">Pitches &amp; hourly rates</h3>
            <p className="text-xs text-[#85858b] mt-0.5 truncate">Day, floodlight &amp; weekend tariffs</p>
          </div>
        </div>
        <button
          type="button"
          disabled={adding}
          onClick={handleAdd}
          className="h-9 shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#232325] hover:bg-[#2b2b2e] px-3.5 text-xs font-medium text-[#ededed] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.8} />
          <span>Add pitch</span>
        </button>
      </div>

      <div className="space-y-3">
        {drafts.map((pitch, idx) => (
          <div
            key={pitch.id}
            className="rounded-lg border border-white/[0.08] bg-[#141415] p-4 space-y-3"
          >
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={pitch.name}
                onChange={(e) => patchDraft(idx, { name: e.target.value })}
                className="h-9 rounded-lg border border-white/[0.1] bg-[#19191b] px-3 text-sm font-medium text-[#ededed]"
              />
              <input
                type="text"
                value={pitch.size_label}
                onChange={(e) => patchDraft(idx, { size_label: e.target.value })}
                className="h-9 rounded-lg border border-white/[0.1] bg-[#19191b] px-3 text-xs text-[#a1a1a6]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { key: 'day_price', label: 'Weekday day ₹' },
                  { key: 'night_price', label: 'Weekday night ₹' },
                  { key: 'weekend_day_price', label: 'Weekend day ₹' },
                  { key: 'weekend_night_price', label: 'Weekend night ₹' },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label className="block text-[11px] text-[#85858b] mb-1">{field.label}</label>
                  <input
                    type="number"
                    value={pitch[field.key]}
                    onChange={(e) => patchDraft(idx, { [field.key]: Number(e.target.value) })}
                    className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#19191b] px-2.5 font-mono-num text-sm text-[#ededed]"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#a1a1a6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pitch.is_active}
                  onChange={(e) => patchDraft(idx, { is_active: e.target.checked })}
                  className="accent-[#2bb673] w-4 h-4"
                />
                <span>Visible on website</span>
              </label>

              <button
                type="button"
                disabled={savingId === pitch.id}
                onClick={() => handleSave(pitch)}
                className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[#ededed] hover:bg-white disabled:opacity-60 px-3.5 text-xs font-semibold text-[#111214] transition-colors cursor-pointer"
              >
                {savingId === pitch.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.8} />
                ) : (
                  <Save className="w-3.5 h-3.5" strokeWidth={1.8} />
                )}
                <span>Save pitch</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
