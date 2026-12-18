import { useState } from 'react';
import { Dumbbell, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import type { TrainingProgram } from '@shared';
import { useDialog } from '../../components/ui/DialogProvider';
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
  const { confirm, toast } = useDialog();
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
      toast({
        message: err instanceof Error ? err.message : 'Failed to save program',
        tone: 'error',
      });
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
      toast({
        message: err instanceof Error ? err.message : 'Failed to add program',
        tone: 'error',
      });
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await confirm({
      title: 'Delete training program?',
      description: 'This will remove the program from the public Training Academy page.',
      confirmLabel: 'Delete program',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteTrainingProgram(id);
      setDrafts((prev) => prev.filter((p) => p.id !== id));
      await onSaved('Program removed');
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Failed to delete program',
        tone: 'error',
      });
    }
  };

  return (
    <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] text-[#2bb673]">
            <Dumbbell className="w-4 h-4" strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#ededed] truncate">Training programs</h3>
            <p className="text-xs text-[#85858b] mt-0.5 truncate">Shown on the website with WhatsApp enquiry</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="h-9 shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#232325] hover:bg-[#2b2b2e] px-3.5 text-xs font-medium text-[#ededed] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.8} />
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
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => handleDelete(prog.id)}
                className="h-9 inline-flex items-center gap-1.5 rounded-xl border border-[#e5484d]/25 bg-[#e5484d]/10 hover:bg-[#e5484d]/20 px-3 text-xs font-medium text-[#f07175] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>Delete</span>
              </button>
              <button
                type="button"
                disabled={savingId === prog.id}
                onClick={() => handleSave(prog)}
                className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[#ededed] hover:bg-white disabled:opacity-60 px-3.5 text-xs font-semibold text-[#111214] transition-colors cursor-pointer"
              >
                {savingId === prog.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.8} />
                ) : (
                  <Save className="w-3.5 h-3.5" strokeWidth={1.8} />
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
