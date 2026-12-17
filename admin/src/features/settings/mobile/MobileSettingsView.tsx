import { LogOut, RefreshCw } from 'lucide-react';
import type { Pitch, TrainingProgram, VenueSettings } from '@shared';
import type { OtaUpdateState } from '../../../hooks/useOtaUpdater';
import type { BookingAlertsState } from '../../../hooks/useBookingAlerts';
import { hapticTap } from '../../../lib/native';
import { useDialog } from '../../../components/ui/DialogProvider';
import { VenueSettingsForm } from '../VenueSettingsForm';
import { PitchPricingManager } from '../PitchPricingManager';
import { ProgramsManager } from '../ProgramsManager';
import { AccountSecurityCard } from '../AccountSecurityCard';
import { AppUpdateCard } from '../AppUpdateCard';
import { NotificationsCard } from '../NotificationsCard';

interface MobileSettingsViewProps {
  venue: VenueSettings;
  pitches: Pitch[];
  programs: TrainingProgram[];
  ota: OtaUpdateState;
  alerts: BookingAlertsState;
  onSaved: (msg: string) => Promise<void>;
  onRefresh: () => void;
  onLogout: () => void;
}

export function MobileSettingsView({
  venue,
  pitches,
  programs,
  ota,
  alerts,
  onSaved,
  onRefresh,
  onLogout,
}: MobileSettingsViewProps) {
  const { confirm } = useDialog();
  return (
    <div className="space-y-5 pb-6">
      <NotificationsCard alerts={alerts} />
      <VenueSettingsForm venue={venue} onSaved={onSaved} />
      <PitchPricingManager initialPitches={pitches} onSaved={onSaved} />
      <ProgramsManager initialPrograms={programs} onSaved={onSaved} />
      <AccountSecurityCard onSaved={onSaved} />
      <AppUpdateCard ota={ota} />

      {/* Mobile Session Controls */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => {
            hapticTap();
            onRefresh();
          }}
          className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#19191b] active:bg-[#232325] text-xs font-medium text-[#ededed] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#a1a1a6]" strokeWidth={1.7} />
          <span>Sync data</span>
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
          className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e5484d]/25 bg-[#e5484d]/10 active:bg-[#e5484d]/20 text-xs font-medium text-[#f07175] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" strokeWidth={1.7} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}
