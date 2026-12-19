import { Bell, Check, Loader2, Phone, Search, X } from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  formatPaymentMethodLabel,
  getBookingDurationMinutes,
  getBookingStartMinute,
  normalizeBookingAddons,
  sumSelectedAddons,
  type Booking,
  type BookingStatus,
} from '@shared';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useDialog } from '../../../components/ui/DialogProvider';
import { WhatsAppIcon } from '../../../components/ui/WhatsAppIcon';
import { buildTelUrl } from '../../../lib/native';
import type { BookingFilterKey, BookingTabCounts } from '../BookingsTab';

interface DesktopBookingsViewProps {
  filter: BookingFilterKey;
  query: string;
  counts: BookingTabCounts;
  filtered: Booking[];
  busyId: string | null;
  getPitchName: (booking: Booking) => string;
  onFilterChange: (filter: BookingFilterKey) => void;
  onQueryChange: (query: string) => void;
  onStatusChange: (booking: Booking, nextStatus: BookingStatus) => void;
  onOpenPayment: (booking: Booking) => void;
  onWhatsAppConfirm: (booking: Booking) => void;
  onWhatsAppReminder: (booking: Booking) => void;
}

export function DesktopBookingsView({
  filter,
  query,
  counts,
  filtered,
  busyId,
  getPitchName,
  onFilterChange,
  onQueryChange,
  onStatusChange,
  onOpenPayment,
  onWhatsAppConfirm,
  onWhatsAppReminder,
}: DesktopBookingsViewProps) {
  const { confirm } = useDialog();
  const filterTabs: Array<{ key: BookingFilterKey; label: string; count: number }> = [
    { key: 'pending', label: 'Pending', count: counts.pending },
    { key: 'today', label: 'Today', count: counts.today },
    { key: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { key: 'all', label: 'All', count: counts.all },
  ];

  return (
    <div className="space-y-4">
      {/* Single-Row Executive Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="admin-glass-subtle flex items-center gap-1 rounded-xl border border-white/[0.09] bg-[#16171a] p-1">
          {filterTabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onFilterChange(tab.key)}
                className={`h-8 inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ededed] text-[#111214]'
                    : 'text-[#8e9098] hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono-num text-[10.5px] rounded-md px-1.5 py-0.5 leading-none ${
                    active
                      ? 'bg-[#111214]/12 text-[#111214]'
                      : tab.key === 'pending' && tab.count > 0
                        ? 'bg-[#d99b38]/15 text-[#eab354]'
                        : 'bg-white/[0.06] text-[#8e9098]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-num text-xs text-[#74767e]">
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
          </span>
          <div className="relative w-72 xl:w-80">
            <Search
              className="w-4 h-4 text-[#74767e] absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search team, captain, phone, ID..."
              className="admin-glass-subtle w-full h-9 rounded-xl border border-white/[0.09] bg-[#16171a] pl-9 pr-3 text-xs text-[#ededed] placeholder:text-[#74767e] focus:border-white/[0.24] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Dense Executive Data Table */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#16171a]/60 p-14 text-center">
          <p className="text-sm font-medium text-[#a1a1a6]">No bookings match this view</p>
          <p className="text-xs text-[#74767e] mt-1">
            {filter === 'pending'
              ? 'New customer requests appear here in real time.'
              : 'Try another filter or clear the search query.'}
          </p>
        </div>
      ) : (
        <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#16171a] overflow-hidden">
          <div className="overflow-x-auto admin-desktop-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#121316] font-mono-num text-[10.5px] uppercase tracking-wider text-[#74767e]">
                  <th className="py-3 pl-5 pr-3 font-medium">Booking</th>
                  <th className="py-3 px-3 font-medium">Schedule &amp; Pitch</th>
                  <th className="py-3 px-3 font-medium">Squad &amp; Contact</th>
                  <th className="py-3 px-3 font-medium text-right">Amount &amp; Dues</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 pl-3 pr-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {filtered.map((b) => {
                  const busy = busyId === b.id;
                  const balance = Math.max(0, b.total_amount - b.paid_amount);
                  const startMinute = getBookingStartMinute(b);
                  const durationMinutes = getBookingDurationMinutes(b);
                  const pitchName = getPitchName(b);
                  const bookingAddons = normalizeBookingAddons(b.addons);
                  const addonsAmt = b.addons_amount ?? sumSelectedAddons(bookingAddons);

                  return (
                    <tr
                      key={b.id}
                      className="hover:bg-white/[0.025] transition-colors align-middle"
                    >
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <p className="font-mono-num font-medium text-[#ededed]">{b.booking_code}</p>
                        <p className="text-[11px] text-[#74767e] mt-0.5 capitalize">
                          {b.source.replace('_', ' ')} · {formatPaymentMethodLabel(b.payment_method)}
                        </p>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <p className="font-medium text-[#ededed]">
                          {formatDisplayDate(b.booking_date)}
                        </p>
                        <p className="font-mono-num text-[11px] text-[#4cc38a] mt-0.5">
                          {formatMinuteRange(startMinute, durationMinutes)}{' '}
                          <span className="text-[#74767e]">
                            ({formatDurationLabel(durationMinutes)})
                          </span>
                        </p>
                        <p className="text-[11px] text-[#74767e]">{pitchName}</p>
                      </td>

                      <td className="py-3.5 px-3 max-w-[220px]">
                        {b.team_name?.trim() && (
                          <p className="font-medium text-[#4cc38a] truncate">{b.team_name.trim()}</p>
                        )}
                        <p className="font-medium text-[#ededed] truncate">{b.customer_name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <a
                            href={buildTelUrl(b.customer_phone)}
                            className="inline-flex items-center gap-1 font-mono-num text-[11px] text-[#8e9098] hover:text-white"
                          >
                            <Phone className="w-3 h-3" strokeWidth={1.6} />
                            <span>{b.customer_phone}</span>
                          </a>
                        </div>
                        {b.customer_notes && (
                          <p className="text-[11px] text-[#74767e] truncate mt-0.5" title={b.customer_notes}>
                            {b.customer_notes}
                          </p>
                        )}
                        {bookingAddons.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {bookingAddons.map((a) => (
                              <span
                                key={a.addon_id || a.slug}
                                className="inline-flex items-center gap-1 rounded-md border border-[#2bb673]/25 bg-[#2bb673]/10 px-1.5 py-0.5 font-mono-num text-[10px] text-[#7ee0ae]"
                              >
                                {a.qty}× {a.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <p className="font-mono-num font-medium text-[#ededed]">
                          {formatINR(b.total_amount)}
                        </p>
                        {addonsAmt > 0 && (
                          <p className="font-mono-num text-[10px] text-[#7ee0ae]">
                            incl. +{formatINR(addonsAmt)} gear
                          </p>
                        )}
                        <p
                          className={`font-mono-num text-[11px] mt-0.5 ${
                            balance === 0 ? 'text-[#4cc38a]' : 'text-[#eab354]'
                          }`}
                        >
                          {balance === 0 ? 'Paid in full' : `Due ${formatINR(balance)}`}
                        </p>
                        {b.upi_utr && (
                          <p className="font-mono-num text-[10px] text-[#74767e]">
                            UTR {b.upi_utr}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusBadge status={b.status} />
                      </td>

                      <td className="py-3.5 pl-3 pr-5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {b.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onStatusChange(b, 'confirmed')}
                              className="h-7 inline-flex items-center gap-1 rounded-lg bg-[#2bb673] hover:bg-[#34c780] px-2.5 text-[11px] font-medium text-[#111214] transition-colors cursor-pointer"
                            >
                              {busy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" strokeWidth={2} />
                              )}
                              <span>Approve</span>
                            </button>
                          )}

                          {balance > 0 && b.status !== 'cancelled' && b.status !== 'no_show' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onOpenPayment(b)}
                              className="h-7 rounded-lg border border-[#d99b38]/35 bg-[#d99b38]/12 hover:bg-[#d99b38]/22 px-2.5 text-[11px] font-medium text-[#eab354] transition-colors cursor-pointer"
                            >
                              {b.paid_amount > 0 ? 'Collect balance' : 'Mark paid'}
                            </button>
                          )}

                          {b.status === 'confirmed' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onStatusChange(b, 'completed')}
                              className="h-7 rounded-lg border border-white/[0.08] bg-[#191b1f] hover:bg-[#24272d] px-2.5 text-[11px] text-[#b4b6be] hover:text-white transition-colors cursor-pointer"
                            >
                              Complete
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onWhatsAppConfirm(b)}
                            aria-label="Send WhatsApp confirmation"
                            title="Send WhatsApp confirmation"
                            className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-[#25d366]/30 bg-[#25d366]/12 hover:bg-[#25d366]/22 text-[#25d366] transition-colors cursor-pointer"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onWhatsAppReminder(b)}
                            title="Send WhatsApp reminder"
                            className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#191b1f] hover:bg-[#24272d] text-[#8e9098] hover:text-white transition-colors cursor-pointer"
                          >
                            <Bell className="w-3.5 h-3.5" strokeWidth={1.6} />
                          </button>

                          {(b.status === 'pending' || b.status === 'confirmed') && (
                            <button
                              type="button"
                              disabled={busy}
                              title="Cancel booking"
                              onClick={async () => {
                                const ok = await confirm({
                                  title: `Cancel booking ${b.booking_code}?`,
                                  description: `This will cancel ${b.team_name?.trim() || b.customer_name}'s reservation and reopen the turf slot.`,
                                  confirmLabel: 'Cancel booking',
                                  cancelLabel: 'Keep booking',
                                  tone: 'danger',
                                });
                                if (ok) onStatusChange(b, 'cancelled');
                              }}
                              className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#191b1f] hover:border-[#e5484d]/40 hover:bg-[#e5484d]/10 text-[#8e9098] hover:text-[#e5484d] transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" strokeWidth={1.7} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
