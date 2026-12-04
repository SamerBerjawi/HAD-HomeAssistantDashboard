import { describe, expect, it } from 'vitest';
import { openWindowsOf } from '@/services/mobility/carMetrics';
import { durationText, windowsText } from '@/pro/lib/overviewCar';

const pos = (upperBound: number) => ({ doubleRange: { lowerBound: 0, upperBound } });

describe('car windows and durations', () => {
  it('reads which FordPass windows are open from doubleRange attributes', () => {
    const closed = { attributes: { friendly_name: 'Window Positions', icon: 'mdi:car-door', Driver: pos(0), Passenger: pos(0), RearDriver: pos(0), RearPassenger: pos(0) } };
    expect(openWindowsOf(closed)).toEqual([]);
    expect(openWindowsOf({ attributes: { ...closed.attributes, RearDriver: pos(40) } })).toEqual(['Rear driver']);
    expect(openWindowsOf({ attributes: { friendly_name: 'x' } })).toBeNull();
    expect(windowsText(['Rear driver'])).toBe('Rear driver window open');
    expect(windowsText(['Driver', 'Passenger'])).toBe('2 windows open');
  });

  it('formats fractional minutes with seconds', () => {
    expect(durationText(14.5)).toBe('14 min 30 sec');
    expect(durationText(14)).toBe('14 min');
    expect(durationText(0.5)).toBe('30 sec');
    expect(durationText(95)).toBe('1 h 35 min');
  });
});
