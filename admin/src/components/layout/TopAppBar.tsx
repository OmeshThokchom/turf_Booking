import { LogOut, RefreshCw } from 'lucide-react';
import type { VenueSettings } from '@shared';
import { hapticTap } from '../../lib/native';
import { IlsaLogo } from '../ui/IlsaLogo';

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
          <IlsaLogo variant="mark" className="h-8 w-8 shrink-0" />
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
