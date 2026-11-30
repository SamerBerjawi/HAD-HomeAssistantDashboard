/**
 * Studio samples for batch 3 (Home Assistant host): a calm host like the owner's, a busy one (hot,
 * memory and disk nearly full) and one whose System Monitor reports less (no temperature, load,
 * packets or totals). History is drawn here, smooth and repeatable; the live page reads the recorder.
 */
import type { SystemHostMetrics, SystemTimeseriesPoint } from '@/hooks/useSystemMetrics';
import type { HostPart } from '../../../hooks/useSystemHost';
import type { LineDatum } from '../../../ui/bklit/LineChart';
import { timeLabel } from '../systemKit';

export type HostKey = keyof Omit<SystemTimeseriesPoint, 'date'>;
export interface HostView {
  m: SystemHostMetrics;
  /** The recorder history, one datum per point with every `HostKey` (null for a gap). */
  history: LineDatum[];
  has: Record<HostPart, boolean>;
  /** The recorder history is still loading (live page). */
  loading?: boolean;
}

const KEYS: HostKey[] = ['cpuUsage', 'cpuTemp', 'load1m', 'load5m', 'load15m', 'memoryUsage', 'diskUsage', 'networkInRate', 'networkOutRate', 'packetsInRate', 'packetsOutRate'];
export const hostLines = (points: SystemTimeseriesPoint[]): LineDatum[] => points.map((p) => ({ label: timeLabel(p.date), values: Object.fromEntries(KEYS.map((k) => [k, Number.isFinite(p[k]) ? p[k] : null])) }));

const wave = (i: number, seed: number, base: number, amp: number) => Math.max(0, base + amp * Math.sin(i / 3 + seed) + (amp / 2) * Math.sin(i / 1.3 + seed * 2));
function draw(m: SystemHostMetrics, has: Record<HostPart, boolean>): LineDatum[] {
  return Array.from({ length: 24 }, (_, i) => {
    const at = (on: boolean, seed: number, base: number, amp: number, d = 1) => (on ? +wave(i, seed, base, amp).toFixed(d) : null);
    return {
      label: `${String(i).padStart(2, '0')}:00`,
      values: {
        cpuUsage: has.cpu ? Math.min(100, +wave(i, 1, m.cpuUsage * 0.8, m.cpuUsage * 0.3).toFixed(1)) : null,
        cpuTemp: at(has.temp, 2, m.cpuTemp * 0.95, 4),
        load1m: at(has.load, 3, m.load1m * 0.8, m.load1m * 0.5, 2),
        load5m: at(has.load, 3.6, m.load5m * 0.85, m.load5m * 0.3, 2),
        load15m: at(has.load, 4, m.load15m * 0.9, m.load15m * 0.15, 2),
        memoryUsage: at(has.memory, 5, m.memoryUsagePercent * 0.97, 3),
        diskUsage: has.disk ? +(m.diskUsagePercent - (23 - i) * 0.05).toFixed(1) : null,
        networkInRate: at(has.network, 6, m.networkInRate * 0.8, m.networkInRate * 0.6),
        networkOutRate: at(has.network, 7, m.networkOutRate * 0.8, m.networkOutRate * 0.6),
        packetsInRate: at(has.packets, 8, 180, 120, 0),
        packetsOutRate: at(has.packets, 9, 120, 90, 0)
      }
    };
  });
}

const ALL: Record<HostPart, boolean> = { cpu: true, temp: true, load: true, memory: true, disk: true, memoryUsed: true, memoryFree: true, diskUsed: true, diskFree: true, ip: true, network: true, packets: true, uptime: true };
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

const calm: SystemHostMetrics = {
  cpuUsage: 9,
  cpuUsageUnit: '%',
  cpuTemp: 47,
  cpuTempUnit: '°C',
  load1m: 0.42,
  load5m: 0.51,
  load15m: 0.55,
  memoryUsagePercent: 41,
  memoryUsed: 3.2,
  memoryUsedUnit: 'GiB',
  memoryFree: 4.6,
  memoryFreeUnit: 'GiB',
  memoryTotal: 7.8,
  memoryTotalUnit: 'GiB',
  diskUsagePercent: 29,
  diskUsed: 34.5,
  diskUsedUnit: 'GiB',
  diskFree: 82.1,
  diskFreeUnit: 'GiB',
  diskTotal: 116.6,
  diskTotalUnit: 'GiB',
  ipv4Address: '192.168.1.20',
  networkInRate: 42.5,
  networkInUnit: 'kB/s',
  networkOutRate: 18.2,
  networkOutUnit: 'kB/s',
  packetsIn: 1284112,
  packetsInUnit: 'packets',
  packetsOut: 987401,
  packetsOutUnit: 'packets',
  uptime: daysAgo(26.4)
};

export function hostSamples(): { id: string; label: string; h: HostView }[] {
  const busy: SystemHostMetrics = { ...calm, cpuUsage: 91, cpuTemp: 78, load1m: 3.84, load5m: 2.91, load15m: 1.62, memoryUsagePercent: 92, memoryUsed: 7.2, memoryFree: 0.6, diskUsagePercent: 96, diskUsed: 111.9, diskFree: 4.7, networkInRate: 2.4, networkInUnit: 'MB/s', networkOutRate: 0.9, networkOutUnit: 'MB/s', uptime: daysAgo(0.3) };
  const lessHas: Record<HostPart, boolean> = { ...ALL, temp: false, load: false, packets: false };
  const less: SystemHostMetrics = { ...calm, cpuUsage: 23, memoryUsagePercent: 63, memoryUsed: 2.5, memoryFree: 1.4, memoryTotal: 0, diskUsagePercent: 71, diskUsed: 21.3, diskFree: 8.6, diskTotal: 0, uptime: daysAgo(3.1) };
  return [
    { id: 'calm', label: 'Like yours · all normal', h: { m: calm, has: ALL, history: draw(calm, ALL) } },
    { id: 'busy', label: 'Needs attention · busy', h: { m: busy, has: ALL, history: draw(busy, ALL) } },
    { id: 'less', label: 'Reports less', h: { m: less, has: lessHas, history: draw(less, lessHas) } }
  ];
}
