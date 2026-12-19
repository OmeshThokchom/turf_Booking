import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BellRing,
  Building2,
  ChevronLeft,
  ChevronRight,
  Download,
  Dumbbell,
  IndianRupee,
  LogOut,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import {
  formatHour,
  formatINR,
  type BookingAddon,
  type Pitch,
  type TrainingProgram,
  type VenueSettings,
} from '@shared';
import type { OtaUpdateState } from '../../../hooks/useOtaUpdater';
import type { BookingAlertsState } from '../../../hooks/useBookingAlerts';
import { hapticTap } from '../../../lib/native';
import { IlsaLogo } from '../../../components/ui/IlsaLogo';
import { useDialog } from '../../../components/ui/DialogProvider';
import { VenueSettingsForm } from '../VenueSettingsForm';
import { ArenaProfileCard } from '../../profile/ArenaProfileCard';
import { PitchPricingManager } from '../PitchPricingManager';
import { AddonsManager } from '../AddonsManager';
import { ProgramsManager } from '../ProgramsManager';
import { AccountSecurityCard } from '../AccountSecurityCard';
import { AppUpdateCard } from '../AppUpdateCard';
import { NotificationsCard } from '../NotificationsCard';

type MobileSettingsSection =
  | 'profile'
  | 'venue'
  | 'pitches'
  | 'addons'
  | 'programs'
  | 'alerts'
  | 'security'
  | 'updates';

const SECTION_TITLES: Record<MobileSettingsSection, string> = {
  profile: 'Arena Profile',
  venue: 'Arena & Hours',
  pitches: 'Pitches & Rates',
  addons: 'Matchday Add-ons',
  programs: 'Training Academy',
  alerts: 'Realtime Alerts',
  security: 'Account & Security',
  updates: 'App Updates',
};

const IOS_TRANSITION_MS = 340;

interface MobileSettingsViewProps {
  venue: VenueSettings;
  pitches: Pitch[];
  programs: TrainingProgram[];
  addons: BookingAddon[];
  ota: OtaUpdateState;
  alerts: BookingAlertsState;
  onSaved: (msg: string) => Promise<void>;
  onRefresh: () => void;
  onLogout: () => void;
}

interface SettingsMenuRowProps {
  icon: ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  badge?: ReactNode;
  onClick: () => void;
}

