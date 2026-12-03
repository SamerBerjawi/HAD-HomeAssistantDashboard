/**
 * At Home Cards' side of the Customize hub (stands in for `src/pro/components/customize/hubAdapter.tsx`):
 * pages are the at-home strategy's `hide_views` / `view_order`, saved to the dashboard by an HA admin;
 * the look is HA's; settings are per HA user, so they already follow the user to every device.
 */
import { useEffect, useState } from 'react';
import {
  Car01Icon,
  CloudIcon,
  CpuIcon,
  DashboardSquare01Icon,
  FlashIcon,
  HeartCheckIcon,
  MusicNote01Icon,
  Robot01Icon,
  Router01Icon,
  Shield01Icon,
  Sofa01Icon
} from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';
import { LayoutsTab } from '../../../src/pro/pages/settings/LayoutsTab';
import { Card } from '../../../src/pro/pages/system/systemKit';
import type { SidebarNavGroup } from '../../../src/pro/ui/untitledui/SidebarSectionDividers';
import { useRuntime } from './runtime';
import { ordered, strings, VIEW_CHOICES, type Options } from './strategy';

export interface PagesSetting {
  groups: SidebarNavGroup[];
  hidden: ReadonlySet<string>;
  locked: ReadonlySet<string>;
  setShown: (id: string, shown: boolean) => void;
  setOrder: (ids: string[]) => void;
  note?: string;
}

const ICONS: Record<string, IconSvgElement> = {
  rooms: Sofa01Icon, energy: FlashIcon, security: Shield01Icon, media: MusicNote01Icon, mobility: Car01Icon,
  health: HeartCheckIcon, vacuums: Robot01Icon, system: CpuIcon, network: Router01Icon
};
type Lovelace = { strategy?: Options & { type?: string; [key: string]: unknown }; [key: string]: unknown };

export function usePagesSetting(): PagesSetting {
  const { hass } = useRuntime();
  const path = location.pathname.split('/')[1];
  // HA's default dashboard is url_path null.
  const urlPath = path === 'lovelace' ? null : path;
  const [dash, setDash] = useState<Lovelace | null>(null);
  useEffect(() => {
    hass.callWS<Lovelace>({ type: 'lovelace/config', url_path: urlPath }).then(setDash, () => setDash(null));
  }, [hass, urlPath]);
  const strategy = dash?.strategy;
  const ours = strategy?.type === 'custom:at-home';
  const admin = Boolean((hass.user as { is_admin?: boolean } | undefined)?.is_admin);
  const canEdit = ours && admin;
  const hidden = new Set(strings(strategy?.hide_views));
  const items = [
    { id: 'home', label: 'Overview', icon: DashboardSquare01Icon },
    ...ordered(VIEW_CHOICES, (c) => c.value, strings(strategy?.view_order)).map((c) => ({ id: c.value, label: c.label, icon: ICONS[c.value] ?? DashboardSquare01Icon }))
  ];
  const save = (patch: Partial<Options>) => {
    if (!canEdit || !dash || !strategy) return;
    const next: Lovelace = { ...dash, strategy: { ...strategy, ...patch } };
    for (const [k, v] of Object.entries(next.strategy!)) if (v === undefined) delete next.strategy![k];
    setDash(next);
    // HA rebuilds the dashboard from the new options once it is saved.
    hass.callWS({ type: 'lovelace/config/save', url_path: urlPath, config: next }).catch(() => setDash(dash));
  };
  return {
    groups: [{ label: 'Pages', items }],
    hidden,
    locked: canEdit ? new Set(['home']) : new Set(items.map((i) => i.id)),
    setShown: (id, shown) => {
      const next = new Set(hidden);
      if (shown) next.delete(id);
      else next.add(id);
      save({ hide_views: next.size ? [...next] : undefined });
    },
    setOrder: (ids) => save({ view_order: ids.filter((id) => id !== 'home') }),
    note: canEdit
      ? 'Pages are the same for everyone on this dashboard. A page shows only when your home has what it needs. Tap the eye to hide one; drag to reorder.'
      : ours
        ? 'Only a Home Assistant administrator can choose this dashboard’s pages.'
        : 'This dashboard was made by hand in Home Assistant, so its pages are set in Home Assistant’s own editor.'
  };
}

export const HAS_LOOK = false;
export function LookPanel() {
  return null;
}

export function SyncPanel() {
  const { hass } = useRuntime();
  const unsynced = (() => {
    try { return localStorage.getItem('ahc.pro.preferences.' + (hass.user?.id ?? 'local') + '.unsynced') === '1'; } catch { return false; }
  })();
  return (
    <div className="flex flex-col gap-3">
      <Card title="Saved with your Home Assistant user" icon={CloudIcon}>
        <p className="text-[13px] text-muted">
          What you change here is saved to your Home Assistant user, so it follows you to every phone, tablet and computer you sign in on. Other people keep their own.
          {unsynced ? ' Home Assistant hasn’t taken the last change yet; it is kept on this device and sent again with the next one.' : ''}
        </p>
        <p className="text-[13px] text-muted">Each page keeps one arrangement per kind of screen: phone, tablet and desktop. A screen picks its kind by its width unless you pin it below.</p>
      </Card>
      <LayoutsTab sharing={false} />
    </div>
  );
}
