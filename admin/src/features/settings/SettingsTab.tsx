import { useState } from 'react';
import { Check } from 'lucide-react';
import type { Pitch, TrainingProgram, VenueSettings } from '@shared';
import type { OtaUpdateState } from '../../hooks/useOtaUpdater';
import { VenueSettingsForm } from './VenueSettingsForm';
import { PitchPricingManager } from './PitchPricingManager';
import { ProgramsManager } from './ProgramsManager';
import { AccountSecurityCard } from './AccountSecurityCard';
import { AppUpdateCard } from './AppUpdateCard';

interface SettingsTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  programs: TrainingProgram[];
  ota: OtaUpdateState;
  onRefresh: () => Promise<void>;
}

export function SettingsTab({ venue, pitches, programs, ota, onRefresh }: SettingsTabProps) {
  const [savedToast, setSavedToast] = useState('');

  const handleSaved = async (msg: string) => {
    await onRefresh();
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 2400);
  };

  return (
    <div className="space-y-5 pb-6">
      {savedToast && (
        <div className="sticky top-14 z-30 flex items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-[#232325] px-4 py-2.5 text-xs font-medium text-[#ededed]">
          <Check className="w-4 h-4 text-[#2bb673]" strokeWidth={1.5} />
          <span>{savedToast}</span>
        </div>
      )}

      <VenueSettingsForm venue={venue} onSaved={handleSaved} />
      <PitchPricingManager initialPitches={pitches} onSaved={handleSaved} />
      <ProgramsManager initialPrograms={programs} onSaved={handleSaved} />
      <AccountSecurityCard onSaved={handleSaved} />
      <AppUpdateCard ota={ota} />
    </div>
  );
}
