import type { ReactNode } from 'react';
import type { VenueSettings } from '@shared';
import type { AdminTabKey } from '../components/layout/BottomNavBar';
import type { OtaUpdateState } from '../hooks/useOtaUpdater';

export interface AdminShellProps {
  venue: VenueSettings | null;
  activeTab: AdminTabKey;
  pendingCount: number;
  todayCount: number;
  loading: boolean;
  ota: OtaUpdateState;
  onSelectTab: (tab: AdminTabKey) => void;
  onRefresh: () => void;
  onOpenScanner: () => void;
  onLogout: () => void;
  children: ReactNode;
}
