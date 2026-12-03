/**
 * HAD's side of the Customize hub: pages in the menu (`navigation.hiddenPages` / `pageOrder`), appearance and
 * Devices & sync. At Home Cards swaps this file for `packages/lovelace-cards/pro/hub-adapter.tsx`.
 */
import { useEffect, useState } from 'react';
import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { CloudIcon, ComputerIcon, Moon02Icon, Sun03Icon } from '@hugeicons/core-free-icons';
import { useUserConfig } from '@/contexts/ConfigContext';
import { configSyncService, type SyncConnectionState } from '@/services/configSyncService';
import { orderedNavGroups } from '../proNav';
import { ConfigBackupsCard } from '../../pages/settings/ConfigBackupsCard';
import { LayoutsTab } from '../../pages/settings/LayoutsTab';
import { Card } from '../../pages/system/systemKit';
import type { SidebarNavGroup } from '../../ui/untitledui/SidebarSectionDividers';

export interface PagesSetting {
  groups: SidebarNavGroup[];
  hidden: ReadonlySet<string>;
  locked: ReadonlySet<string>;
  setShown: (id: string, shown: boolean) => void;
  /** The whole order after a drag. */
  setOrder: (ids: string[]) => void;
  /** Absent when the user can change pages. */
  note?: string;
}

const LOCKED = new Set(['overview', 'settings']);

export function usePagesSetting(): PagesSetting {
  const { config, updateConfig, flushPendingSave } = useUserConfig();
  const hidden = new Set(config.navigation?.hiddenPages ?? []);
  const save = (fn: (nav: NonNullable<typeof config.navigation>) => NonNullable<typeof config.navigation>) =>
    void updateConfig((prev) => ({ ...prev, navigation: fn(prev.navigation ?? {}) })).then(() => flushPendingSave());
  return {
    groups: orderedNavGroups(config.navigation?.pageOrder),
    hidden,
    locked: LOCKED,
    setShown: (id, shown) =>
      save((nav) => {
        const next = new Set(nav.hiddenPages ?? []);
        if (shown) next.delete(id);
        else next.add(id);
        return { ...nav, hiddenPages: [...next] };
      }),
    setOrder: (ids) => save((nav) => ({ ...nav, pageOrder: ids }))
  };
}

export const HAS_LOOK = true;

type Mode = 'auto' | 'light' | 'dark';
const MODES = [
  { id: 'auto', label: 'System', icon: ComputerIcon },
  { id: 'light', label: 'Light', icon: Sun03Icon },
  { id: 'dark', label: 'Dark', icon: Moon02Icon }
] as const;

/** Light, dark or the system's (moved here from Settings › General). */
export function LookPanel() {
  const { config, updateConfig } = useUserConfig();
  const mode: Mode = config.theme?.mode ?? config.theme?.themeMode ?? ((localStorage.getItem('theme_mode') as Mode | null) || 'auto');
  const setMode = (m: Mode) => {
    localStorage.setItem('theme_mode', m);
    void updateConfig((prev) => ({ ...prev, theme: { ...prev.theme, mode: m, themeMode: m } }));
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] text-muted">System follows this device’s light and dark setting.</p>
      <ToggleButtonGroup aria-label="Appearance" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([mode])} onSelectionChange={(k) => { const v = [...k][0] as Mode | undefined; if (v) setMode(v); }}>
        {MODES.map((m) => (
          <ToggleButton key={m.id} id={m.id} className="gap-1.5 px-3">
            <HugeiconsIcon icon={m.icon} size={14} />
            {m.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

const SYNC_WORDS: Record<SyncConnectionState, string> = {
  connected: 'Live: changes reach your other screens in seconds.',
  connecting: 'Connecting to the HAD server…',
  reconnecting: 'Reconnecting. Changes made meanwhile are kept on this screen and sent when it is back.',
  disconnected: 'Offline. Changes are kept on this screen and sent when the HAD server is back.'
};

function useSyncState(): SyncConnectionState {
  const [state, setState] = useState<SyncConnectionState>(() => configSyncService.getStatus());
  useEffect(() => configSyncService.subscribe({ onStatusChanged: setState }), []);
  return state;
}

/** Where settings live and how they reach other screens, then the layout controls and backups. */
export function SyncPanel() {
  const state = useSyncState();
  return (
    <div className="flex flex-col gap-3">
      <Card title="Saved on your HAD server" icon={CloudIcon}>
        <p className="text-[13px] text-muted">Everything you change here is saved on the HAD server, so every screen that signs in sees it. {SYNC_WORDS[state]}</p>
        <p className="text-[13px] text-muted">Each page keeps one arrangement per kind of screen: phone, tablet and desktop. A screen picks its kind by its width unless you pin it below.</p>
      </Card>
      <LayoutsTab />
      <ConfigBackupsCard />
    </div>
  );
}
