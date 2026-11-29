/**
 * Pro Settings page (docs/pro-ui/DESIGN.md): a Kokonut SmoothTab of General (appearance, pages in the menu),
 * Connection (Home Assistant, home-network address, where settings are kept, sign out), Cameras (go2rtc streams),
 * Layouts (sharing, this screen, copy between devices, back to Auto) and Backups (export, import, server snapshots).
 * Everything writes the shared dashboard config, so the classic UI sees the same settings.
 */
import { useState, type ReactNode } from 'react';
import { CloudIcon, DashboardSquare01Icon, Settings01Icon, Video01Icon, Wifi01Icon } from '@hugeicons/core-free-icons';
import { SmoothTab } from '../ui/kokonutui/SmoothTab';
import { CamerasTab } from './settings/CamerasTab';
import { ConfigBackupsCard } from './settings/ConfigBackupsCard';
import { ConnectionTab } from './settings/ConnectionTab';
import { GeneralTab } from './settings/GeneralTab';
import { LayoutsTab } from './settings/LayoutsTab';

type Tab = 'general' | 'connection' | 'cameras' | 'layouts' | 'backups';
const TABS: { id: Tab; title: string; icon: typeof Settings01Icon }[] = [
  { id: 'general', title: 'General', icon: Settings01Icon },
  { id: 'connection', title: 'Connection', icon: Wifi01Icon },
  { id: 'cameras', title: 'Cameras', icon: Video01Icon },
  { id: 'layouts', title: 'Layouts', icon: DashboardSquare01Icon },
  { id: 'backups', title: 'Backups', icon: CloudIcon }
];
const PART: Record<Tab, () => ReactNode> = { general: GeneralTab, connection: ConnectionTab, cameras: CamerasTab, layouts: LayoutsTab, backups: ConfigBackupsCard };
const TAB_KEY = 'had.pro.settings.tab';

export default function ProSettings() {
  const [tab, setTab] = useState<Tab>(() => {
    const saved = localStorage.getItem(TAB_KEY) as Tab | null;
    return saved && saved in PART ? saved : 'general';
  });
  const pick = (id: string) => {
    setTab(id as Tab);
    localStorage.setItem(TAB_KEY, id);
  };
  const Part = PART[tab];
  return (
    <div className="@container flex min-w-0 flex-col gap-6">
      <SmoothTab items={TABS} value={tab} onChange={pick} label="Settings sections" mobileIconOnlyInactive className="min-w-0 self-start" />
      <Part key={tab} />
    </div>
  );
}
