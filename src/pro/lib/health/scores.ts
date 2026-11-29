/**
 * HAD's own daily scores (owner, 2026-11-29: "Yes, own scores"), in the spirit of Whoop and Oura but from
 * the iPhone's sensors only, each with its formula in words so the page can show how it was reached.
 * Not a medical measure. Baselines are your own last 30 days; a score needs at least 7 of them.
 */
import type { DayMetric, HealthDayRow, HealthGoals, HealthToday } from './model';

export const MIN_BASELINE_DAYS = 7;

export interface Baseline {
  mean: number;
  sd: number;
  /** Your usual range: one standard deviation either side. */
  low: number;
  high: number;
  min: number;
  max: number;
  n: number;
}

const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));

export function baseline(values: (number | null)[]): Baseline | null {
  const xs = values.filter((v): v is number => v != null && Number.isFinite(v));
  if (xs.length < MIN_BASELINE_DAYS) return null;
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  // A floor on the spread so a very steady metric doesn't make every small change look big.
  const sd = Math.max(Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length), Math.abs(mean) * 0.03, 1e-6);
  return { mean, sd, low: mean - sd, high: mean + sd, min: Math.min(...xs), max: Math.max(...xs), n: xs.length };
}

/** Your baseline for a metric: the last 30 days of `days`. */
export const baselineOf = (days: HealthDayRow[], k: DayMetric) => baseline(days.slice(-30).map((d) => d[k]));

/** Where a value sits against its baseline, in words; `higherIsBetter` null means neither way is better. */
export type Usual = 'above' | 'usual' | 'below';
export const usualOf = (v: number, b: Baseline): Usual => (v > b.high ? 'above' : v < b.low ? 'below' : 'usual');

export interface Contributor {
  key: string;
  label: string;
  value: number;
  unit: string;
  /** 0–100, this contributor's share of the score. */
  part: number;
  baseline: Baseline | null;
  goal?: number;
}
export interface Score {
  value: number;
  word: string;
  contributors: Contributor[];
  /** The formula, in words. */
  how: string;
}

/** Activity: how far along today's three goals you are, each counted up to its goal. */
export function activityScore(v: { activeEnergy: number | null; exercise: number | null; steps: number | null }, goals: HealthGoals): Score | null {
  const parts: Contributor[] = [];
  const add = (key: string, label: string, value: number | null, goal: number, unit: string) => {
    if (value != null && goal > 0) parts.push({ key, label, value, unit, goal, part: clamp((value / goal) * 100), baseline: null });
  };
  add('move', 'Move', v.activeEnergy, goals.move, 'kcal');
  add('exercise', 'Exercise', v.exercise, goals.exercise, 'min');
  add('steps', 'Steps', v.steps, goals.steps, 'steps');
  if (!parts.length) return null;
  const value = Math.round(parts.reduce((a, p) => a + p.part, 0) / parts.length);
  const word = value >= 100 ? 'Every goal met' : value >= 75 ? 'Nearly there' : value >= 40 ? 'On the way' : 'Just started';
  return { value, word, contributors: parts, how: `The average of your ${parts.map((p) => p.label.toLowerCase()).join(', ')} goals, each counted up to 100%.` };
}

/**
 * Readiness: today's heart rate variability, resting heart rate and breathing rate against your own 30 days.
 * Your usual reads 70; better than usual (higher HRV, lower resting heart rate) up to 100; breathing scores
 * best when it's steady. Weights: HRV half, resting heart rate a third, breathing the rest.
 */
export function readinessScore(v: { hrv: number | null; restingHr: number | null; respRate: number | null }, days: HealthDayRow[]): Score | null {
  const parts: (Contributor & { w: number })[] = [];
  const b = { hrv: baselineOf(days, 'hrv'), rhr: baselineOf(days, 'restingHr'), resp: baselineOf(days, 'respRate') };
  if (v.hrv != null && b.hrv) parts.push({ key: 'hrv', label: 'Heart rate variability', value: v.hrv, unit: 'ms', baseline: b.hrv, w: 0.5, part: clamp(70 + 20 * ((v.hrv - b.hrv.mean) / b.hrv.sd)) });
  if (v.restingHr != null && b.rhr) parts.push({ key: 'rhr', label: 'Resting heart rate', value: v.restingHr, unit: 'bpm', baseline: b.rhr, w: 0.35, part: clamp(70 + 20 * ((b.rhr.mean - v.restingHr) / b.rhr.sd)) });
  if (!parts.length) return null;
  if (v.respRate != null && b.resp) parts.push({ key: 'resp', label: 'Breathing rate', value: v.respRate, unit: 'br/min', baseline: b.resp, w: 0.15, part: clamp(90 - 20 * Math.abs((v.respRate - b.resp.mean) / b.resp.sd)) });
  const w = parts.reduce((a, p) => a + p.w, 0);
  const value = Math.round(parts.reduce((a, p) => a + p.part * p.w, 0) / w);
  const word = value >= 80 ? 'Ready' : value >= 60 ? 'Steady' : 'Take it easy';
  return {
    value,
    word,
    contributors: parts.map(({ w: _w, ...c }) => c),
    how: 'Heart rate variability (half), resting heart rate (a third) and breathing rate against your last 30 days. Your usual is 70; higher variability and a lower resting heart rate lift it.'
  };
}

/** Load: today's active energy against your usual day; 50 is a usual day, 100 twice that. */
export function loadScore(activeEnergy: number | null, days: HealthDayRow[]): Score | null {
  const b = baselineOf(days, 'activeEnergy');
  if (activeEnergy == null || !b || b.mean <= 0) return null;
  const value = Math.round(clamp((activeEnergy / b.mean) * 50));
  const word = value >= 85 ? 'Very high' : value >= 65 ? 'High' : value >= 35 ? 'Usual' : 'Light';
  return { value, word, contributors: [{ key: 'move', label: 'Active energy', value: activeEnergy, unit: 'kcal', baseline: b, part: value }], how: 'Today’s active energy against your average day over the last 30 days: 50 is a usual day, 100 is twice that or more.' };
}

export interface Scores {
  activity: Score | null;
  readiness: Score | null;
  load: Score | null;
}
export function scoresOf(t: HealthToday): Scores {
  return { activity: activityScore(t, t.goals), readiness: readinessScore(t, t.days), load: loadScore(t.activeEnergy, t.days) };
}

/** The scores of each of the last `n` past days, each against the 30 days before it (as far as the history goes). */
export function pastScores(t: HealthToday, n = 7): { date: string; activity: number | null; readiness: number | null; load: number | null }[] {
  return t.days.slice(-n).map((d) => {
    const i = t.days.indexOf(d);
    const before = t.days.slice(Math.max(0, i - 30), i);
    return { date: d.date, activity: activityScore(d, t.goals)?.value ?? null, readiness: readinessScore(d, before)?.value ?? null, load: loadScore(d.activeEnergy, before)?.value ?? null };
  });
}
