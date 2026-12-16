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
      <div className="mx-auto flex h-12 max-w-4xl items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex items-center gap-2 min-w-0">
          <IlsaLogo variant="mark" className="h-7 w-7 shrink-0" />
          <h1 className="text-[13px] font-medium text-[#ededed] truncate">
            {venue?.short_name || 'ILSA'} Admin
          </h1>
          {pendingCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#19191b] px-1.5 py-0.5 font-mono-num text-[11px] text-[#d99b38] shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d99b38]" />
              {pendingCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onRefresh();
            }}
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-white/[0.08] bg-[#19191b] hover:bg-[#232325] text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Sign out of ILSA Admin?')) onLogout();
            }}
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-white/[0.08] bg-[#19191b] hover:bg-[#232325] text-[#85858b] hover:text-[#e5484d] transition-colors duration-150 cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>
  );
}
