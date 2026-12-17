import { useState } from 'react';
import { Building2, Dumbbell, IndianRupee, ShieldCheck } from 'lucide-react';
import type { Pitch, TrainingProgram, VenueSettings } from '@shared';
import type { OtaUpdateState } from '../../../hooks/useOtaUpdater';
import type { BookingAlertsState } from '../../../hooks/useBookingAlerts';
import { VenueSettingsForm } from '../VenueSettingsForm';
import { PitchPricingManager } from '../PitchPricingManager';
import { ProgramsManager } from '../ProgramsManager';
import { AccountSecurityCard } from '../AccountSecurityCard';
import { AppUpdateCard } from '../AppUpdateCard';
import { NotificationsCard } from '../NotificationsCard';

type SettingsSection = 'venue' | 'pricing' | 'academy' | 'security';

interface DesktopSettingsViewProps {
  venue: VenueSettings;
  pitches: Pitch[];
  programs: TrainingProgram[];
  ota: OtaUpdateState;
  alerts: BookingAlertsState;
  onSaved: (msg: string) => Promise<void>;
}

const SECTIONS: Array<{
  id: SettingsSection;
  label: string;
  desc: string;
  Icon: typeof Building2;
}> = [
  { id: 'venue', label: 'Arena & Hours', desc: 'Address, WhatsApp & opening hours', Icon: Building2 },
  { id: 'pricing', label: 'Pitches & Rates', desc: 'Day, floodlight & weekend tariffs', Icon: IndianRupee },
  { id: 'academy', label: 'Training Academy', desc: 'Coaching batches & fees', Icon: Dumbbell },
  { id: 'security', label: 'Security & App', desc: 'Owner password & Android OTA', Icon: ShieldCheck },
];

export function DesktopSettingsView({
  venue,
  pitches,
  programs,
  ota,
  alerts,
  onSaved,
}: DesktopSettingsViewProps) {
  const [section, setSection] = useState<SettingsSection>('venue');

  return (
    <div className="grid grid-cols-12 gap-6 items-start">
      {/* Left 3 Cols: Sticky Settings Rail */}
      <div className="col-span-3 sticky top-[76px] space-y-1.5">
        {SECTIONS.map(({ id, label, desc, Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`w-full text-left rounded-xl border px-3.5 py-3 transition-colors cursor-pointer ${
                active
                  ? 'border-white/[0.14] bg-[#1a1c20] text-white'
                  : 'border-transparent bg-transparent text-[#8e9098] hover:bg-white/[0.03] hover:text-[#e4e4e7]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#2bb673]' : 'text-[#74767e]'}`}
                  strokeWidth={1.6}
                />
                <span className="text-xs font-medium">{label}</span>
              </div>
              <p className="text-[11px] text-[#74767e] mt-1 pl-6.5">{desc}</p>
            </button>
          );
        })}
      </div>

      {/* Right 9 Cols: Focused Configuration Panel */}
      <div className="col-span-9 min-w-0 max-w-3xl space-y-5">
        {section === 'venue' && <VenueSettingsForm venue={venue} onSaved={onSaved} />}
        {section === 'pricing' && (
          <PitchPricingManager initialPitches={pitches} onSaved={onSaved} />
        )}
        {section === 'academy' && (
          <ProgramsManager initialPrograms={programs} onSaved={onSaved} />
        )}
        {section === 'security' && (
          <div className="space-y-5">
            <NotificationsCard alerts={alerts} />
            <AccountSecurityCard onSaved={onSaved} />
            <AppUpdateCard ota={ota} />
          </div>
        )}
      </div>
    </div>
  );
}
