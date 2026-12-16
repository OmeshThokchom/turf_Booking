import { LogOut, RefreshCw } from 'lucide-react';
import type { VenueSettings } from '@shared';
import { hapticTap } from '../../lib/native';

interface TopAppBarProps {
  venue: VenueSettings | null;
  pendingCount: number;
  loading: boolean;
  onRefresh: () => void;
  onLogout: () => void;
}

export function TopAppBar({ venue, pendingCount, loading, onRefresh, onLogout }: TopAppBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0f0f10]/95 backdrop-blur-md safe-top">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/[0.12] bg-[#19191b] text-[#ededed]"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="2" width="12" height="10" rx="1" stroke="currentColor" strokeWidth="1.25" />
              <line x1="7" y1="2" x2="7" y2="12" stroke="currentColor" strokeWidth="1.25" />
              <circle cx="7" cy="7" r="2" stroke="#2bb673" strokeWidth="1.25" />
            </svg>
          </span>
          <div className="leading-tight truncate">
            <h1 className="text-sm font-medium text-[#ededed] truncate">
              {venue?.name || 'ILSA Turf Admin'}
            </h1>
            <p className="text-xs text-[#85858b] font-mono-num">
              {pendingCount > 0 ? `${pendingCount} pending review` : 'Operations'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onRefresh();
            }}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#19191b] hover:bg-[#232325] text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Sign out of ILSA Admin?')) onLogout();
            }}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#19191b] hover:bg-[#232325] text-[#85858b] hover:text-[#e5484d] transition-colors duration-150 cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>
  );
}
