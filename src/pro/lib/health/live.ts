/**
 * The live Health model (docs/pro-ui/HEALTH.md) from Home Assistant: the iPhone's companion-app sensors found by the
 * classic discovery (`services/healthDiscovery.ts`), today's values from their states, past days from the recorder's
 * daily statistics, today's step hours from its hourly statistics, and today's heart readings, today's motion and the
 * weigh-ins from the sensors' state history. Pure: the hook (`hooks/useHealthHome.ts`) does the fetching.
 */
import type { HAState } from '@/types';
import type { HealthMetricKey } from '@/types/health';
import { resolveHealthSensorsForDevice } from '@/services/healthDiscovery';
import type { HealthDayRow, HealthGoals, HealthToday, HeartReading, MotionKind, MotionSpan } from './model';

// shortcut: HA has no activity goals, so these are HAD's defaults; add them to Settings when someone asks.
export const DEFAULT_GOALS: HealthGoals = { move: 500, exercise: 30, steps: 10000 };

export type SensorKey = 'steps' | 'activeEnergy' | 'restingEnergy' | 'exercise' | 'distance' | 'flights' | 'pace' | 'heartRate' | 'restingHr' | 'walkingHr' | 'hrv' | 'respRate' | 'vo2' | 'weight' | 'height' | 'bodyFat' | 'leanMass';
const FROM: Record<SensorKey, HealthMetricKey> = {
  steps: 'healthSteps',
  activeEnergy: 'activeEnergy',
  restingEnergy: 'restingEnergy',
  exercise: 'exerciseTime',
  distance: 'distance',
  flights: 'flightsClimbed',
  pace: 'activePace',
  heartRate: 'heartRate',
  restingHr: 'restingHeartRate',
  walkingHr: 'walkingHeartRate',
  hrv: 'hrv',
  respRate: 'respiratoryRate',
  vo2: 'vo2Max',
  weight: 'weight',
  height: 'height',
  bodyFat: 'bodyFat',
  leanMass: 'leanBodyMass'
};
/** Daily totals that start again at midnight; a day's value is its total, not its average. */
export const CUMULATIVE: SensorKey[] = ['steps', 'activeEnergy', 'restingEnergy', 'exercise', 'distance', 'flights'];
/** Read from the daily statistics. Weight and composition come from the weigh-ins instead (a scale's value is held between weigh-ins). */
export const DAILY: SensorKey[] = [...CUMULATIVE, 'pace', 'restingHr', 'walkingHr', 'hrv', 'respRate', 'vo2'];
export const WEIGH_INS: SensorKey[] = ['weight', 'bodyFat', 'leanMass'];

export interface HealthSensors {
  device: string;
  name: string;
  ids: Partial<Record<SensorKey, string>>;
  /** The companion app's Activity sensor (what the phone thinks you're doing). */
  activity: string | null;
}
/** `selected` is the phone picked on the classic Health page (`ha_health_selected_device`), if any. */
export function healthSensors(states: Record<string, HAState>, selected?: string | null): HealthSensors | null {
  const { activeDevice } = resolveHealthSensorsForDevice(states, selected ?? undefined);
  if (!activeDevice) return null;
  const ids: Partial<Record<SensorKey, string>> = {};
  for (const k of Object.keys(FROM) as SensorKey[]) {
    const id = activeDevice.matchedMetrics[FROM[k]];
    if (id && states[id]) ids[k] = id;
  }
  if (!Object.keys(ids).length) return null;
  const activity = `sensor.${activeDevice.deviceId}_activity`;
  return { device: activeDevice.deviceId, name: activeDevice.deviceName, ids, activity: states[activity] ? activity : null };
}

/** A reading in the page's units: km, kcal, minutes, min/km, kg, cm. Unknown units pass through. */
export function toModel(k: SensorKey, v: number, unit: string | undefined): number {
  const u = (unit ?? '').toLowerCase();
  if (k === 'distance') return u === 'm' ? v / 1000 : u === 'mi' ? v * 1.609344 : v;
  if (k === 'activeEnergy' || k === 'restingEnergy') return u === 'kj' ? v / 4.184 : v;
  if (k === 'exercise') return u === 'h' ? v * 60 : u === 's' ? v / 60 : v;
  if (k === 'weight' || k === 'leanMass') return u === 'lb' || u === 'lbs' ? v * 0.45359237 : u === 'g' ? v / 1000 : v;
  if (k === 'height') return u === 'm' ? v * 100 : u === 'in' ? v * 2.54 : v;
  if (k === 'bodyFat') return v > 0 && v <= 1 ? v * 100 : v;
  if (k === 'pace') {
    if (v <= 0) return v;
    if (u === 'm/s') return 1000 / v / 60;
    if (u === 'km/h') return 60 / v;
    if (u === 's/m') return (v * 1000) / 60;
    if (u === 's/km') return v / 60;
  }
  return v;
}
const numOf = (s: string | undefined) => {
  const v = Number(s);
  return s != null && s !== '' && Number.isFinite(v) ? v : null;
};
const unitOf = (states: Record<string, HAState>, id: string | undefined) => (id ? (states[id]?.attributes?.unit_of_measurement as string | undefined) : undefined);

export const isoDay = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const midnight = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);

/** One row of `recorder/statistics_during_period`. */
export interface StatRow {
  start: number | string;
  mean?: number | null;
  max?: number | null;
  state?: number | null;
  change?: number | null;
}
const startMs = (s: number | string) => (typeof s === 'number' ? (s < 1e12 ? s * 1000 : s) : new Date(s).getTime());
export function statValue(k: SensorKey, r: StatRow): number | null {
  const v = CUMULATIVE.includes(k) ? (r.change ?? r.max ?? r.state) : (r.mean ?? r.state ?? r.max);
  return v != null && Number.isFinite(v) ? v : null;
}

