/**
 * Health studio samples (docs/pro-ui/HEALTH.md): an ordinary weekday evening after a short night (HRV low, resting heart rate up), a big day (every goal passed,
 * a second lap on Move) and an iPhone with no Apple Watch (steps, distance and flights only, no heart or energy).
 * The numbers repeat from a seed, so every visit shows the same days.
 */
import type { HealthDayRow, HealthToday, HeartReading, MotionKind, MotionSpan } from '../../../lib/health/model';

export interface HealthSample {
  id: string;
  label: string;
  t: HealthToday;
}

/** A steady pseudo-random 0–1 for day `i` and series `k`. */
const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const wave = (i: number, k: number, mid: number, spread: number) => mid + (rnd(i, k) - 0.5) * 2 * spread;
/** A reading that drifts from day to day like a real one (slow swings, a little daily noise), not a fresh dice roll each day. */
const drift = (i: number, k: number, mid: number, spread: number) => mid + spread * (0.6 * Math.sin(i / 6.3 + k * 1.7) + 0.3 * Math.sin(i / 2.7 + k * 0.9) + 0.4 * (rnd(i, k) - 0.5));
const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d;

/** A share of the day's steps per hour: asleep at night, a commute, lunch, an evening walk. */
const SHAPE = [0, 0, 0, 0, 0, 0, 0.6, 3, 6, 4, 3, 3, 6, 5, 3, 3, 4, 7, 9, 6, 3, 2, 1, 0];
const SHAPE_SUM = SHAPE.reduce((a, b) => a + b, 0);

function hours(total: number, nowHour: number, minute: number): (number | null)[] {
  const done = SHAPE.slice(0, nowHour).reduce((a, b) => a + b, 0) + (SHAPE[nowHour] * minute) / 60;
  return SHAPE.map((s, h) => (h > nowHour ? null : Math.round((total * (h === nowHour ? (s * minute) / 60 : s)) / done)));
}

function history(watch: boolean, seed: number): HealthDayRow[] {
  const today = new Date(2026, 10, 29);
  const N = 365;
  return Array.from({ length: N }, (_, j) => {
    const i = j + seed;
    const d = new Date(today);
    d.setDate(today.getDate() - (N - j));
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    // A little more in summer, a little less in winter.
    const season = 1 + 0.15 * Math.sin(((d.getMonth() - 3) / 12) * 2 * Math.PI);
    const steps = Math.round(wave(i, 1, weekend ? 11000 : 8200, 3200) * season);
    const skipWeight = rnd(i, 9) > 0.35; // a scale used about one day in three
    const weight = skipWeight ? null : round(80.4 - (j / N) * 3 + (drift(i, 10, 0, 0.5)), 1);
    const fat = skipWeight ? null : round(20.4 - (j / N) * 2 + (drift(i, 14, 0, 0.4)), 1);
    return {
      date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      steps,
      activeEnergy: watch ? Math.round(wave(i, 2, weekend ? 560 : 430, 150) * season) : null,
      restingEnergy: watch ? Math.round(wave(i, 11, 1440, 50)) : null,
      exercise: watch ? Math.round(wave(i, 3, weekend ? 42 : 24, 16) * season) : null,
      distance: round(steps * 0.00076, 1),
      flights: Math.round(wave(i, 12, 10, 6)),
      pace: round(drift(i, 13, 10.6, 0.7), 1),
      restingHr: watch ? Math.round(drift(i, 4, 58, 3)) : null,
      hrv: watch ? Math.round(drift(i, 5, 47, 7)) : null,
      respRate: watch ? round(drift(i, 6, 14.6, 0.6), 1) : null,
      walkingHr: watch ? Math.round(drift(i, 7, 98, 5)) : null,
      vo2: watch ? round(41.8 + (j / N) * 1.4 + drift(i, 8, 0, 0.3), 1) : null,
      weight,
      bodyFat: fat,
      leanMass: weight != null && fat != null ? round(weight * (1 - fat / 100), 1) : null
    };
  });
}

