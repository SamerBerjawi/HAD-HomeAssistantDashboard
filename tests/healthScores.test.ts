import { describe, expect, it } from 'vitest';
import { activityScore, baseline, loadScore, readinessScore, usualOf } from '@/pro/lib/health/scores';
import type { HealthDayRow } from '@/pro/lib/health/model';

const day = (i: number, v: Partial<HealthDayRow>): HealthDayRow => ({ date: `2026-11-${String(i + 1).padStart(2, '0')}`, steps: null, activeEnergy: null, restingEnergy: null, exercise: null, distance: null, flights: null, pace: null, restingHr: null, hrv: null, respRate: null, walkingHr: null, vo2: null, weight: null, bodyFat: null, leanMass: null, ...v });
const days = (n: number, f: (i: number) => Partial<HealthDayRow>) => Array.from({ length: n }, (_, i) => day(i, f(i)));

describe('health scores', () => {
  it('needs a week of history for a baseline', () => {
    expect(baseline([1, 2, 3, null, 5, 6])).toBeNull();
    const b = baseline([40, 50, 60, 40, 50, 60, 50])!;
    expect(b.mean).toBe(50);
    expect(usualOf(50, b)).toBe('usual');
    expect(usualOf(70, b)).toBe('above');
  });

  it('activity averages the goals it has, capped at 100 each', () => {
    const goals = { move: 500, exercise: 30, steps: 10000 };
    expect(activityScore({ activeEnergy: 1000, exercise: 15, steps: null }, goals)!.value).toBe(75);
    expect(activityScore({ activeEnergy: null, exercise: null, steps: null }, goals)).toBeNull();
  });

  it('readiness reads 70 on a usual day and rises with a higher HRV', () => {
    const hist = days(30, (i) => ({ hrv: 50 + (i % 2 ? 5 : -5), restingHr: 60 + (i % 2 ? 2 : -2), respRate: 15 }));
    expect(readinessScore({ hrv: 50, restingHr: 60, respRate: null }, hist)!.value).toBe(70);
    expect(readinessScore({ hrv: 60, restingHr: 58, respRate: null }, hist)!.value).toBeGreaterThan(80);
    expect(readinessScore({ hrv: 50, restingHr: 60, respRate: null }, hist.slice(0, 5))).toBeNull();
  });

  it('load is 50 on a usual day', () => {
    const hist = days(10, () => ({ activeEnergy: 400 }));
    expect(loadScore(400, hist)!.value).toBe(50);
    expect(loadScore(900, hist)!.value).toBe(100);
    expect(loadScore(null, hist)).toBeNull();
  });
});

describe('health periods', () => {
  it('counts a streak back from yesterday when today is not met yet', async () => {
    const { streakOf } = await import('@/pro/lib/health/periods');
    const hist = days(6, (i) => ({ steps: [12000, 3000, 11000, 12000, 10500, 2000][i] }));
    expect(streakOf(hist, (d) => (d.steps ?? 0) >= 10000)).toBe(3);
    expect(streakOf(hist.slice(0, 5), (d) => (d.steps ?? 0) >= 10000)).toBe(3);
  });
});
