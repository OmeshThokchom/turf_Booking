import { useEffect, useState } from 'react';
import { Check, LogOut, Mail, ShieldCheck } from 'lucide-react';
import type { VenueSettings } from '@shared';
import { supabase } from '../../lib/supabase';
import { useDialog } from '../../components/ui/DialogProvider';
import { ArenaProfileCard } from './ArenaProfileCard';

interface ProfileTabProps {
  venue: VenueSettings;
  onRefresh: () => Promise<void>;
  onOpenSecurity: () => void;
  onLogout: () => void;
}

export function ProfileTab({ venue, onRefresh, onOpenSecurity, onLogout }: ProfileTabProps) {
  const { confirm } = useDialog();
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [savedToast, setSavedToast] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setAdminEmail(data.user.email);
    });
  }, []);

  const handleSaved = async (msg: string) => {
    await onRefresh();
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(''), 2600);
  };

  return (
    <div className="max-w-4xl space-y-5">
      {savedToast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#2bb673]/30 bg-[#18221c] px-4 py-2.5 text-xs font-medium text-[#7ee0ae]">
          <Check className="w-4 h-4 shrink-0 text-[#2bb673]" strokeWidth={2} />
          <span>{savedToast}</span>
        </div>
      )}

      {/* Signed-in Owner Summary Bar */}
      <div className="admin-glass rounded-xl border border-white/[0.09] bg-[#18191d] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2bb673]/30 bg-[#2bb673]/12 text-[#4cc38a]">
            <Mail className="w-4 h-4" strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] text-[#85858b]">Signed in as Arena Owner</p>
            <p className="font-mono-num text-xs font-medium text-white truncate">
              {adminEmail || 'Authorized Admin'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSecurity}
            className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#232325] hover:bg-[#2c2d31] px-3 text-xs font-medium text-[#e4e4e7] cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#2bb673]" strokeWidth={1.7} />
            <span>Password &amp; Alerts</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              const ok = await confirm({
                title: 'Sign out of ILSA Admin?',
                description: 'You will need your authorized owner credentials to sign back in.',
                confirmLabel: 'Sign out',
                tone: 'danger',
                icon: 'logout',
              });
              if (ok) onLogout();
            }}
            className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#e5484d]/25 bg-[#e5484d]/10 hover:bg-[#e5484d]/18 px-3 text-xs font-medium text-[#f07175] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Main Editable Arena Profile + WhatsApp + Social Links */}
      <ArenaProfileCard venue={venue} onSaved={handleSaved} />
    </div>
  );
}
