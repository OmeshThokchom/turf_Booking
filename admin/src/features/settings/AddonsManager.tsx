import { useEffect, useState } from 'react';
import { Loader2, Plus, Save, ShoppingBag, Trash2 } from 'lucide-react';
import { formatINR, type BookingAddon } from '@shared';
import {
  deleteBookingAddon,
  fetchBookingAddons,
  updateBookingAddon,
} from '../../services/adminService';
import { useDialog } from '../../components/ui/DialogProvider';
import { hapticTap } from '../../lib/native';
import { CreateAddonModal } from '../addons/CreateAddonModal';

interface AddonsManagerProps {
  initialAddons?: BookingAddon[];
  onSaved: (msg: string) => Promise<void>;
  onOpenCreate?: () => void;
}

export function AddonsManager({
  initialAddons = [],
  onSaved,
  onOpenCreate,
}: AddonsManagerProps) {
  const { confirm, toast } = useDialog();
  const [items, setItems] = useState<BookingAddon[]>(() =>
    Array.isArray(initialAddons) ? initialAddons : []
  );
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [internalCreateOpen, setInternalCreateOpen] = useState(false);

  // Sync from parent when non-empty; also self-fetch if parent array is empty (e.g. after HMR)
  useEffect(() => {
    if (Array.isArray(initialAddons) && initialAddons.length > 0) {
      setItems(initialAddons);
      return;
    }
    let active = true;
    setLoading(true);
    fetchBookingAddons()
      .then((rows) => {
        if (active) setItems(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialAddons]);

  const patchItem = (id: string, patch: Partial<BookingAddon>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handleSave = async (addon: BookingAddon) => {
    hapticTap(true);
    setSavingId(addon.id);
    try {
      await updateBookingAddon(addon);
      await onSaved(`Updated ${addon.name} (${formatINR(addon.price)}/${addon.unit_label})`);
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Failed to save add-on',
        tone: 'error',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (addon: BookingAddon) => {
    const ok = await confirm({
      title: `Remove "${addon.name}"?`,
      description:
        'Customers will no longer see this item during checkout. Past bookings that already ordered it remain untouched.',
      confirmLabel: 'Remove item',
      tone: 'danger',
    });
    if (!ok) return;

    hapticTap(true);
    setDeletingId(addon.id);
    try {
      await deleteBookingAddon(addon.id);
      setItems((prev) => prev.filter((it) => it.id !== addon.id));
      await onSaved(`Removed ${addon.name}`);
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Failed to remove add-on',
        tone: 'error',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const inputCls =
    'w-full h-9 rounded-lg border border-white/[0.09] bg-[#141415] px-2.5 text-xs text-[#ededed] focus:border-[#2bb673] focus:outline-none';

  return (
    <>
      <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] text-[#2bb673]">
              <ShoppingBag className="w-4 h-4" strokeWidth={1.7} />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#ededed] truncate">
                Matchday gear add-ons
              </h3>
              <p className="text-xs text-[#85858b] mt-0.5 truncate">
                Boots, jerseys, balls &amp; extras shown before client checkout
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              hapticTap(true);
              if (onOpenCreate) onOpenCreate();
              else setInternalCreateOpen(true);
            }}
            className="h-9 shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2bb673] hover:bg-[#34c780] px-3.5 text-xs font-semibold text-[#0e1411] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Add item</span>
          </button>
        </div>

        {loading && items.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#85858b]">
            <Loader2 className="w-4 h-4 animate-spin text-[#2bb673]" />
            <span>Loading gear catalog...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#141416] p-8 text-center">
            <p className="text-xs font-medium text-[#d4d5dc]">No gear add-ons configured yet</p>
            <p className="text-[11px] text-[#74767e] mt-1">
              Click “Add item” above to offer boots, jerseys, match balls, or water packs.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {items.map((item) => {
              const busy = savingId === item.id;
              const deleting = deletingId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/[0.07] bg-[#141416] p-3.5 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-6">
                      <label className="block text-[10.5px] text-[#85858b] mb-1">Item name</label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => patchItem(item.id, { name: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:col-span-6">
                      <div>
                        <label className="block text-[10.5px] text-[#85858b] mb-1">Price (₹)</label>
                        <input
                          type="number"
                          min={0}
                          value={item.price}
                          onChange={(e) => patchItem(item.id, { price: Number(e.target.value) })}
                          className={`${inputCls} font-mono-num`}
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-[#85858b] mb-1">Unit</label>
                        <input
                          type="text"
                          value={item.unit_label}
                          placeholder="pair / set"
                          onChange={(e) => patchItem(item.id, { unit_label: e.target.value })}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-[#85858b] mb-1">Max qty</label>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={item.max_qty}
                          onChange={(e) => patchItem(item.id, { max_qty: Number(e.target.value) })}
                          className={`${inputCls} font-mono-num`}
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-12">
                      <label className="block text-[10.5px] text-[#85858b] mb-1">Description</label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => patchItem(item.id, { description: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => patchItem(item.id, { is_active: !item.is_active })}
                      className="inline-flex items-center gap-2 text-xs text-[#d4d5dc] cursor-pointer"
                    >
                      <span
                        className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                          item.is_active ? 'bg-[#2bb673] justify-end' : 'bg-[#2b2d33] justify-start'
                        }`}
                      >
                        <span className="h-4 w-4 rounded-full bg-white shadow" />
                      </span>
                      <span>{item.is_active ? 'Active' : 'Hidden'}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deleting || busy}
                        onClick={() => handleDelete(item)}
                        aria-label={`Delete ${item.name}`}
                        title={`Delete ${item.name}`}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#1a1b1f] hover:border-[#e5484d]/40 hover:bg-[#e5484d]/12 text-[#85858b] hover:text-[#f07175] disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {deleting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={busy || deleting}
                        onClick={() => handleSave(item)}
                        className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2bb673] hover:bg-[#34c780] disabled:opacity-60 px-3 text-xs font-semibold text-[#0e1411] transition-colors cursor-pointer"
                      >
                        {busy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" strokeWidth={1.8} />
                        )}
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!onOpenCreate && (
        <CreateAddonModal
          open={internalCreateOpen}
          nextSortOrder={items.length + 1}
          onClose={() => setInternalCreateOpen(false)}
          onCreated={async (created) => {
            setItems((prev) => [...prev, created]);
            await onSaved(`Added ${created.name} (${formatINR(created.price)}/${created.unit_label})`);
          }}
        />
      )}
    </>
  );
}
