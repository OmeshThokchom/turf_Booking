import { ShieldCheck } from 'lucide-react';

export function TrustStrip() {
  return (
    <div className="border-y border-white/5 bg-white/[0.02]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-2 px-4 py-2.5 text-xs text-zinc-400 sm:px-6">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          Live Real-Time Slot Lock (Zero Double Booking)
        </span>
        <span>0% Gateway Fee · Direct UPI & Cash at Turf</span>
        <span>Instant WhatsApp Confirmation</span>
      </div>
    </div>
  );
}
