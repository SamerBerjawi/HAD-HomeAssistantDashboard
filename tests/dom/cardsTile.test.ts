// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { tileShape } from '../../packages/lovelace-cards/pro/tile';

describe('At Home widget cards shrunk in HA', () => {
  it('draws a row at one HA row, a stacked tile under three rows or ~4 columns, else the widget design', () => {
    expect(tileShape(95, 56)).toBe('row'); // 3 × 1
    expect(tileShape(200, 56)).toBe('row'); // 6 × 1
    expect(tileShape(95, 120)).toBe('stacked'); // 3 × 2
    expect(tileShape(200, 120)).toBe('stacked'); // 6 × 2
    expect(tileShape(95, 248)).toBe('stacked'); // 3 × 4
    expect(tileShape(200, 184)).toBeNull(); // 6 × 3, HAD's 1×1
  });
});
