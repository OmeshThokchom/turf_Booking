import { useState } from 'react';
import { Check } from 'lucide-react';
import type { BookingAddon, Pitch, TrainingProgram, VenueSettings } from '@shared';
import type { OtaUpdateState } from '../../hooks/useOtaUpdater';
import type { BookingAlertsState } from '../../hooks/useBookingAlerts';
import { useViewport } from '../../hooks/useViewport';
import { DesktopSettingsView } from './desktop/DesktopSettingsView';
import { MobileSettingsView } from './mobile/MobileSettingsView';

interface SettingsTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  programs: TrainingProgram[];
  addons: BookingAddon[];
  ota: OtaUpdateState;
  alerts: BookingAlertsState;
  onRefresh: () => Promise<void>;
  onLogout: () => void;
}

export function SettingsTab({
  venue,
  pitches,
  programs,
  addons,
  ota,
  alerts,
  onRefresh,
  onLogout,
}: SettingsTabProps) {
  const { isDesktop } = useViewport();
  const [savedToast, setSavedToast] = useState('');

  const handleSaved = async (msg: string) => {
    await onRefresh();
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 2400);
  };

  return (
    <div className="space-y-4">
      {savedToast && (
        <div className="sticky top-16 z-30 flex items-center justify-center gap-2 rounded-xl border border-[#2bb673]/30 bg-[#18221c] px-4 py-2.5 text-xs font-medium text-[#ededed] shadow-lg">
          <Check className="w-4 h-4 text-[#2bb673]" strokeWidth={1.8} />
          <span>{savedToast}</span>
        </div>
      )}

      {isDesktop ? (
        <DesktopSettingsView
          venue={venue}
          pitches={pitches}
          programs={programs}
          ota={ota}
          alerts={alerts}
          onSaved={handleSaved}
        />
      ) : (
        <MobileSettingsView
          venue={venue}
          pitches={pitches}
          programs={programs}
          addons={addons}
          ota={ota}
          alerts={alerts}
          onSaved={handleSaved}
          onRefresh={onRefresh}
          onLogout={onLogout}
        />
      )}
    </div>
  );
}
