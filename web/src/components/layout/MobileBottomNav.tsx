import { CalendarClock, Compass, Dumbbell, MapPin, Search } from 'lucide-react';

interface MobileBottomNavProps {
  onOpenTrack: () => void;
}

export function MobileBottomNav({ onOpenTrack }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.08] bg-[#0c0d0f]/95 backdrop-blur-md safe-bottom"
    >
      <div className="grid grid-cols-5 px-1 pt-2 pb-1">
        <a
          href="#top"
          className="flex flex-col items-center justify-center gap-1 py-1 text-[#a1a3a8] active:text-[#ededee]"
        >
          <Compass className="w-4 h-4" strokeWidth={1.5} />
          <span className="text-[11px] font-medium">Arena</span>
        </a>
        <a
          href="#book"
          className="flex flex-col items-center justify-center gap-1 py-1 text-[#2bb673]"
        >
          <CalendarClock className="w-4 h-4" strokeWidth={1.5} />
          <span className="text-[11px] font-medium">Book</span>
        </a>
        <a
          href="#programs"
          className="flex flex-col items-center justify-center gap-1 py-1 text-[#a1a3a8] active:text-[#ededee]"
        >
          <Dumbbell className="w-4 h-4" strokeWidth={1.5} />
          <span className="text-[11px] font-medium">Train</span>
        </a>
        <button
          type="button"
          onClick={onOpenTrack}
          className="flex flex-col items-center justify-center gap-1 py-1 text-[#a1a3a8] active:text-[#ededee] cursor-pointer"
        >
          <Search className="w-4 h-4" strokeWidth={1.5} />
          <span className="text-[11px] font-medium">Track</span>
        </button>
        <a
          href="#location"
          className="flex flex-col items-center justify-center gap-1 py-1 text-[#a1a3a8] active:text-[#ededee]"
        >
          <MapPin className="w-4 h-4" strokeWidth={1.5} />
          <span className="text-[11px] font-medium">Map</span>
        </a>
      </div>
    </nav>
  );
}
