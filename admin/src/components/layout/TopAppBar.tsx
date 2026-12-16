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
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07100c]/95 backdrop-blur-xl safe-top">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-zinc-950 font-display font-bold text-xs shadow-md shadow-emerald-500/20">
            {venue?.short_name || 'ILSA'}
          </div>
          <div className="leading-tight">
            <h1 className="font-display text-sm font-bold text-white">
              {venue?.name || 'ILSA Turf Admin'}
            </h1>
            <p className="text-[11px] text-emerald-400">
              {pendingCount > 0 ? `${pendingCount} pending verification` : 'Live Admin Console'}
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
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-zinc-300 hover:bg-white/10 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Sign out of ILSA Admin?')) onLogout();
            }}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-zinc-400 hover:text-rose-300 cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
