/** Rows for the Controls card: HA helpers and scripts, each with the control that fits it. */
import type { ResolvedEntity } from '@/types';
import { formatSensor } from '../sensorList/model';

export const CONTROL_DOMAINS = ['input_boolean', 'input_number', 'input_select', 'input_button', 'button', 'script'] as const;

export type ControlRow =
  | { kind: 'switch'; id: string; domain: string; name: string; on: boolean; disabled: boolean }
  | { kind: 'slider'; id: string; domain: string; name: string; value: number; min: number; max: number; step: number; label: string; disabled: boolean }
  | { kind: 'select'; id: string; domain: string; name: string; value: string; options: string[]; disabled: boolean }
  | { kind: 'button'; id: string; domain: string; name: string; running: boolean; disabled: boolean };

export interface ControlListModel {
  rows: ControlRow[];
}

const num = (v: unknown, fallback: number) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : fallback);

export function buildControlList(entities: readonly ResolvedEntity[]): ControlListModel {
  return {
    rows: entities.flatMap((e): ControlRow[] => {
      const base = { id: e.entity_id, domain: e.domain, name: e.name, disabled: e.state === 'unavailable' };
      if (e.domain === 'input_boolean') return [{ ...base, kind: 'switch', on: e.state === 'on' }];
      if (e.domain === 'input_number') {
        const min = num(e.attributes?.min, 0);
        const max = num(e.attributes?.max, 100);
        return [{ ...base, kind: 'slider', value: Math.min(max, Math.max(min, num(e.state, min))), min, max, step: num(e.attributes?.step, 1), label: formatSensor(e) }];
      }
      if (e.domain === 'input_select') return [{ ...base, kind: 'select', value: e.state, options: Array.isArray(e.attributes?.options) ? e.attributes.options.map(String) : [] }];
      if (e.domain === 'input_button' || e.domain === 'button' || e.domain === 'script') return [{ ...base, kind: 'button', running: e.domain === 'script' && e.state === 'on' }];
      return [];
    })
  };
}

/** The service call a row makes: switch on/off, a number, an option, or a press. */
export function controlCall(row: ControlRow, value?: boolean | number | string): { service: string; data: Record<string, unknown> } {
  if (row.kind === 'switch') return { service: value ? 'turn_on' : 'turn_off', data: {} };
  if (row.kind === 'slider') return { service: 'set_value', data: { value } };
  if (row.kind === 'select') return { service: 'select_option', data: { option: value } };
  return { service: row.domain === 'script' ? 'turn_on' : 'press', data: {} };
}
