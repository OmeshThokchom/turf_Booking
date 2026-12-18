import { Ban, LockOpen, Plus } from 'lucide-react';
import {
  formatINR,
  formatMinuteOfDay,
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
  type Booking,
  type SlotReservation,
} from '@shared';

interface SlotRowProps {
  slotMinute: number;
  hourlyRate: number;
  reservation?: SlotReservation;
  booking?: Booking;
  onBook: () => void;
  onToggleBlock: () => void;
}

export function SlotRow({
  slotMinute,
  hourlyRate,
  reservation,
  booking,
  onBook,
  onToggleBlock,
}: SlotRowProps) {
  const dotClass =
    reservation?.reservation_type === 'confirmed'
      ? 'bg-[#2bb673]'
      : reservation?.reservation_type === 'pending'
        ? 'bg-[#d99b38]'
        : reservation?.reservation_type === 'blocked'
          ? 'bg-[#85858b]'
          : 'bg-[#2bb673]/50';

  return (
    <div className="admin-glass flex items-center justify-between gap-3 rounded-xl border border-white/[0.09] bg-[#19191b] px-4 py-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotClass}`} />
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="font-mono-num text-sm font-medium text-[#ededed]">
              {formatMinuteOfDay(slotMinute)}
            </span>
            <span className="font-mono-num text-xs text-[#85858b]">
              {formatINR(hourlyRate)}/hr
            </span>
          </div>

          {reservation ? (
            <p className="text-xs mt-0.5 truncate text-[#a1a1a6]">
              {reservation.reservation_type === 'blocked' ? (
                <span>Blocked · {reservation.block_reason}</span>
              ) : booking ? (
                <span>
                  {booking.team_name?.trim()
                    ? `${booking.team_name.trim()} (${booking.customer_name})`
                    : booking.customer_name}{' '}
                  ·{' '}
                  <span className="font-mono-num">
                    {formatMinuteRange(
                      getBookingStartMinute(booking),
                      getBookingDurationMinutes(booking)
                    )}
                  </span>{' '}
                  · {booking.status}
                </span>
              ) : (
                <span>{reservation.reservation_type}</span>
              )}
            </p>
          ) : (
            <p className="text-xs text-[#85858b] mt-0.5">Open</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {!reservation && (
          <>
            <button
              type="button"
              onClick={onBook}
              className="h-8 inline-flex items-center gap-1 rounded-lg bg-[#ededed] hover:bg-white px-3 text-xs font-medium text-[#141415] transition-colors duration-150 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Book</span>
            </button>
            <button
              type="button"
              onClick={onToggleBlock}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] hover:bg-[#232325] text-[#85858b] hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
              title="Block 30-min slot"
            >
              <Ban className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </>
        )}

        {reservation?.reservation_type === 'blocked' && (
          <button
            type="button"
            onClick={onToggleBlock}
            className="h-8 inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#232325] hover:bg-[#2b2b2e] px-3 text-xs font-medium text-[#ededed] transition-colors duration-150 cursor-pointer"
          >
            <LockOpen className="w-3.5 h-3.5 text-[#a1a1a6]" strokeWidth={1.5} />
            <span>Unblock</span>
          </button>
        )}
      </div>
    </div>
  );
}
