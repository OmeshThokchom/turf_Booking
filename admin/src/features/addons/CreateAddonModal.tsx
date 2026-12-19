import { useState } from 'react';
import { Loader2, Plus, ShoppingBag, X } from 'lucide-react';
import type { AddonCategory, BookingAddon } from '@shared';
import { createBookingAddon } from '../../services/adminService';
import { useDialog } from '../../components/ui/DialogProvider';
import { hapticTap } from '../../lib/native';

interface CreateAddonModalProps {
  open: boolean;
  nextSortOrder: number;
  onClose: () => void;
  onCreated: (addon: BookingAddon) => Promise<void>;
}

const CATEGORIES: Array<{ id: AddonCategory; label: string }> = [
  { id: 'footwear', label: 'Footwear (Boots / Studs)' },
  { id: 'apparel', label: 'Apparel (Jerseys / Bibs)' },
  { id: 'equipment', label: 'Equipment (Ball / Gloves)' },
  { id: 'refreshment', label: 'Refreshment (Water / Drinks)' },
  { id: 'gear', label: 'General Gear' },
];

export function CreateAddonModal({
  open,
  nextSortOrder,
  onClose,
  onCreated,
}: CreateAddonModalProps) {
  const { toast } = useDialog();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AddonCategory>('gear');
  const [price, setPrice] = useState('100');
  const [unitLabel, setUnitLabel] = useState('pair');
  const [maxQty, setMaxQty] = useState('10');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({ message: 'Enter an add-on name first', tone: 'error' });
      return;
    }

    hapticTap(true);
    setSaving(true);
    try {
      const created = await createBookingAddon({
        name: name.trim(),
        description: description.trim(),
        category,
        unit_label: unitLabel.trim() || 'item',
        price: Number(price) || 0,
        max_qty: Number(maxQty) || 10,
        sort_order: nextSortOrder,
      });
      setName('');
      setDescription('');
      setPrice('100');
      setUnitLabel('pair');
      setMaxQty('10');
      await onCreated(created);
      onClose();
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Could not create add-on',
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full h-9 rounded-lg border border-white/[0.1] bg-[#131417] px-3 text-xs text-[#ededed] placeholder:text-[#696b73] focus:border-[#2bb673] focus:outline-none';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="admin-glass-modal w-full max-w-md rounded-2xl border border-white/[0.12] bg-[#17181c] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#121316] text-[#2bb673]">
              <ShoppingBag className="w-4 h-4" strokeWidth={1.7} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-white">New matchday add-on</h3>
              <p className="text-[11px] text-[#85858b]">Shown on client booking checkout</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#85858b] hover:bg-white/[0.07] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.7} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-[11px] font-medium text-[#a1a1a6] mb-1">Item name</label>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. Shin Guards Pair"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#a1a1a6] mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AddonCategory)}
              className={inputCls}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-[#a1a1a6] mb-1">Price (₹)</label>
              <input
                type="number"
                min={0}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={`${inputCls} font-mono-num`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#a1a1a6] mb-1">Unit</label>
              <input
                type="text"
                required
                placeholder="pair / set"
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#a1a1a6] mb-1">Max qty</label>
              <input
                type="number"
                min={1}
                max={50}
                required
                value={maxQty}
                onChange={(e) => setMaxQty(e.target.value)}
                className={`${inputCls} font-mono-num`}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#a1a1a6] mb-1">
              Short description
            </label>
            <input
              type="text"
              placeholder="e.g. Lightweight protective guards for turf matches"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl border border-white/[0.1] bg-[#232325] hover:bg-[#2c2d31] px-3.5 text-xs font-medium text-[#d4d5dc] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[#2bb673] hover:bg-[#34c780] disabled:opacity-60 px-4 text-xs font-semibold text-[#0e1411] cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              )}
              <span>Create add-on</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
