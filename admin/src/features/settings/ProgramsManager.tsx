import { useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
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
      alert(err instanceof Error ? err.message : 'Failed to save program');
    } finally {
      setSavingId(null);
    }
  };

  const handleAdd = async () => {
    try {
      const created = await createTrainingProgram(drafts.length + 1);
      setDrafts((prev) => [...prev, created]);
      await onSaved('Program added');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to add program');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this program?')) return;
    try {
      await deleteTrainingProgram(id);
      setDrafts((prev) => prev.filter((p) => p.id !== id));
      await onSaved('Program removed');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete program');
    }
  };

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-medium text-[#ededed]">Training and fitness programs</h3>
          <p className="text-xs text-[#85858b] mt-0.5">Shown on the website with WhatsApp enquiry</p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="h-8 inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#232325] hover:bg-[#2b2b2e] px-3 text-xs font-medium text-[#ededed] transition-colors duration-150 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Add</span>
        </button>
      </div>

      <div className="space-y-3">
        {drafts.map((prog, idx) => (
          <div
            key={prog.id}
            className="rounded-lg border border-white/[0.08] bg-[#141415] p-4 space-y-2.5"
          >
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={prog.title}
                onChange={(e) => patchDraft(idx, { title: e.target.value })}
                className="h-9 rounded-lg border border-white/[0.1] bg-[#19191b] px-3 text-sm font-medium text-[#ededed]"
              />
              <input
                type="text"
                value={prog.price_label}
                onChange={(e) => patchDraft(idx, { price_label: e.target.value })}
                className="h-9 rounded-lg border border-white/[0.1] bg-[#19191b] px-3 font-mono-num text-xs text-[#a1a1a6]"
              />
            </div>
            <input
              type="text"
              value={prog.schedule}
              onChange={(e) => patchDraft(idx, { schedule: e.target.value })}
              className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#19191b] px-3 font-mono-num text-xs text-[#ededed]"
            />
            <textarea
              rows={2}
              value={prog.description}
              onChange={(e) => patchDraft(idx, { description: e.target.value })}
              className="w-full rounded-lg border border-white/[0.1] bg-[#19191b] p-2.5 text-xs text-[#a1a1a6]"
            />
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => handleDelete(prog.id)}
                className="inline-flex items-center gap-1 text-xs text-[#85858b] hover:text-[#e5484d] transition-colors duration-150 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Delete</span>
              </button>
              <button
                type="button"
                disabled={savingId === prog.id}
                onClick={() => handleSave(prog)}
                className="h-8 inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#232325] hover:bg-[#2b2b2e] px-3 text-xs font-medium text-[#ededed] transition-colors duration-150 cursor-pointer"
              >
                {savingId === prog.id && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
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
