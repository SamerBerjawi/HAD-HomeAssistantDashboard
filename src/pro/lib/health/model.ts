/**
 * The Health page's data, as the iPhone's Home Assistant companion app reports it (docs/pro-ui/HEALTH.md):
 * today's totals and latest readings, the hours of today's steps and today's motion, and up to a year of past days
 * from the recorder (baselines use only the last 30).
 * Every value may be missing (null): no Apple Watch means no heart readings, a scale never used means no weight.
 */
export interface HealthGoals {
  /** Active energy, kcal. */
  move: number;
  /** Exercise, minutes. */
  exercise: number;
  steps: number;
}

/** One past day from the recorder (daily totals, or the day's last reading for the latest-value sensors). */
export interface HealthDayRow {
  /** YYYY-MM-DD */
  date: string;
  steps: number | null;
  activeEnergy: number | null;
  restingEnergy: number | null;
  exercise: number | null;
  /** km */
  distance: number | null;
  flights: number | null;
  /** Average active pace, minutes per km. */
  pace: number | null;
  restingHr: number | null;
  hrv: number | null;
  respRate: number | null;
  walkingHr: number | null;
  vo2: number | null;
  weight: number | null;
  /** %, from a smart scale's weigh-ins. */
  bodyFat: number | null;
  /** kg */
  leanMass: number | null;
}

export interface HealthToday {
  now: number;
  goals: HealthGoals;
  steps: number | null;
  activeEnergy: number | null;
  restingEnergy: number | null;
  exercise: number | null;
  /** Walking + running, km. */
  distance: number | null;
  flights: number | null;
  /** Steps in each hour of today, 0–23; null for hours still to come or not recorded. */
  hourlySteps: (number | null)[];
  heartRate: number | null;
  restingHr: number | null;
  walkingHr: number | null;
  hrv: number | null;
  respRate: number | null;
  vo2: number | null;
  weight: number | null;
  bodyFat: number | null;
  leanMass: number | null;
  height: number | null;
  /** Average active pace today, minutes per km. */
  pace: number | null;
  /** Today's heart rate readings as the sensor's history (the Watch takes one every few minutes), oldest first. */
  heartReadings: HeartReading[];
  /** What the phone thought you were doing today (the Activity sensor's history), in order. */
  motion: MotionSpan[];
  /** Past days before today, oldest first, up to a year. */
  days: HealthDayRow[];
}

export interface HeartReading {
  at: number;
  bpm: number;
}

/** The companion app's Activity sensor states. */
export type MotionKind = 'stationary' | 'walking' | 'running' | 'cycling' | 'automotive' | 'unknown';
export interface MotionSpan {
  from: number;
  to: number;
  kind: MotionKind;
}

export type DayMetric = Exclude<keyof HealthDayRow, 'date'>;
