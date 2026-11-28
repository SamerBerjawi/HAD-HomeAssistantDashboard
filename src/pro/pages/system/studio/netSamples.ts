/**
 * Samples for batches 5 (AdGuard Home) and 6 (speed test), shaped as `readAdGuard` and
 * `readSpeedTest` return them, with a day of history. AdGuard: a busy home with everything on, a
 * quiet flat with fewer policies and no history yet, and protection off. Speed test: fibre doing
 * what it should, cable with lag under load and below plan, and the core Speedtest.net
 * integration (download, upload and ping only).
 */
import type { AdGuardTimeseriesPoint, SpeedTestTimeseriesPoint } from '@/types/network';
import type { AdGuardModel, SpeedTestModel } from '../../../lib/network/network';
import type { Toggle } from '../../../lib/network/router';

export type AdGuardService = 'add_url' | 'remove_url' | 'enable_url' | 'disable_url' | 'refresh';
export interface AdGuardView {
  a: AdGuardModel;
  history: AdGuardTimeseriesPoint[];
  loading?: boolean;
  act: { toggle: (entityId: string, on: boolean) => void; service: (name: AdGuardService, data: Record<string, unknown>) => Promise<unknown> | void };
}
export interface SpeedView {
  s: SpeedTestModel;
  history: SpeedTestTimeseriesPoint[];
  loading?: boolean;
  act: { run: () => void };
}

const NOW = Date.UTC(2026, 10, 28, 18, 0, 0);
const H = 3600_000;
const noop = () => undefined;

const sw = (key: string, label: string, on: boolean): Toggle => ({ key, label, entityId: `switch.adguard_home_${key}`, on });

function adguardHistory(perHour: number, share: number): AdGuardTimeseriesPoint[] {
  // AdGuard's sensors are rolling 24 h totals, so each point is "the last day, as of then".
  return Array.from({ length: 25 }, (_, i) => {
    const wave = 1 + 0.18 * Math.sin((i / 24) * 2 * Math.PI - 1.2);
    const total = Math.round(perHour * 24 * wave);
    return { date: new Date(NOW - (24 - i) * H), totalQueries: total, blockedQueries: Math.round(total * share * (0.92 + 0.08 * Math.cos(i))), safeBrowsingBlocked: Math.round(i / 3), parentalBlocked: Math.round(i / 6) };
  });
}

function adguard(p: Partial<AdGuardModel> & { on?: Record<string, boolean> }): AdGuardModel {
  const on = { protection: true, filtering: true, safe_browsing: true, parental_control: true, safe_search: true, query_log: true, ...p.on };
  const total = p.total ?? 48210;
  const blocked = p.blocked ?? 8870;
  return {
    protection: sw('protection', 'Protection', on.protection),
    policies: [sw('filtering', 'Filtering', on.filtering), sw('safe_browsing', 'Safe browsing', on.safe_browsing), sw('parental_control', 'Parental control', on.parental_control), sw('safe_search', 'Safe search', on.safe_search), sw('query_log', 'Query log', on.query_log)],
    total,
    blocked,
    ratio: total ? (blocked / total) * 100 : null,
    safeBrowsing: 7,
    parental: 3,
    safeSearches: 42,
    rules: 184_302,
    speed: 3.4,
    speedUnit: 'ms',
    ids: {},
    version: 'v0.107.56',
    latest: '',
    updateId: 'update.adguard_home',
    ...p
  };
}

