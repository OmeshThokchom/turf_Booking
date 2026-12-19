import {
  CircleDot,
  Droplets,
  Footprints,
  Hand,
  Minus,
  Plus,
  Shirt,
  ShoppingBag,
} from 'lucide-react';
import { formatINR, type AddonCategory, type BookingAddon } from '@shared';

interface AddonsStepPickerProps {
  addons: BookingAddon[];
  quantities: Record<string, number>;
  addonsAmount: number;
  onChangeQty: (addonId: string, nextQty: number) => void;
  onClearAll: () => void;
  compact?: boolean;
}

function renderAddonIcon(category: AddonCategory, slug: string) {
  const cls = 'w-4 h-4 shrink-0';
  if (category === 'footwear' || slug.includes('boot')) {
    return <Footprints className={cls} strokeWidth={1.7} />;
  }
  if (category === 'apparel' || slug.includes('jersey') || slug.includes('shirt')) {
    return <Shirt className={cls} strokeWidth={1.7} />;
  }
  if (slug.includes('glove')) {
    return <Hand className={cls} strokeWidth={1.7} />;
  }
  if (category === 'refreshment' || slug.includes('water')) {
    return <Droplets className={cls} strokeWidth={1.7} />;
  }
  if (category === 'equipment' || slug.includes('ball')) {
    return <CircleDot className={cls} strokeWidth={1.7} />;
  }
  return <ShoppingBag className={cls} strokeWidth={1.7} />;
}

export function AddonsStepPicker({
  addons = [],
  quantities = {},
  addonsAmount = 0,
  onChangeQty,
  onClearAll,
  compact = false,
}: AddonsStepPickerProps) {
  const totalSelectedCount = Object.values(quantities).reduce((a, b) => a + (b > 0 ? b : 0), 0);

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      {/* Section Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            className={`font-wc-serif font-semibold text-[#221f1b] leading-tight ${
              compact ? 'text-xl' : 'text-2xl'
            }`}
          >
            Matchday add-ons
          </h2>
          <p className="text-xs text-[#6d6356] mt-0.5">
            Optional boots, jerseys &amp; gear ready at the turf counter
          </p>
        </div>

        {totalSelectedCount > 0 ? (
          <button
            type="button"
            onClick={onClearAll}
            className="shrink-0 hud-cut-sm hud-outline hud-border-ink-soft bg-[#f4efe2] px-3 py-1 font-wc-mono text-[10.5px] text-[#5c5347] hover:text-[#221f1b] cursor-pointer"
          >
            Clear ({totalSelectedCount})
          </button>
        ) : (
          <span className="shrink-0 hud-cut-sm hud-outline hud-border-ink-soft bg-[#f4efe2] px-3 py-0.5 font-wc-mono text-[10px] text-[#7a7062]">
            Optional
          </span>
        )}
      </div>

      {/* Add-on Cards */}
      {addons.length === 0 ? (
        <div className="hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] p-5 text-center text-xs text-[#6d6356]">
          No rental add-ons available right now — continue to confirm your pitch slot.
        </div>
      ) : (
        <div className="space-y-2">
          {addons.map((item) => {
            const qty = quantities[item.id] ?? 0;
            const active = qty > 0;
            const lineSubtotal = qty * item.price;

            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 hud-card-sm hud-frame transition-colors ${
                  compact ? 'px-3 py-2.5' : 'px-3.5 py-3'
                } ${
                  active
                    ? 'hud-border-forest bg-[#2b6b49]/[0.07]'
                    : 'hud-border-ink-soft bg-[#f4efe2]'
                }`}
              >
                {/* Icon + Copy */}
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center hud-cell hud-frame ${
                      active
                        ? 'hud-border-forest bg-[#2b6b49] text-[#f4efe2]'
                        : 'hud-border-ink-soft bg-[#f8f4ea] text-[#4c443a]'
                    }`}
                  >
                    {renderAddonIcon(item.category, item.slug)}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <p className="text-[13px] font-medium text-[#221f1b] leading-snug">
                        {item.name}
                      </p>
                      <span className="font-wc-mono text-[11px] font-medium text-[#2b6b49] shrink-0">
                        {formatINR(item.price)}/{item.unit_label}
                      </span>
                    </div>
                    {item.description && (
                      <p className="text-[11px] text-[#6d6356] leading-snug mt-0.5 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                    {active && (
                      <p className="font-wc-mono text-[10.5px] font-medium text-[#2b6b49] mt-1">
                        {qty} × {formatINR(item.price)} = +{formatINR(lineSubtotal)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: Airline-style "+ Add" -> "- qty +" Stepper */}
                <div className="shrink-0">
                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => onChangeQty(item.id, 1)}
                      className="inline-flex h-8 items-center gap-1 hud-cut-sm hud-outline hud-border-ink bg-[#f8f4ea] hover:bg-[#221f1b] hover:text-[#f4efe2] px-3.5 text-xs font-medium text-[#221f1b] transition-colors cursor-pointer active:scale-[0.96]"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.8} />
                      <span>Add</span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center hud-cut-sm hud-outline hud-border-forest bg-[#f8f4ea]">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.name}`}
                        onClick={() => onChangeQty(item.id, qty - 1)}
                        className="inline-flex h-8 w-8 items-center justify-center text-[#221f1b] hover:text-[#c8442a] cursor-pointer active:scale-[0.92]"
                      >
                        <Minus className="w-3.5 h-3.5" strokeWidth={1.8} />
                      </button>
                      <span className="min-w-[24px] text-center font-wc-mono text-xs font-semibold text-[#221f1b]">
                        {qty}
                      </span>
                      <button
                        type="button"
                        disabled={qty >= item.max_qty}
                        aria-label={`Add one more ${item.name}`}
                        onClick={() => onChangeQty(item.id, qty + 1)}
                        className="inline-flex h-8 w-8 items-center justify-center text-[#2b6b49] disabled:text-[#bdb3a1] cursor-pointer disabled:cursor-not-allowed active:scale-[0.92]"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.8} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Running Add-ons Total Strip */}
      {addonsAmount > 0 && (
        <div className="flex items-center justify-between gap-2 hud-card-sm hud-frame hud-border-forest bg-[#2b6b49]/[0.09] px-3.5 py-2 text-xs">
          <span className="text-[#221f1b] font-medium">
            {totalSelectedCount} gear {totalSelectedCount === 1 ? 'item' : 'items'} added
          </span>
          <span className="font-wc-mono font-semibold text-[#2b6b49]">
            +{formatINR(addonsAmount)}
          </span>
        </div>
      )}
    </div>
  );
}
