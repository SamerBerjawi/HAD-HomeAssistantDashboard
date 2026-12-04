/**
 * The Attention card: what in the house needs a person, worst first. Repairs come from HA's
 * `repairs/list_issues` (admins only); low batteries, offline devices and updates from the states.
 */
import type { ResolvedEntity } from '@/types';
import { isVisibleEntity } from '../shared/entities';

export type AttentionKind = 'repair' | 'battery' | 'offline' | 'update';
export type AttentionTone = 'danger' | 'warning' | 'default';
export interface AttentionItem {
  key: string;
  kind: AttentionKind;
  tone: AttentionTone;
  title: string;
  detail: string;
  /** The entity whose more-info opens; repairs open HA's Repairs page instead. */
  entityId?: string;
}
export interface AttentionModel {
  items: AttentionItem[];
}
export interface RepairIssue {
  domain: string;
  issue_id: string;
  severity?: 'critical' | 'error' | 'warning';
  ignored?: boolean;
  translation_key?: string;
}

const LOW = 20;
const VERY_LOW = 10;
const TONES: AttentionTone[] = ['danger', 'warning', 'default'];
const KINDS: AttentionKind[] = ['repair', 'battery', 'offline', 'update'];
const words = (s: string) => s.replace(/[_.]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export function stateItems(groups: Record<string, readonly ResolvedEntity[]>): AttentionItem[] {
  const items: AttentionItem[] = [];
  const offline = new Map<string, { title: string; entityId: string; count: number }>();
  for (const [domain, list] of Object.entries(groups)) {
    for (const e of list) {
      if (!isVisibleEntity(e)) continue;
      if (e.state === 'unavailable') {
        // One row per device: a dead device takes all its entities with it.
        const key = e.device_id ?? e.entity_id;
        const row = offline.get(key) ?? { title: e.device?.name_by_user ?? e.device?.name ?? e.name, entityId: e.entity_id, count: 0 };
        row.count += 1;
        offline.set(key, row);
        continue;
      }
      const cls = e.attributes?.device_class;
      if (domain === 'update' && e.state === 'on') {
        const to = e.attributes?.latest_version;
        items.push({ key: e.entity_id, kind: 'update', tone: 'default', title: e.name, detail: to ? `Version ${to} is available` : 'An update is available', entityId: e.entity_id });
      } else if (domain === 'sensor' && cls === 'battery' && Number.isFinite(Number(e.state)) && Number(e.state) < LOW) {
        const pct = Math.round(Number(e.state));
        items.push({ key: e.entity_id, kind: 'battery', tone: pct < VERY_LOW ? 'danger' : 'warning', title: e.device?.name_by_user ?? e.device?.name ?? e.name, detail: `Battery at ${pct} %`, entityId: e.entity_id });
      } else if (domain === 'binary_sensor' && cls === 'battery' && e.state === 'on') {
        items.push({ key: e.entity_id, kind: 'battery', tone: 'warning', title: e.device?.name_by_user ?? e.device?.name ?? e.name, detail: 'Battery low', entityId: e.entity_id });
      }
    }
  }
  for (const [key, row] of offline) items.push({ key: 'offline|' + key, kind: 'offline', tone: 'warning', title: row.title, detail: row.count > 1 ? `Unavailable (${row.count} entities)` : 'Unavailable', entityId: row.entityId });
  return items;
}

export function repairItems(issues: readonly RepairIssue[]): AttentionItem[] {
  return issues
    .filter((i) => !i.ignored)
    .map((i) => ({ key: `repair|${i.domain}|${i.issue_id}`, kind: 'repair' as const, tone: i.severity === 'warning' ? ('warning' as const) : ('danger' as const), title: words(i.translation_key ?? i.issue_id), detail: words(i.domain) }));
}

/** Worst first: danger, then warning, then the rest; within a tone, repairs, batteries, offline, updates. */
export function sortAttention(items: readonly AttentionItem[]): AttentionItem[] {
  return [...items].sort((a, b) => TONES.indexOf(a.tone) - TONES.indexOf(b.tone) || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.title.localeCompare(b.title));
}
