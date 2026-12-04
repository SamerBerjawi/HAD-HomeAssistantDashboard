/**
 * The Home Assistant host's recorder history for the pro System page. Home Assistant's WebSocket
 * history sends compact states (`s`, `lu`), which the classic reader didn't parse, so every point
 * fell back to the current value. Read with `bucketHistory` instead. System Monitor's "Network in /
 * out" and "Packets in / out" are running totals, so they become per-second rates here.
 */
import type { SystemTimeseriesPoint } from '@/hooks/useSystemMetrics';
import { bucketHistory } from './nas';

const ids = (...names: string[]) => names.flatMap((n) => [`sensor.system_monitor_${n}`, `sensor.${n}`]);
export const HOST_HISTORY_IDS = {
  cpuUsage: ids('processor_use'),
  cpuTemp: ids('processor_temperature'),
  load1m: ids('load_1_min', 'load_1m'),
  load5m: ids('load_5_min', 'load_5m'),
  load15m: ids('load_15_min', 'load_15m'),
  memoryUsage: ids('memory_usage'),
  diskUsage: ids('disk_usage'),
  netIn: ids('network_in_end0', 'network_in'),
  netOut: ids('network_out_end0', 'network_out'),
  pktIn: ids('packets_in_end0', 'packets_in'),
  pktOut: ids('packets_out_end0', 'packets_out')
};

const BYTES: Record<string, number> = { b: 1, kb: 1e3, kib: 1024, mb: 1e6, mib: 1024 ** 2, gb: 1e9, gib: 1024 ** 3, tb: 1e12, tib: 1024 ** 4 };
const isRate = (unit: string) => unit.includes('/');

/** Per-second change between buckets; null over a gap or a reset (the counter restarts on reboot). */
function perSecond(values: (number | null)[], times: number[], scale: number): (number | null)[] {
  return values.map((v, i) => {
    const prev = values[i - 1];
    if (!i || v == null || prev == null || v < prev) return null;
    return ((v - prev) * scale) / ((times[i] - times[i - 1]) / 1000);
  });
}

export interface HostHistory {
  points: SystemTimeseriesPoint[];
  /** The network rate in the unit the chart uses, or null when the sensors already are rates. */
  net: { unit: string; inNow: number | null; outNow: number | null } | null;
}

export function hostHistory(res: Parameters<typeof bucketHistory>[0], start: number, end: number, buckets: number, units: { net: string }): HostHistory {
  // Gauges are averaged per bucket like Home Assistant's charts; counters keep the last value to difference.
  const rows = bucketHistory(res, HOST_HISTORY_IDS, start, end, buckets, ['cpuUsage', 'cpuTemp', 'load1m', 'load5m', 'load15m', 'memoryUsage', 'diskUsage']);
  if (!rows.length) return { points: [], net: null };
  const times = rows.map((r) => r.date.getTime());
  const col = (k: keyof typeof HOST_HISTORY_IDS) => rows.map((r) => r.values[k]);
  const netUnit = units.net.toLowerCase();
  const totals = !isRate(netUnit);
  const bytes = BYTES[netUnit] ?? BYTES.mib;
  const inB = totals ? perSecond(col('netIn'), times, bytes) : col('netIn');
  const outB = totals ? perSecond(col('netOut'), times, bytes) : col('netOut');
  // kB/s unless the busiest moment passes 1 MB/s.
  const peak = Math.max(0, ...[...inB, ...outB].filter((v): v is number => v != null));
  const div = totals ? (peak >= 1e6 ? 1e6 : 1e3) : 1;
  const pktIn = perSecond(col('pktIn'), times, 1);
  const pktOut = perSecond(col('pktOut'), times, 1);
  const n = (v: number | null) => (v == null ? NaN : v);
  const points = rows.map((r, i) => ({
    date: r.date,
    cpuUsage: n(r.values.cpuUsage),
    cpuTemp: n(r.values.cpuTemp),
    load1m: n(r.values.load1m),
    load5m: n(r.values.load5m),
    load15m: n(r.values.load15m),
    memoryUsage: n(r.values.memoryUsage),
    diskUsage: n(r.values.diskUsage),
    networkInRate: inB[i] == null ? NaN : +(inB[i]! / div).toFixed(2),
    networkOutRate: outB[i] == null ? NaN : +(outB[i]! / div).toFixed(2),
    packetsInRate: n(pktIn[i] == null ? null : Math.round(pktIn[i]!)),
    packetsOutRate: n(pktOut[i] == null ? null : Math.round(pktOut[i]!))
  }));
  const last = (k: 'networkInRate' | 'networkOutRate') => [...points].reverse().find((p) => Number.isFinite(p[k]))?.[k] ?? null;
  return { points, net: totals ? { unit: div === 1e6 ? 'MB/s' : 'kB/s', inNow: last('networkInRate'), outNow: last('networkOutRate') } : null };
}
