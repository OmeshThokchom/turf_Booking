import { useEffect, useMemo, useState } from 'react';
import { IndianRupee, PackageCheck, ShoppingBag } from 'lucide-react';
import { formatINR, normalizeBookingAddons, sumSelectedAddons, type Booking, type BookingAddon } from '@shared';
import { AddonsManager } from '../settings/AddonsManager';
import { CreateAddonModal } from './CreateAddonModal';

interface AddonsTabProps {
  addons: BookingAddon[];
  bookings: Booking[];
  onRefresh: () => Promise<void>;
}

export function AddonsTab({ addons, bookings, onRefresh }: AddonsTabProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [savedToast, setSavedToast] = useState('');

  useEffect(() => {
    if (!savedToast) return;
    const t = window.setTimeout(() => setSavedToast(''), 2400);
    return () => window.clearTimeout(t);
  }, [savedToast]);

  const metrics = useMemo(() => {
    let activeCount = 0;
    for (const a of addons) {
      if (a.is_active) activeCount++;
    }

    let bookingsWithGear = 0;
    let totalUnitsRented = 0;
    let totalGearRevenue = 0;

    for (const b of bookings) {
      if (b.status === 'cancelled' || b.status === 'no_show') continue;
      const list = normalizeBookingAddons(b.addons);
      if (list.length === 0) continue;
      bookingsWithGear++;
      for (const item of list) totalUnitsRented += item.qty;
      totalGearRevenue += b.addons_amount ?? sumSelectedAddons(list);
    }

    return { activeCount, bookingsWithGear, totalUnitsRented, totalGearRevenue };
  }, [addons, bookings]);

  const handleSaved = async (msg: string) => {
    await onRefresh();
    setSavedToast(msg);
  };

  return (
    <div className="space-y-5">
      {savedToast && (
        <div className="rounded-xl border border-[#2bb673]/30 bg-[#18221c] px-4 py-2.5 text-xs font-medium text-[#7ee0ae]">
          {savedToast}
        </div>
      )}

      {/* Executive Gear KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="admin-glass rounded-xl border border-white/[0.08] bg-[#18191d] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#85858b]">Active gear items</p>
            <p className="font-mono-num text-xl font-semibold text-white mt-1">
              {metrics.activeCount}
              <span className="text-xs font-normal text-[#74767e]"> / {addons.length}</span>
            </p>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#121316] text-[#2bb673]">
            <ShoppingBag className="w-4 h-4" strokeWidth={1.7} />
          </span>
        </div>

        <div className="admin-glass rounded-xl border border-white/[0.08] bg-[#18191d] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#85858b]">Gear units booked</p>
            <p className="font-mono-num text-xl font-semibold text-white mt-1">
              {metrics.totalUnitsRented}
              <span className="text-xs font-normal text-[#74767e]">
                {' '}
                across {metrics.bookingsWithGear} matches
              </span>
            </p>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#121316] text-[#4cc38a]">
            <PackageCheck className="w-4 h-4" strokeWidth={1.7} />
          </span>
        </div>

        <div className="admin-glass rounded-xl border border-white/[0.08] bg-[#18191d] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#85858b]">Add-on revenue</p>
            <p className="font-mono-num text-xl font-semibold text-[#4cc38a] mt-1">
              {formatINR(metrics.totalGearRevenue)}
            </p>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#121316] text-[#eab354]">
            <IndianRupee className="w-4 h-4" strokeWidth={1.7} />
          </span>
        </div>
      </div>

      {/* Add-ons Catalog Manager */}
      <AddonsManager
        initialAddons={addons}
        onSaved={handleSaved}
        onOpenCreate={() => setCreateOpen(true)}
      />

      {/* Quick Floating Create Button Fallback on Empty State */}
      <CreateAddonModal
        open={createOpen}
        nextSortOrder={addons.length + 1}
        onClose={() => setCreateOpen(false)}
        onCreated={async (created) => {
          await handleSaved(`Added ${created.name} (${formatINR(created.price)}/${created.unit_label})`);
        }}
      />
    </div>
  );
}
