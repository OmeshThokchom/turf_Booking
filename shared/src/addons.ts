import type { BookingAddon, SelectedBookingAddon } from './types';

export function buildSelectedAddons(
  catalog: BookingAddon[],
  quantities: Record<string, number>
): SelectedBookingAddon[] {
  const list: SelectedBookingAddon[] = [];
  for (const item of catalog) {
    if (!item.is_active) continue;
    const rawQty = quantities[item.id] ?? 0;
    const qty = Math.min(Math.max(0, Math.floor(rawQty)), item.max_qty);
    if (qty <= 0) continue;
    list.push({
      addon_id: item.id,
      slug: item.slug,
      name: item.name,
      unit_label: item.unit_label,
      unit_price: item.price,
      qty,
      subtotal: item.price * qty,
    });
  }
  return list;
}

export function sumSelectedAddons(addons?: SelectedBookingAddon[] | null): number {
  if (!Array.isArray(addons) || addons.length === 0) return 0;
  return addons.reduce((acc, a) => acc + Math.max(0, Number(a.subtotal) || 0), 0);
}

export function normalizeBookingAddons(raw: unknown): SelectedBookingAddon[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const qty = Math.max(0, Math.floor(Number(item.qty) || 0));
      const unitPrice = Math.max(0, Math.round(Number(item.unit_price) || 0));
      const subtotal = Math.max(0, Math.round(Number(item.subtotal) || unitPrice * qty));
      return {
        addon_id: String(item.addon_id || ''),
        slug: String(item.slug || ''),
        name: String(item.name || 'Add-on'),
        unit_label: String(item.unit_label || 'item'),
        unit_price: unitPrice,
        qty,
        subtotal,
      };
    })
    .filter((item) => item.qty > 0);
}

export function formatAddonsSummary(addons?: SelectedBookingAddon[] | null): string {
  const clean = normalizeBookingAddons(addons);
  if (clean.length === 0) return '';
  return clean.map((a) => `${a.qty}× ${a.name}`).join(' · ');
}