export function adguardSamples(): { id: string; label: string; a: AdGuardView }[] {
  const act = { toggle: noop, service: noop };
  return [
    { id: 'busy', label: 'Busy home', a: { a: adguard({ latest: 'v0.107.57' }), history: adguardHistory(2000, 0.184), act } },
    {
      id: 'quiet',
      label: 'Quiet flat',
      a: { a: adguard({ total: 6120, blocked: 540, safeBrowsing: 0, parental: null, safeSearches: null, rules: 52_118, speed: 1.2, on: { parental_control: false, safe_search: false }, version: '', updateId: undefined }), history: [], act }
    },
    {
      id: 'off',
      label: 'Protection off',
      a: { a: adguard({ total: 31800, blocked: 0, safeBrowsing: 0, parental: 0, speed: 118, on: { protection: false, query_log: false } }), history: adguardHistory(1300, 0.12).map((x, i) => (i > 18 ? { ...x, blockedQueries: Math.round(x.blockedQueries * (24 - i) * 0.15) } : x)), act }
    }
  ];
}

function speedHistory(down: number, up: number, ping: number, every = 1): SpeedTestTimeseriesPoint[] {
  const out: SpeedTestTimeseriesPoint[] = [];
  for (let i = 0; i <= 24; i += every) {
    const evening = i >= 18 && i <= 22 ? 0.78 : 1;
    out.push({ date: new Date(NOW - (24 - i) * H), downloadMbps: Math.round(down * evening * (0.94 + 0.06 * Math.sin(i))), uploadMbps: Math.round(up * (0.95 + 0.05 * Math.cos(i))), pingMs: +(ping * (evening < 1 ? 1.6 : 1) * (0.9 + 0.2 * Math.abs(Math.sin(i / 2)))).toFixed(1), jitterMs: +(ping * 0.25 * (1 + Math.abs(Math.cos(i)))).toFixed(1) });
  }
  return out;
}

const base: SpeedTestModel = {
  download: 941.2,
  upload: 486.4,
  unit: 'Mbit/s',
  downloadPlan: 94.1,
  uploadPlan: 97.3,
  ping: 3.8,
  pingMin: 3.1,
  pingMax: 5.2,
  pingDown: 6.4,
  pingDownMax: 11.8,
  pingUp: 5.1,
  pingUpMax: 9.6,
  jitter: 0.6,
  jitterDown: 1.4,
  jitterUp: 0.9,
  grade: 'A+',
  bloat: 2.6,
  isp: 'Fibre Co',
  server: 'Metro Net (Amsterdam, Netherlands)',
  lastTest: NOW - 2 * H,
  resultUrl: 'https://www.speedtest.net/result/c/00000000-0000-0000-0000-000000000000',
  run: { kind: 'ookla' }
};

export function speedSamples(): { id: string; label: string; s: SpeedView }[] {
  const act = { run: noop };
  return [
    { id: 'fibre', label: 'Fibre', s: { s: base, history: speedHistory(930, 480, 4), act } },
    {
      id: 'cable',
      label: 'Cable, laggy',
      s: {
        s: { ...base, download: 312.6, upload: 22.1, downloadPlan: 62.5, uploadPlan: 88.4, ping: 18.2, pingMin: 14.9, pingMax: 31.0, pingDown: 41.5, pingDownMax: 88.0, pingUp: 112.7, pingUpMax: 260.4, jitter: 4.8, jitterDown: 12.6, jitterUp: 38.9, grade: 'C', bloat: 94.5, isp: 'Cable Net', server: 'City Fibre (Utrecht, Netherlands)', lastTest: NOW - 26 * H },
        history: speedHistory(330, 22, 18, 3),
        act
      }
    },
    {
      id: 'core',
      label: 'Speedtest.net (core)',
      s: {
        s: { ...base, download: 488.3, upload: 51.0, downloadPlan: null, uploadPlan: null, ping: 9, pingMin: null, pingMax: null, pingDown: null, pingDownMax: null, pingUp: null, pingUpMax: null, jitter: null, jitterDown: null, jitterUp: null, grade: '', bloat: null, isp: '', server: '', lastTest: null, resultUrl: '', run: { kind: 'update', entityId: 'sensor.speedtest_download' } },
        history: speedHistory(490, 51, 9, 1).map((p) => ({ ...p, jitterMs: 0 })),
        act
      }
    }
  ];
}
