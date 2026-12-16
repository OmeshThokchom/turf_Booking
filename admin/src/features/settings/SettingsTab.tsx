import { useState } from 'react';
import { Check } from 'lucide-react';
import type { Pitch, TrainingProgram, VenueSettings } from '@shared';
import { VenueSettingsForm } from './VenueSettingsForm';
import { PitchPricingManager } from './PitchPricingManager';
import { ProgramsManager } from './ProgramsManager';
import { AccountSecurityCard } from './AccountSecurityCard';

interface SettingsTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  programs: TrainingProgram[];
  onRefresh: () => Promise<void>;
}

export function SettingsTab({ venue, pitches, programs, onRefresh }: SettingsTabProps) {
  const [savedToast, setSavedToast] = useState('');

  const handleSaved = async (msg: string) => {
    await onRefresh();
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 2500);
  };

  return (
    <div className="space-y-6 pb-6">
      {savedToast && (
        <div className="sticky top-16 z-30 flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-950/95 px-4 py-2.5 text-xs font-bold text-emerald-300 shadow-lg">
          <Check className="w-4 h-4" />
          <span>{savedToast}</span>
        </div>
      )}

      <VenueSettingsForm venue={venue} onSaved={handleSaved} />
      <PitchPricingManager initialPitches={pitches} onSaved={handleSaved} />
      <ProgramsManager initialPrograms={programs} onSaved={handleSaved} />
      <AccountSecurityCard onSaved={handleSaved} />
    </div>
  );
}