export interface HealthHistory {
  /** Daily statistics per sensor. */
  daily: Partial<Record<SensorKey, StatRow[]>>;
  /** Today's hourly statistics for steps. */
  hourlySteps: StatRow[];
  /** State history: today's heart rate and activity, a year of weigh-ins. */
  heart: { state: string; timestamp: number }[];
  activity: { state: string; timestamp: number }[];
  weighIns: Partial<Record<SensorKey, { state: string; timestamp: number }[]>>;
}

const blankDay = (date: string): HealthDayRow => ({ date, steps: null, activeEnergy: null, restingEnergy: null, exercise: null, distance: null, flights: null, pace: null, restingHr: null, hrv: null, respRate: null, walkingHr: null, vo2: null, weight: null, bodyFat: null, leanMass: null });

/** The 365 days before today, oldest first, from the daily statistics and the weigh-ins. */
export function daysOf(h: HealthHistory, states: Record<string, HAState>, s: HealthSensors, now: number, n = 365): HealthDayRow[] {
  const today = midnight(now);
  const rows = new Map<string, HealthDayRow>();
  for (let i = n; i >= 1; i--) {
    const d = isoDay(new Date(today).setDate(new Date(today).getDate() - i));
    rows.set(d, blankDay(d));
  }
  for (const k of DAILY) {
    for (const r of h.daily[k] ?? []) {
      const row = rows.get(isoDay(startMs(r.start)));
      const v = statValue(k, r);
      if (row && v != null) (row as unknown as Record<SensorKey, number | null>)[k] = toModel(k, v, unitOf(states, s.ids[k]));
    }
  }
  for (const k of WEIGH_INS) {
    for (const p of h.weighIns[k] ?? []) {
      const row = rows.get(isoDay(p.timestamp));
      const v = numOf(p.state);
      if (row && v != null) (row as unknown as Record<SensorKey, number | null>)[k] = toModel(k, v, unitOf(states, s.ids[k]));
    }
  }
  return [...rows.values()];
}

/** Steps in each hour of today; null for hours to come. Takes `change` when the sensor has it, else the rise of the hour's highest value. */
export function hourlyOf(rows: StatRow[], now: number): (number | null)[] {
  const nowHour = new Date(now).getHours();
  const byHour = new Map(rows.filter((r) => startMs(r.start) >= midnight(now)).map((r) => [new Date(startMs(r.start)).getHours(), r]));
  let prevMax = 0;
  return Array.from({ length: 24 }, (_, h) => {
    if (h > nowHour) return null;
    const r = byHour.get(h);
    if (!r) return rows.length ? 0 : null;
    if (r.change != null) return Math.max(0, Math.round(r.change));
    const max = r.max ?? r.state ?? prevMax;
    const v = Math.max(0, max - prevMax);
    prevMax = Math.max(prevMax, max);
    return Math.round(v);
  });
}

export function heartOf(points: { state: string; timestamp: number }[], now: number): HeartReading[] {
  const from = midnight(now);
  return points.flatMap((p) => {
    const v = numOf(p.state);
    return v != null && v > 20 && v < 250 && p.timestamp >= from ? [{ at: p.timestamp, bpm: Math.round(v) }] : [];
  });
}

const KINDS: MotionKind[] = ['stationary', 'walking', 'running', 'cycling', 'automotive', 'unknown'];
/** Today's activity states as spans, from midnight (the state carried over) to now. */
export function motionOf(points: { state: string; timestamp: number }[], now: number): MotionSpan[] {
  const from = midnight(now);
  const spans: MotionSpan[] = [];
  points.forEach((p, i) => {
    const s = p.state.toLowerCase();
    const kind = (KINDS as string[]).includes(s) ? (s as MotionKind) : 'unknown';
    const start = Math.max(from, p.timestamp);
    const end = Math.min(now, points[i + 1]?.timestamp ?? now);
    if (end <= start) return;
    const last = spans[spans.length - 1];
    if (last && last.kind === kind && last.to === start) last.to = end;
    else spans.push({ from: start, to: end, kind });
  });
  return spans;
}

/** Today's page model; weight and composition only when a weigh-in happened today (older ones are in `days`). */
export function todayOf(states: Record<string, HAState>, s: HealthSensors, h: HealthHistory, now: number, goals = DEFAULT_GOALS): HealthToday {
  const read = (k: SensorKey) => {
    const id = s.ids[k];
    const v = id ? numOf(states[id]?.state) : null;
    return v == null || !id ? null : toModel(k, v, unitOf(states, id));
  };
  const weighedToday = (k: SensorKey) => {
    const id = s.ids[k];
    const changed = id ? states[id]?.last_changed : undefined;
    return changed && new Date(changed).getTime() >= midnight(now) ? read(k) : null;
  };
  return {
    now,
    goals,
    steps: read('steps'),
    activeEnergy: read('activeEnergy'),
    restingEnergy: read('restingEnergy'),
    exercise: read('exercise'),
    distance: read('distance'),
    flights: read('flights'),
    hourlySteps: s.ids.steps ? hourlyOf(h.hourlySteps, now) : Array.from({ length: 24 }, () => null),
    heartRate: read('heartRate'),
    restingHr: read('restingHr'),
    walkingHr: read('walkingHr'),
    hrv: read('hrv'),
    respRate: read('respRate'),
    vo2: read('vo2'),
    weight: weighedToday('weight'),
    bodyFat: weighedToday('bodyFat'),
    leanMass: weighedToday('leanMass'),
    height: read('height'),
    pace: read('pace'),
    heartReadings: heartOf(h.heart, now),
    motion: motionOf(h.activity, now),
    days: daysOf(h, states, s, now)
  };
}