const at = (h: number, m: number) => new Date(2026, 10, 29, h, m).getTime();
/** Today's motion as [hh:mm it started, kind], up to `end`. */
function motion(end: number, marks: [string, MotionKind][]): MotionSpan[] {
  const t = (hm: string) => at(+hm.slice(0, 2), +hm.slice(3));
  return marks.map(([hm, kind], k) => ({ from: t(hm), to: k + 1 < marks.length ? t(marks[k + 1][0]) : end, kind })).filter((m) => m.from < end);
}
const WORKDAY: [string, MotionKind][] = [['00:00', 'stationary'], ['07:20', 'walking'], ['07:45', 'automotive'], ['08:20', 'walking'], ['08:35', 'stationary'], ['12:30', 'walking'], ['13:05', 'stationary'], ['17:30', 'automotive'], ['18:05', 'walking'], ['18:25', 'stationary']];
const BIG_DAY: [string, MotionKind][] = [['00:00', 'stationary'], ['07:00', 'running'], ['07:55', 'walking'], ['08:15', 'stationary'], ['10:30', 'cycling'], ['12:10', 'walking'], ['13:00', 'stationary'], ['16:00', 'walking'], ['17:40', 'running'], ['18:20', 'walking'], ['18:45', 'stationary'], ['20:00', 'walking'], ['20:40', 'stationary']];
const GOALS = { move: 500, exercise: 30, steps: 10000 };
/** A reading every 8 minutes up to `end`: low asleep, higher by day, up with each walk, run or ride. */
const LIFT: Record<MotionKind, number> = { stationary: 0, unknown: 0, automotive: 4, walking: 28, cycling: 55, running: 78 };
function heart(end: number, spans: MotionSpan[], rest: number, seed: number): HeartReading[] {
  const out: HeartReading[] = [];
  for (let ms = at(0, 0), i = 0; ms <= end; ms += 8 * 60_000, i++) {
    const h = new Date(ms).getHours();
    const kind = spans.find((s) => ms >= s.from && ms < s.to)?.kind ?? 'stationary';
    const base = h < 7 ? rest - 4 : h < 8 || h >= 22 ? rest + 6 : rest + 14;
    out.push({ at: ms, bpm: Math.round(base + LIFT[kind] + (rnd(i, seed) - 0.5) * 10) });
  }
  return out;
}

const BODY = { bodyFat: 18.4, leanMass: 63.2, height: 181 };

export function healthSamples(): HealthSample[] {
  return [
    {
      id: 'normal',
      label: 'Ordinary evening',
      t: {
        now: at(18, 40),
        goals: GOALS,
        steps: 7412,
        activeEnergy: 386,
        restingEnergy: 1402,
        exercise: 21,
        distance: 5.6,
        flights: 9,
        hourlySteps: hours(7412, 18, 40),
        heartRate: 74,
        restingHr: 61,
        walkingHr: 96,
        hrv: 37,
        respRate: 14.4,
        vo2: 43.3,
        weight: 77.4,
        ...BODY,
        pace: 10.4,
        motion: motion(at(18, 40), WORKDAY),
        heartReadings: heart(at(18, 40), motion(at(18, 40), WORKDAY), 61, 21),
        days: history(true, 0)
      }
    },
    {
      id: 'great',
      label: 'Big day',
      t: {
        now: at(21, 30),
        goals: GOALS,
        steps: 16840,
        activeEnergy: 1120,
        restingEnergy: 1688,
        exercise: 74,
        distance: 13.2,
        flights: 23,
        hourlySteps: hours(16840, 21, 30),
        heartRate: 88,
        restingHr: 55,
        walkingHr: 101,
        hrv: 61,
        respRate: 14.9,
        vo2: 43.4,
        weight: 77.1,
        ...BODY,
        pace: 7.9,
        motion: motion(at(21, 30), BIG_DAY),
        heartReadings: heart(at(21, 30), motion(at(21, 30), BIG_DAY), 55, 22),
        days: history(true, 7)
      }
    },
    {
      id: 'phone',
      label: 'iPhone only',
      t: {
        now: at(13, 5),
        goals: GOALS,
        steps: 3120,
        activeEnergy: null,
        restingEnergy: null,
        exercise: null,
        distance: 2.3,
        flights: 4,
        hourlySteps: hours(3120, 13, 5),
        heartRate: null,
        restingHr: null,
        walkingHr: null,
        hrv: null,
        respRate: null,
        vo2: null,
        weight: null,
        bodyFat: null,
        leanMass: null,
        height: 181,
        pace: 11.4,
        motion: motion(at(13, 5), WORKDAY),
        heartReadings: [],
        days: history(false, 3)
      }
    }
  ];
}
