/** Rows for the Sensors card: one per sensor, its value as HA would show it. */
import type { ResolvedEntity } from '@/types';

export interface SensorRow {
  id: string;
  name: string;
  value: string;
  deviceClass?: string;
}
export interface SensorListModel {
  rows: SensorRow[];
}

const CLASSES = new Set(['temperature', 'humidity', 'carbon_dioxide', 'pm25', 'illuminance', 'pressure', 'power', 'aqi', 'volatile_organic_compounds']);
const DEFAULT_MAX = 8;
// shortcut: a long list means nobody picked sensors (HAD's own store, or a card with no `entities`), so it starts with
// the house's measurements; a picked list is shown as it is. Upgrade if a card needs to tell the two apart.
const PICKED_MAX = 12;

export function formatSensor(e: Pick<ResolvedEntity, 'state' | 'attributes'>): string {
  const unit = e.attributes?.unit_of_measurement as string | undefined;
  const n = Number(e.state);
  if (e.state === '' || !Number.isFinite(n)) return e.state === 'unavailable' || e.state === 'unknown' ? '—' : e.state;
  const text = n.toLocaleString(undefined, { maximumFractionDigits: Math.abs(n) >= 100 ? 0 : 1 });
  return unit ? `${text} ${unit}` : text;
}

export function buildSensorList(entities: readonly ResolvedEntity[]): SensorListModel {
  const picked = entities.length <= PICKED_MAX;
  const list = picked ? entities : entities.filter((e) => e.attributes?.state_class === 'measurement' && CLASSES.has(e.attributes?.device_class) && Number.isFinite(Number(e.state))).slice(0, DEFAULT_MAX);
  return { rows: list.map((e) => ({ id: e.entity_id, name: e.name, value: formatSensor(e), deviceClass: e.attributes?.device_class })) };
}

/** Numbers from a minimal `history/history_during_period` answer, oldest first. */
export function sparkValues(rows: readonly { s?: string; state?: string }[] | undefined): number[] {
  return (rows ?? []).map((r) => Number(r.s ?? r.state)).filter((v) => Number.isFinite(v));
}
