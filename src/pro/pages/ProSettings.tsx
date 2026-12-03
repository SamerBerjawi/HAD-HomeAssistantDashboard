/**
 * Pro Settings page (docs/pro-ui/DESIGN.md): a Kokonut SmoothTab of Connection (Home Assistant, home-network address,
 * where settings are kept, sign out) and Cameras (go2rtc streams). Appearance, pages, layouts, sync and backups
 * moved to the Customize hub (docs/pro-ui/CUSTOMIZE.md), which a card here opens.
 */
import { useState, type ReactNode } from 'react';
import { PaintBoardIcon, Video01Icon, Wifi01Icon } from '@hugeicons/core-free-icons';
import { SmoothTab } from '../ui/kokonutui/SmoothTab';
import { CustomizeButton } from '../components/customize/HubButtons';
import { CamerasTab } from './settings/CamerasTab';
import { ConnectionTab } from './settings/ConnectionTab';
import { Card } from './system/systemKit';

type Tab = 'connection' | 'cameras';
const TABS: { id: Tab; title: string; icon: typeof Wifi01Icon }[] = [
  { id: 'connection', title: 'Connection', icon: Wifi01Icon },
  { id: 'cameras', title: 'Cameras', icon: Video01Icon }
];
const PART: Record<Tab, () => ReactNode> = { connection: ConnectionTab, cameras: CamerasTab };
const TAB_KEY = 'had.pro.settings.tab';

export default function ProSettings() {
  const [tab, setTab] = useState<Tab>(() => {
    const saved = localStorage.getItem(TAB_KEY) as Tab | null;
    return saved && saved in PART ? saved : 'connection';
  });
  const pick = (id: string) => {
    setTab(id as Tab);
    localStorage.setItem(TAB_KEY, id);
  };
  const Part = PART[tab];
  return (
    <div className="@container flex min-w-0 flex-col gap-6">
      <Card title="Looks, pages, layouts and backups" icon={PaintBoardIcon} aside={<CustomizeButton view="home" />}>
        <p className="text-[13px] text-muted">Light and dark, the pages in the menu, rooms, entities, phone / tablet / desktop layouts, sharing and backups are all in Customize.</p>
      </Card>
      <SmoothTab items={TABS} value={tab} onChange={pick} label="Settings sections" mobileIconOnlyInactive className="min-w-0 self-start" />
      <Part key={tab} />
    </div>
  );
}
