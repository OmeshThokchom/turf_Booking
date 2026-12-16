import { Ban, LockOpen, Plus } from 'lucide-react';
import { formatHour, formatINR, type Booking, type SlotReservation } from '@shared';

interface SlotRowProps {
  hour: number;
  price: number;
  reservation?: SlotReservation;
  booking?: Booking;
  onBook: () => void;
  onToggleBlock: () => void;
}

export function SlotRow({
  hour,
  price,
  reservation,
  booking,
  onBook,
  onToggleBlock,
}: SlotRowProps) {
  const rowTheme =
    reservation?.reservation_type === 'confirmed'
      ? 'border-emerald-500/30 bg-emerald-950/25'
      : reservation?.reservation_type === 'pending'
        ? 'border-amber-500/35 bg-amber-950/25'
        : reservation?.reservation_type === 'blocked'
          ? 'border-zinc-700 bg-zinc-900/90'
          : 'border-white/10 bg-zinc-950/80';

  return (
    <div className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${rowTheme}`}>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-display font-bold text-sm text-white">{formatHour(hour)}</span>
          <span className="text-[11px] text-zinc-400">{formatINR(price)}</span>
        </div>

        {reservation ? (
          <p className="text-xs mt-0.5 truncate">
            {reservation.reservation_type === 'blocked' ? (
              <span className="text-zinc-400">Blocked: {reservation.block_reason}</span>
            ) : booking ? (
              <span
                className={
                  reservation.reservation_type === 'pending'
                    ? 'text-amber-300 font-semibold'
                    : 'text-emerald-300 font-semibold'
                }
              >
                {booking.customer_name} ({booking.status}) · {booking.booking_code}
              </span>
            ) : (
              <span className="text-zinc-300 uppercase">{reservation.reservation_type}</span>
            )}
          </p>
        ) : (
          <p className="text-[11px] text-zinc-500 mt-0.5">Available for booking</p>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {!reservation && (
          <>
            <button
              type="button"
              onClick={onBook}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-xs font-bold text-zinc-950 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Book</span>
            </button>
            <button
              type="button"
              onClick={onToggleBlock}
              className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 p-1.5 text-zinc-400 hover:text-white cursor-pointer"
              title="Block slot"
            >
              <Ban className="w-4 h-4" />
            </button>
          </>
        )}

        {reservation?.reservation_type === 'blocked' && (
          <button
            type="button"
            onClick={onToggleBlock}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            <LockOpen className="w-3.5 h-3.5" />
            <span>Unblock</span>
          </button>
        )}
      </div>
    </div>
  );
}
