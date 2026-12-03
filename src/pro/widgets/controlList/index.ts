import { lazy, useMemo } from 'react';
import { SlidersHorizontalIcon } from '@hugeicons/core-free-icons';
import { useShallow } from 'zustand/react/shallow';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { isVisibleEntity } from '../shared/entities';
import { defineWidget } from '../types';
import { buildControlList, CONTROL_DOMAINS, type ControlListModel } from './model';

function useControlListModel(): ControlListModel {
  // An At Home card puts its picked entities under `control`; otherwise the house's own helpers and scripts,
  // without the device buttons HA files as configuration (restart, identify…).
  const entities = useAutoLayoutStore(useShallow((s) => s.domainGroups.control ?? CONTROL_DOMAINS.flatMap((d) => (s.domainGroups[d] ?? []).filter((e) => isVisibleEntity(e) && !e.entity_category))));
  return useMemo(() => buildControlList(entities), [entities]);
}

export const controlListWidget = defineWidget<ControlListModel>({
  id: 'control_list',
  section: 'media',
  title: 'Controls',
  icon: SlidersHorizontalIcon,
  sizes: ['w', 't', 'l'],
  defaultSize: 't',
  useModel: useControlListModel,
  // Owner choice (DESIGN.md, 2026-12-03): HeroUI rows (Switch, Slider, Select, Button).
  designs: [{ id: 'rows', name: 'Rows', description: 'Helpers and scripts in rows: switches, sliders, choices and buttons', Body: lazy(() => import('./ControlListCard')) }],
  subtitle: (m) => `${m.rows.length} controls`,
  fixture: {
    rows: [
      { kind: 'switch', id: 'input_boolean.guest_mode', domain: 'input_boolean', name: 'Guest mode', on: true, disabled: false },
      { kind: 'slider', id: 'input_number.night_light', domain: 'input_number', name: 'Night light level', value: 30, min: 0, max: 100, step: 5, label: '30 %', disabled: false },
      { kind: 'select', id: 'input_select.house_mode', domain: 'input_select', name: 'House mode', value: 'Home', options: ['Home', 'Away', 'Night'], disabled: false },
      { kind: 'button', id: 'script.good_night', domain: 'script', name: 'Good night', running: false, disabled: false }
    ]
  }
});
