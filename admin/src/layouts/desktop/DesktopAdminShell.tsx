import { useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  Home,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  RefreshCw,
  Settings,
  ShoppingBag,
  Sparkles,
  UserCircle,
} from 'lucide-react';
import { formatDisplayDate, formatHour, getIstNow } from '@shared';
import type { AdminTabKey } from '../../components/layout/BottomNavBar';
import { IlsaLogo } from '../../components/ui/IlsaLogo';
import { useDialog } from '../../components/ui/DialogProvider';
import type { AdminShellProps } from '../types';
import './desktop.css';

const SIDEBAR_STORAGE_KEY = 'ilsa_admin_sidebar_collapsed_v1';

const NAV_ITEMS: Array<{
  key: AdminTabKey;
  label: string;
  desc: string;
  Icon: typeof Home;
}> = [
  { key: 'home', label: 'Overview', desc: 'Live arena operations & schedule', Icon: Home },
  {
    key: 'bookings',
    label: 'Bookings',
    desc: 'Approve requests, payments & WhatsApp',
    Icon: ClipboardList,
  },
  {
    key: 'calendar',
    label: 'Calendar',
    desc: 'Monthly match schedule & daily agenda',
    Icon: CalendarDays,
  },
  {
    key: 'slots',
    label: 'Slot Board',
    desc: '30-min turf grid, walk-ins & blocks',
    Icon: CalendarClock,
  },
  {
    key: 'addons',
    label: 'Add-ons',
    desc: 'Matchday boots, jerseys, balls & rental gear',
    Icon: ShoppingBag,
  },
  {
    key: 'revenue',
    label: 'Revenue',
    desc: 'Collections, dues & payout ledger',
    Icon: BarChart3,
  },
  {
    key: 'profile',
    label: 'Profile',
    desc: 'Arena identity, WhatsApp, Instagram & Facebook',
    Icon: UserCircle,
  },
  {
    key: 'settings',
    label: 'Settings',
    desc: 'Arena hours, rates, academy & security',
    Icon: Settings,
  },
];

function loadInitialCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function DesktopAdminShell({
  venue,
  activeTab,
  pendingCount,
  todayCount,
  loading,
  ota,
  onSelectTab,
  onRefresh,
  onOpenScanner,
  onLogout,
  children,
}: AdminShellProps) {
  const { confirm } = useDialog();
  const [collapsed, setCollapsed] = useState<boolean>(loadInitialCollapsed);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
      // Ignore storage access errors
    }
  }, [collapsed]);

  const istNow = getIstNow();
  const isArenaOpen = venue
    ? istNow.hour >= venue.open_hour && istNow.hour < venue.close_hour
    : false;
  const isFloodlightsOn = venue
    ? isArenaOpen && istNow.hour >= venue.floodlight_start_hour
    : false;

  const currentMeta = NAV_ITEMS.find((item) => item.key === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="admin-desktop-shell flex min-h-screen">
      <div aria-hidden="true" className="admin-desktop-fog" />
      {/* =============================================================== */}
      {/* Collapsible Executive Left Sidebar                              */}
      {/* =============================================================== */}
      <aside
        className={`relative z-10 sticky top-0 h-screen shrink-0 border-r border-white/[0.08] bg-[#0c0d0f] flex flex-col justify-between select-none transition-[width] duration-200 ease-out overflow-hidden ${
          collapsed ? 'w-[72px]' : 'w-[236px] xl:w-[252px]'
        }`}
      >
        <div className={`${collapsed ? 'px-3 py-4' : 'p-4'} space-y-6`}>
          {/* Logo-only Crest Header + Live Arena Status */}
          <div
            className={`flex items-center ${
              collapsed ? 'justify-center' : 'justify-between gap-2 px-1'
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              title={`${venue?.name || 'ILSA'} Admin`}
              aria-label={`${venue?.name || 'ILSA'} Admin Home`}
              className="relative inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <IlsaLogo variant="mark" className="h-9 w-9 shrink-0" />
              {collapsed && (
                <span
                  title={isArenaOpen ? (isFloodlightsOn ? 'Floodlights active' : 'Arena open') : 'Closed'}
                  className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#0c0d0f] ${
                    isArenaOpen ? 'bg-[#2bb673]' : 'bg-[#71717a]'
                  }`}
                />
              )}
            </button>

            {!collapsed && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium whitespace-nowrap ${
                  isArenaOpen
                    ? 'border-[#2bb673]/30 bg-[#2bb673]/10 text-[#4cc38a]'
                    : 'border-white/[0.08] bg-[#16171a] text-[#85858b]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isArenaOpen ? 'bg-[#2bb673]' : 'bg-[#71717a]'
                  }`}
                />
                <span>{isArenaOpen ? (isFloodlightsOn ? 'Floodlights' : 'Open') : 'Closed'}</span>
              </span>
            )}
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Admin workspace navigation" className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 pb-1.5 font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#696a70]">
                Operations
              </p>
            )}
            {NAV_ITEMS.map(({ key, label, Icon }) => {
              const active = activeTab === key;
              const badge = key === 'bookings' ? pendingCount : 0;
              return (
                <button
                  key={key}
                  type="button"
                  title={collapsed ? (badge > 0 ? `${label} (${badge} pending)` : label) : undefined}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectTab(key)}
                  className={`group relative flex w-full h-10 items-center rounded-xl text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                    collapsed ? 'justify-center px-0' : 'justify-between px-3'
                  } ${
                    active
                      ? 'bg-[#1c1e22] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'text-[#8e9098] hover:bg-white/[0.04] hover:text-[#e4e4e7]'
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#2bb673]" />
                  )}

                  <span className="relative inline-flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        active ? 'text-[#2bb673]' : 'text-[#74767e] group-hover:text-[#c4c5cc]'
                      }`}
                      strokeWidth={1.65}
                    />
                    {!collapsed && <span className="whitespace-nowrap">{label}</span>}
                    {collapsed && badge > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 h-2 w-2 rounded-full bg-[#d99b38] ring-2 ring-[#0c0d0f]" />
                    )}
                  </span>

                  {!collapsed && badge > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#d99b38]/15 border border-[#d99b38]/35 px-1.5 font-mono-num text-[10.5px] font-medium text-[#eab354]">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Today Snapshot Pill (expanded only) */}
          {!collapsed && venue && (
            <div className="rounded-xl border border-white/[0.06] bg-[#141518] p-3 space-y-1.5">
              <p className="font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#74767e]">
                Today · IST
              </p>
              <p className="text-xs font-medium text-[#e4e4e7] truncate">
                {formatDisplayDate(istNow.dateStr)}
              </p>
              <p className="font-mono-num text-[11px] text-[#85858b] truncate">
                {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)} · {todayCount}{' '}
                {todayCount === 1 ? 'match' : 'matches'}
              </p>
            </div>
          )}
        </div>

        {/* Sidebar Footer Controls */}
        <div className={`${collapsed ? 'px-3 py-4' : 'p-4'} border-t border-white/[0.06] space-y-2`}>
          {ota.status === 'ready' && ota.readyBundleId && (
            <button
              type="button"
              onClick={ota.applyNow}
              title={`Apply update v${ota.latestVersion}`}
              className={`flex w-full items-center rounded-xl border border-[#2bb673]/30 bg-[#2bb673]/10 text-xs text-[#4cc38a] hover:bg-[#2bb673]/15 transition-colors cursor-pointer ${
                collapsed ? 'h-9 justify-center px-0' : 'justify-between gap-2 px-3 py-2'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                {!collapsed && <span className="truncate">Apply v{ota.latestVersion}</span>}
              </span>
              {!collapsed && <span className="font-mono-num text-[10px] uppercase">Restart</span>}
            </button>
          )}

          <button
            type="button"
            title={collapsed ? 'Sign out' : undefined}
            aria-label="Sign out"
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
            className={`flex w-full h-9 items-center rounded-xl text-xs font-medium text-[#85858b] hover:bg-[#e5484d]/10 hover:text-[#f07175] transition-colors duration-150 cursor-pointer ${
              collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
            }`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
            {!collapsed && <span className="whitespace-nowrap">Sign out</span>}
          </button>
        </div>
      </aside>

      {/* =============================================================== */}
      {/* Right Fluid Workspace Column                                    */}
      {/* =============================================================== */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Command Header */}
        <header className="sticky top-0 z-20 h-14 border-b border-white/[0.07] bg-[#111214]/92 backdrop-blur-md px-5 xl:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#18191c] hover:bg-[#222428] text-[#9fa1aa] hover:text-white transition-colors cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" strokeWidth={1.6} />
              ) : (
                <PanelLeftClose className="w-4 h-4" strokeWidth={1.6} />
              )}
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="text-[15px] font-semibold tracking-[-0.01em] text-[#f4f4f5] truncate">
                {currentMeta.label}
              </h1>
              <span className="hidden xl:inline text-xs text-[#74767e]">·</span>
              <p className="hidden xl:inline text-xs text-[#7c7e86] truncate">
                {currentMeta.desc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pendingCount > 0 && activeTab !== 'bookings' && (
              <button
                type="button"
                onClick={() => onSelectTab('bookings')}
                className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#d99b38]/30 bg-[#d99b38]/10 hover:bg-[#d99b38]/18 px-3 text-xs font-medium text-[#eab354] transition-colors cursor-pointer"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#d99b38]" />
                <span>{pendingCount} pending</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenScanner}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#2bb673]/35 bg-[#2bb673]/12 hover:bg-[#2bb673]/20 px-3 text-xs font-medium text-[#58d294] transition-colors cursor-pointer"
              title="Scan customer booking QR pass"
            >
              <QrCode className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Scan QR</span>
            </button>

            {activeTab !== 'slots' && (
              <button
                type="button"
                onClick={() => onSelectTab('slots')}
                className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#ededed] hover:bg-white px-3 text-xs font-medium text-[#111214] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.8} />
                <span>Walk-in slot</span>
              </button>
            )}

            <button
              type="button"
              onClick={onRefresh}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#18191c] hover:bg-[#222428] px-3 text-xs font-medium text-[#b4b6be] hover:text-white transition-colors cursor-pointer"
              title="Sync latest data"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#2bb673]' : ''}`}
                strokeWidth={1.6}
              />
              <span>Sync</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-[1380px] mx-auto px-6 xl:px-8 py-6 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
