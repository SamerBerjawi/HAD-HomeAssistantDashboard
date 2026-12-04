import { lazy } from 'react';
import { Alert02Icon } from '@hugeicons/core-free-icons';
import { useDerivedModel } from '../shared/entities';
import { defineWidget } from '../types';
import { stateItems, type AttentionModel } from './model';

function useAttentionModel(): AttentionModel {
  return useDerivedModel(
    (s) => ({ items: stateItems(s.domainGroups) }),
    (m) => JSON.stringify(m.items)
  );
}

export const attentionWidget = defineWidget<AttentionModel>({
  id: 'attention',
  section: 'people',
  title: 'Attention',
  icon: Alert02Icon,
  sizes: ['w', 't', 'l'],
  defaultSize: 't',
  useModel: useAttentionModel,
  // Owner choice (DESIGN.md, 2026-12-03): a list, worst first, with a chip for the type.
  designs: [{ id: 'list', name: 'List', description: 'Repairs, low batteries, offline devices and updates, worst first', Body: lazy(() => import('./AttentionCard')) }],
  count: (m) => m.items.length,
  fixture: { items: [{ key: 'sensor.door_battery', kind: 'battery', tone: 'warning', title: 'Front door sensor', detail: 'Battery at 12 %', entityId: 'sensor.door_battery' }] }
});