function SettingsMenuRow({
  icon,
  iconBg,
  title,
  subtitle,
  badge,
  onClick,
}: SettingsMenuRowProps) {
  return (
    <button
      type="button"
      onClick={() => {
        hapticTap();
        onClick();
      }}
      className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-white/[0.045] transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${iconBg}`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-[13.5px] font-medium text-[#f4f4f5] leading-snug truncate">{title}</p>
          <p className="text-[11.5px] text-[#7c7e86] leading-snug truncate mt-0.5">{subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {badge}
        <ChevronRight className="w-4 h-4 text-[#5e6068]" strokeWidth={1.75} />
      </div>
    </button>
  );
}

export function MobileSettingsView({
  venue,
  pitches,
  programs,
  addons,
  ota,
  alerts,
  onSaved,
  onRefresh,
  onLogout,
}: MobileSettingsViewProps) {
  const { confirm } = useDialog();
  const [section, setSection] = useState<MobileSettingsSection | null>(null);
  const [renderedSection, setRenderedSection] = useState<MobileSettingsSection | null>(null);
  const [phase, setPhase] = useState<'idle' | 'entering' | 'active' | 'exiting'>('idle');
  const [rootCollapsed, setRootCollapsed] = useState(false);
  const rootScrollYRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const openSection = (next: MobileSettingsSection) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (timerRef.current) window.clearTimeout(timerRef.current);
    rootScrollYRef.current = window.scrollY;
    setRootCollapsed(false);
    setSection(next);
    setRenderedSection(next);
    setPhase('entering');

    // Frame 1 at translate3d(100%, 0, 0), Frame 2 slides smoothly to 0 like iOS UINavigationController
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setPhase('active');
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        timerRef.current = window.setTimeout(() => {
          setRootCollapsed(true);
        }, IOS_TRANSITION_MS);
      });
    });
  };

  const closeSection = () => {
    if (!section && phase !== 'active') return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    hapticTap();
    setRootCollapsed(false);
    setSection(null);
    setPhase('exiting');

    timerRef.current = window.setTimeout(() => {
      setRenderedSection(null);
      setPhase('idle');
      if (rootScrollYRef.current > 0) {
        window.scrollTo({ top: rootScrollYRef.current, behavior: 'instant' as ScrollBehavior });
      }
    }, IOS_TRANSITION_MS);
  };

  // Native iOS left-edge swipe right to pop back to Settings menu
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!section) return;
    const t = e.touches[0];
    if (t && t.clientX <= 36) {
      swipeStartRef.current = { x: t.clientX, y: t.clientY };
    } else {
      swipeStartRef.current = null;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || !section) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = Math.abs(t.clientY - start.y);
    if (dx > 58 && dy < 72) {
      closeSection();
    }
  };

  const activeAddonsCount = addons.filter((a) => a.is_active).length;
  const minPitchRate = pitches.reduce(
    (min, p) => (p.day_price < min ? p.day_price : min),
    pitches[0]?.day_price ?? 0
  );
  const socialCount = [venue.instagram_url, venue.facebook_url].filter((v) => v?.trim()).length;

  const alertBadge =
    alerts.permission === 'granted' && alerts.enabled ? (
      <span className="rounded-full bg-[#2bb673]/15 px-2 py-0.5 text-[10.5px] font-medium text-[#4cc38a]">
        On
      </span>
    ) : alerts.permission === 'denied' ? (
      <span className="rounded-full bg-[#e5484d]/15 px-2 py-0.5 text-[10.5px] font-medium text-[#f07175]">
        Blocked
      </span>
    ) : (
      <span className="rounded-full bg-[#d99b38]/15 px-2 py-0.5 text-[10.5px] font-medium text-[#eab354]">
        Setup
      </span>
    );

  const isDetailOpen = Boolean(section) && phase === 'active';
  const showDetailLayer = Boolean(renderedSection);

  const detailPhaseClass =
    phase === 'entering'
      ? 'ios-nav-detail-enter'
      : phase === 'active'
      ? 'ios-nav-detail-active'
      : 'ios-nav-detail-exit';

  return (
    <div
      className="ios-nav-stage pb-6"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* =================================================================== */}
      {/* LAYER 1: Root Native Settings Menu (parallax -26% when pushed)      */}
      {/* =================================================================== */}
      <div
        inert={isDetailOpen}
        className={`ios-nav-pane space-y-4 ${
          isDetailOpen
            ? `ios-nav-root-pushed absolute inset-x-0 top-0 ${rootCollapsed ? 'max-h-0 overflow-hidden invisible' : ''}`
            : 'ios-nav-root-active relative'
        }`}
      >
        {/* Top Profile Banner Row */}
        <button
          type="button"
          onClick={() => {
            hapticTap();
            openSection('profile');
          }}
          className="admin-glass flex w-full items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-[#18191d] p-4 text-left active:bg-white/[0.045] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/[0.1] bg-[#111215]">
              <IlsaLogo variant="mark" className="h-9 w-9" />
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-white truncate">{venue.name}</p>
              <p className="text-xs text-[#8e9098] truncate mt-0.5">
                WhatsApp ·{' '}
                {socialCount > 0 ? `${socialCount} social links` : 'Add Instagram & Facebook'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 shrink-0 text-[#5e6068]" strokeWidth={1.8} />
        </button>

        {/* Group 1: Arena & Catalog */}
        <div className="space-y-1.5">
          <p className="px-1.5 font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#6d6f78]">
            Arena &amp; Catalog
          </p>
          <div className="admin-glass overflow-hidden rounded-2xl border border-white/[0.09] bg-[#18191d] divide-y divide-white/[0.06]">
            <SettingsMenuRow
              icon={<Building2 className="w-4 h-4 text-[#4cc38a]" strokeWidth={1.7} />}
              iconBg="border-[#2bb673]/25 bg-[#2bb673]/12"
              title="Arena & Hours"
              subtitle={`${formatHour(venue.open_hour)} – ${formatHour(venue.close_hour)} · UPI & booking rules`}
              onClick={() => openSection('venue')}
            />
            <SettingsMenuRow
              icon={<IndianRupee className="w-4 h-4 text-[#eab354]" strokeWidth={1.7} />}
              iconBg="border-[#d99b38]/25 bg-[#d99b38]/12"
              title="Pitches & Rates"
              subtitle={
                pitches.length > 0
                  ? `${pitches.length} ${pitches.length === 1 ? 'pitch' : 'pitches'} · From ${formatINR(minPitchRate)}/hr`
                  : 'Hourly & weekend tariffs'
              }
              onClick={() => openSection('pitches')}
            />
            <SettingsMenuRow
              icon={<ShoppingBag className="w-4 h-4 text-[#60a5fa]" strokeWidth={1.7} />}
              iconBg="border-[#3b82f6]/25 bg-[#3b82f6]/12"
              title="Matchday Add-ons"
              subtitle="Boots, jerseys, balls & rental gear"
              badge={
                <span className="font-mono-num text-[11px] text-[#8e9098]">
                  {activeAddonsCount}
                </span>
              }
              onClick={() => openSection('addons')}
            />
            <SettingsMenuRow
              icon={<Dumbbell className="w-4 h-4 text-[#c084fc]" strokeWidth={1.7} />}
              iconBg="border-[#a855f7]/25 bg-[#a855f7]/12"
              title="Training Academy"
              subtitle={`${programs.length} coaching ${programs.length === 1 ? 'program' : 'programs'}`}
              onClick={() => openSection('programs')}
            />
          </div>
        </div>

        {/* Group 2: Alerts & Device */}
        <div className="space-y-1.5">
          <p className="px-1.5 font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#6d6f78]">
            Alerts &amp; Device
          </p>
          <div className="admin-glass overflow-hidden rounded-2xl border border-white/[0.09] bg-[#18191d] divide-y divide-white/[0.06]">
            <SettingsMenuRow
              icon={<BellRing className="w-4 h-4 text-[#4cc38a]" strokeWidth={1.7} />}
              iconBg="border-[#2bb673]/25 bg-[#2bb673]/12"
              title="Realtime Alerts"
              subtitle={
                alerts.backgroundMonitorActive
                  ? '24/7 Live Desk active on lock screen'
                  : 'Booking chime & Android notifications'
              }
              badge={alertBadge}
              onClick={() => openSection('alerts')}
            />
            <SettingsMenuRow
              icon={<ShieldCheck className="w-4 h-4 text-[#94a3b8]" strokeWidth={1.7} />}
              iconBg="border-white/[0.1] bg-white/[0.05]"
              title="Account & Password"
              subtitle="Owner login & password security"
              onClick={() => openSection('security')}
            />
            <SettingsMenuRow
              icon={<Download className="w-4 h-4 text-[#38bdf8]" strokeWidth={1.7} />}
              iconBg="border-[#0ea5e9]/25 bg-[#0ea5e9]/12"
              title="App Updates & APK"
              subtitle={`Installed v${ota.currentVersion}`}
              badge={
                ota.status === 'ready' ? (
                  <span className="rounded-full bg-[#2bb673]/15 px-2 py-0.5 text-[10.5px] font-medium text-[#4cc38a]">
                    Ready
                  </span>
                ) : (
                  <span className="font-mono-num text-[11px] text-[#7c7e86]">
                    v{ota.currentVersion}
                  </span>
                )
              }
              onClick={() => openSection('updates')}
            />
          </div>
        </div>

        {/* Compact Bottom Actions */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onRefresh();
            }}
            className="h-10 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#18191d] active:bg-[#23242a] text-xs font-medium text-[#ededed] cursor-pointer"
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
            className="h-10 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e5484d]/25 bg-[#e5484d]/10 active:bg-[#e5484d]/20 text-xs font-medium text-[#f07175] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* LAYER 2: iOS Push/Pop Detail Sub-Page (slides from right 100% -> 0) */}
      {/* =================================================================== */}
      {showDetailLayer && renderedSection && (
        <div
          className={`ios-nav-pane space-y-3.5 ${detailPhaseClass} ${
            isDetailOpen ? 'relative z-10' : 'absolute inset-x-0 top-0 z-10'
          }`}
        >
          {/* Native iOS Navigation Bar: ‹ Settings (left) + Centered Section Title */}
          <div className="relative flex h-9 items-center justify-between">
            <button
              type="button"
              onClick={closeSection}
              className="inline-flex items-center gap-0.5 -ml-1.5 pr-2 py-1 text-[13.5px] font-medium text-[#4cc38a] active:opacity-60 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
              <span>Settings</span>
            </button>

            <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-[13.5px] font-semibold text-white truncate max-w-[55%]">
              {SECTION_TITLES[renderedSection]}
            </span>

            <span className="w-14" aria-hidden="true" />
          </div>

          {renderedSection === 'profile' && <ArenaProfileCard venue={venue} onSaved={onSaved} />}
          {renderedSection === 'venue' && <VenueSettingsForm venue={venue} onSaved={onSaved} />}
          {renderedSection === 'pitches' && (
            <PitchPricingManager initialPitches={pitches} onSaved={onSaved} />
          )}
          {renderedSection === 'addons' && (
            <AddonsManager initialAddons={addons} onSaved={onSaved} />
          )}
          {renderedSection === 'programs' && (
            <ProgramsManager initialPrograms={programs} onSaved={onSaved} />
          )}
          {renderedSection === 'alerts' && <NotificationsCard alerts={alerts} />}
          {renderedSection === 'security' && <AccountSecurityCard onSaved={onSaved} />}
          {renderedSection === 'updates' && <AppUpdateCard ota={ota} />}
        </div>
      )}
    </div>
  );
}
