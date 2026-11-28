import { describe, expect, it } from 'vitest';
import { hostHistory } from '@/pro/lib/system/host';

const t0 = Date.UTC(2026, 10, 28, 10, 0, 0);
const at = (min: number) => (t0 + min * 60_000) / 1000;

describe('hostHistory', () => {
  // Home Assistant's WebSocket history: compact `s` / `lu` states.
  const res = {
    'sensor.system_monitor_memory_usage': [{ s: '40.0', lu: at(0) }, { s: '50.0', lu: at(30) }],
    'sensor.system_monitor_network_in_end0': [{ s: '100', lu: at(0) }, { s: '160', lu: at(30) }, { s: '220', lu: at(60) }],
    'sensor.system_monitor_network_out_end0': [{ s: '10', lu: at(0) }, { s: '10', lu: at(60) }],
    'sensor.system_monitor_packets_in_end0': [{ s: '1000', lu: at(0) }, { s: '19000', lu: at(30) }, { s: '50', lu: at(60) }]
  };
  const h = hostHistory(res, t0, t0 + 60 * 60_000, 2, { net: 'MiB' });

  it('reads the compact states and averages gauges over each bucket', () => {
    expect(h.points.map((p) => p.memoryUsage)).toEqual([40, 40, 50]);
    const r = hostHistory({ 'sensor.system_monitor_memory_usage': [{ s: '40', lu: at(0) }, { s: '60', lu: at(15) }, { s: 'unavailable', lu: at(40) }] }, t0, t0 + 60 * 60_000, 2, { net: 'MiB' });
    // 15 min at 40 then 15 at 60; then 10 min at 60 and the rest unavailable.
    expect(r.points.map((p) => p.memoryUsage)).toEqual([40, 50, 60]);
  });

  it('turns running totals into per-second rates', () => {
    // 60 MiB in 30 min = 34.95 kB/s.
    expect(h.points[1].networkInRate).toBeCloseTo((60 * 1024 ** 2) / 1800 / 1000, 1);
    expect(h.net).toEqual({ unit: 'kB/s', inNow: h.points[2].networkInRate, outNow: 0 });
    expect(Number.isNaN(h.points[0].networkInRate)).toBe(true);
    expect(h.points[1].packetsInRate).toBe(10);
  });

  it('leaves a counter reset (reboot) as a gap', () => {
    expect(Number.isNaN(h.points[2].packetsInRate)).toBe(true);
  });

  it('keeps sensors that already are rates as they are', () => {
    const r = hostHistory({ 'sensor.system_monitor_network_in_end0': [{ s: '2.5', lu: at(0) }] }, t0, t0 + 60_000, 1, { net: 'MB/s' });
    expect(r.points[1].networkInRate).toBe(2.5);
    expect(r.net).toBeNull();
  });
});
