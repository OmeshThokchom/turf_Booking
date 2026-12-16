import { useState } from 'react';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import type { TrainingProgram } from '@shared';
import {
  createTrainingProgram,
  deleteTrainingProgram,
  updateTrainingProgram,
} from '../../services/adminService';

interface ProgramsManagerProps {
  initialPrograms: TrainingProgram[];
  onSaved: (msg: string) => Promise<void>;
}

export function ProgramsManager({ initialPrograms, onSaved }: ProgramsManagerProps) {
  const [drafts, setDrafts] = useState<TrainingProgram[]>(initialPrograms);
  const [savingId, setSavingId] = useState<string | null>(null);

  const patchDraft = (idx: number, patch: Partial<TrainingProgram>) => {
    setDrafts((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const handleSave = async (prog: TrainingProgram) => {
    setSavingId(prog.id);
    try {
      await updateTrainingProgram(prog);
      await onSaved(`Saved ${prog.title}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save program.');
    } finally {
      setSavingId(null);
    }
  };

  const handleAdd = async () => {
    try {
      const created = await createTrainingProgram(drafts.length + 1);
      setDrafts((prev) => [...prev, created]);
      await onSaved('Program added!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to add program.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this program?')) return;
    try {
      await deleteTrainingProgram(id);
      setDrafts((prev) => prev.filter((p) => p.id !== id));
      await onSaved('Program removed.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete program.');
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-zinc-950/90 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-white text-base">
            Training & Fitness Programs
          </h3>
          <p className="text-xs text-zinc-400">
            Displayed on the ILSA website with WhatsApp enquiry
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      <div className="space-y-3">
        {drafts.map((prog, idx) => (
          <div
            key={prog.id}
            className="rounded-2xl border border-white/10 bg-black/40 p-3.5 space-y-2.5"
          >
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={prog.title}
                onChange={(e) => patchDraft(idx, { title: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/60 px-3 py-1.5 text-sm font-bold text-white"
              />
              <input
                type="text"
                value={prog.price_label}
                onChange={(e) => patchDraft(idx, { price_label: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/60 px-3 py-1.5 text-xs text-emerald-300"
              />
            </div>
            <input
              type="text"
              value={prog.schedule}
              onChange={(e) => patchDraft(idx, { schedule: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-1.5 text-xs text-zinc-200"
            />
            <textarea
              rows={2}
              value={prog.description}
              onChange={(e) => patchDraft(idx, { description: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-1.5 text-xs text-zinc-300"
            />
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleDelete(prog.id)}
                className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
              <button
                type="button"
                disabled={savingId === prog.id}
                onClick={() => handleSave(prog)}
                className="inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                {savingId === prog.id ? (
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
  );
}
