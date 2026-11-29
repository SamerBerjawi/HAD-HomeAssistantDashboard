import { describe, expect, it } from 'vitest';
import { hourlyOf, motionOf, statValue, toModel } from '@/pro/lib/health/live';

const now = new Date(2026, 10, 29, 10, 30).getTime();
const at = (h: number, m = 0) => new Date(2026, 10, 29, h, m).getTime();

describe('health live mappers', () => {
  it('takes a day total for cumulative sensors and the mean for readings', () => {
    expect(statValue('steps', { start: 0, change: 8000, max: 9000 })).toBe(8000);
    expect(statValue('steps', { start: 0, max: 9000 })).toBe(9000);
    expect(statValue('hrv', { start: 0, mean: 42, max: 60 })).toBe(42);
  });

  it('converts units to the page model', () => {
    expect(toModel('distance', 2500, 'm')).toBe(2.5);
    expect(toModel('bodyFat', 0.184, '%')).toBeCloseTo(18.4);
    expect(toModel('pace', 300, 's/km')).toBe(5);
  });

  it('turns the rise of hourly maxima into steps per hour', () => {
    const rows = [
      { start: at(8), max: 500 },
      { start: at(9), max: 1500 },
      { start: at(10), max: 1600 }
    ];
    const h = hourlyOf(rows, now);
    expect(h.slice(7, 12)).toEqual([0, 500, 1000, 100, null]);
  });

  it('builds motion spans from midnight to now, merging repeats', () => {
    const spans = motionOf(
      [
        { state: 'Stationary', timestamp: at(0) - 3600_000 },
        { state: 'Walking', timestamp: at(8) },
        { state: 'Walking', timestamp: at(8, 20) },
        { state: 'Automotive', timestamp: at(9) }
      ],
      now
    );
    expect(spans.map((s) => s.kind)).toEqual(['stationary', 'walking', 'automotive']);
    expect(spans[0].from).toBe(at(0));
    expect(spans[1].to).toBe(at(9));
    expect(spans[2].to).toBe(now);
  });
});
