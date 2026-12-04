/** Shared bits for the batch 3 (Home Assistant host) concepts. */
import type { SystemHostMetrics } from '@/hooks/useSystemMetrics';
import { LineChart, type LineSeries } from '../../../ui/bklit/LineChart';
import { NoHistory, toneOf, type Tone } from '../systemKit';
import type { HostKey, HostView } from './hostSamples';

export type HostLine = LineSeries & { key: HostKey };
export const LOADS: HostLine[] = [
  { key: 'load1m', label: '1 min', color: 'var(--accent)' },
  { key: 'load5m', label: '5 min', color: 'var(--warning)' },
  { key: 'load15m', label: '15 min', color: 'var(--success)' }
];
export const loadNow = (m: SystemHostMetrics, k: HostKey) => (k === 'load1m' ? m.load1m : k === 'load5m' ? m.load5m : m.load15m);

const WORDS: Record<string, [string, string, string]> = { load: ['Optimal', 'Elevated', 'High'], temp: ['Cool', 'Warm', 'Hot'], memory: ['Optimal', 'Elevated', 'Critical'], disk: ['Healthy', 'Filling', 'Critical'] };
const LIMITS = { load: [60, 85], temp: [60, 75], memory: [70, 90], disk: [80, 95] } as const;
export type Gauge = keyof typeof LIMITS;
export const toneFor = (g: Gauge, v: number): Tone => toneOf(v, LIMITS[g][0], LIMITS[g][1]);
export const wordFor = (g: Gauge, v: number) => WORDS[g][['success', 'warning', 'danger'].indexOf(toneFor(g, v))];
export const limits = (g: Gauge) => LIMITS[g];
/** Temperature on the dial's 0–100: 90 °C is the end. */
export const tempPct = (t: number) => Math.min(100, (t / 90) * 100);

/** The uptime sensor is a boot timestamp; say how long and since when. */
export function uptimeWords(raw: string): { since: string; span: string } {
  const t = Date.parse(raw);
  if (!Number.isFinite(t)) return { since: raw, span: '' };
  const h = Math.max(0, (Date.now() - t) / 3_600_000);
  const span = h >= 48 ? `${Math.floor(h / 24)} days` : h >= 1 ? `${Math.floor(h)} h` : `${Math.round(h * 60)} min`;
  return { since: new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), span };
}

export const amount = (v: number, u: string) => `${v.toFixed(1)} ${u}`;
export const drawn = (h: HostView, lines: HostLine[]) => h.history.some((p) => lines.some((l) => p.values[l.key] != null));

export function HostChart({ h, lines, label, format, height }: { h: HostView; lines: HostLine[]; label: string; format?: (v: number) => string; height?: number }) {
  return drawn(h, lines) ? <LineChart data={h.history} series={lines} ariaLabel={label} formatValue={format} height={height} fit /> : <NoHistory loading={h.loading} height={height} />;
}
