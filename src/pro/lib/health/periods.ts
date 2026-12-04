/**
 * The Activity tab's ranges: a metric for today by hour, the last 7 or 30 days, or the last 12 months
 * (each month as its daily average), with today's running value as the last day.
 */
import type { Period } from '../energyHome';
import type { DayMetric, HealthDayRow, HealthToday } from './model';

export type ActivityMetric = 'steps' | 'distance' | 'flights' | 'activeEnergy' | 'restingEnergy' | 'exercise' | 'pace';
export interface Slot {
  label: string;
  /** YYYY-MM-DD for a day, YYYY-MM for a month, HH for an hour. */
  key: string;
  value: number | null;
}

const iso = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dayLabel = (date: string, long: boolean) => new Date(`${date}T12:00`).toLocaleDateString([], long ? { day: 'numeric', month: 'short' } : { weekday: 'short' });

/** Past days plus today as a row, oldest first. */
export function allDays(t: HealthToday): HealthDayRow[] {
  const today: HealthDayRow = { date: iso(t.now), steps: t.steps, activeEnergy: t.activeEnergy, restingEnergy: t.restingEnergy, exercise: t.exercise, distance: t.distance, flights: t.flights, pace: t.pace, restingHr: t.restingHr, hrv: t.hrv, respRate: t.respRate, walkingHr: t.walkingHr, vo2: t.vo2, weight: t.weight, bodyFat: t.bodyFat, leanMass: t.leanMass };
  return [...t.days, today];
}

const mean = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

export function slotsOf(t: HealthToday, m: DayMetric, p: Period): Slot[] {
  if (p === 'day') {
    // Only steps come by the hour; the other sensors give daily totals.
    if (m !== 'steps') return [];
    const now = new Date(t.now).getHours();
    return t.hourlySteps.slice(0, now + 1).map((v, h) => ({ label: `${String(h).padStart(2, '0')}:00`, key: String(h).padStart(2, '0'), value: v }));
  }
  const days = allDays(t);
  if (p === 'week' || p === 'month') {
    return days.slice(p === 'week' ? -7 : -30).map((d) => ({ label: dayLabel(d.date, p === 'month'), key: d.date, value: d[m] }));
  }
  const months = new Map<string, (number | null)[]>();
  for (const d of days) {
    const k = d.date.slice(0, 7);
    months.set(k, [...(months.get(k) ?? []), d[m]]);
  }
  return [...months.entries()].slice(-12).map(([k, xs]) => ({ key: k, label: new Date(`${k}-15T12:00`).toLocaleDateString([], { month: 'short' }), value: mean(xs) }));
}

/** The average of a range's slots that have a value (for a day, the hours so far). */
export const averageOf = (slots: Slot[]) => mean(slots.map((s) => s.value));
export const totalOf = (slots: Slot[]) => slots.reduce((a, s) => a + (s.value ?? 0), 0);

/** Days in a row up to today (or yesterday, if today isn't there yet) that pass `met`. */
export function streakOf(days: HealthDayRow[], met: (d: HealthDayRow) => boolean): number {
  let n = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (met(days[i])) n++;
    else if (i === days.length - 1) continue;
    else break;
  }
  return n;
}
