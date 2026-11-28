/**
 * The Network page's three sources as the pro page shows them, read from Home Assistant's states
 * with nothing filled in (owner, 2026-11-28: real data only): the TP-Link router (`router.ts`),
 * AdGuard Home and the Ookla speed test. A value HA does not report is '' or null; a source with no entities is null.
 * Unlike the classic hooks, no public IP lookup leaves the browser and no client, count or
 * address is invented.
 */
type Entity = { entity_id?: string; state?: string; last_changed?: string; attributes?: Record<string, unknown> };
type States = Record<string, Entity | undefined>;

const bad = (v?: string) => v == null || v === '' || v === 'unknown' || v === 'unavailable';
const num = (v: string) => {
  const n = parseFloat(v.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : null;
};

function reader(states: States) {
  const first = (ids: string[]) => ids.find((id) => !bad(states[id]?.state));
  const raw = (...ids: string[]) => {
    const id = first(ids);
    return id ? String(states[id]!.state) : '';
  };
  const n = (...ids: string[]) => {
    const v = raw(...ids);
    return v ? num(v) : null;
  };
  const unit = (...ids: string[]) => {
    const id = first(ids);
    const u = id ? states[id]!.attributes?.unit_of_measurement : undefined;
    return typeof u === 'string' ? u : '';
  };
  const on = (id: string) => states[id]?.state === 'on';
  return { first, raw, n, unit, on };
}

import type { Toggle } from './router';
export * from './router';

// ── AdGuard Home ─────────────────────────────────────────────────────────────

export interface AdGuardModel {
  protection: Toggle | null;
  policies: Toggle[];
  total: number | null;
  blocked: number | null;
  ratio: number | null;
  safeBrowsing: number | null;
  parental: number | null;
  safeSearches: number | null;
  rules: number | null;
  speed: number | null;
  speedUnit: string;
  ids: { totalId?: string; blockedId?: string; safeBrowsingId?: string; parentalId?: string };
}

const AG = (k: string) => [`sensor.adguard_home_${k}`, `sensor.adguard_${k}`];

export function readAdGuard(states: States): AdGuardModel | null {
  const ids = Object.keys(states);
  if (!ids.some((id) => /^(sensor|switch)\.adguard_/.test(id))) return null;
  const r = reader(states);
  const sw = (key: string, label: string): Toggle | null => {
    const id = [`switch.adguard_home_${key}`, `switch.adguard_${key}`].find((i) => states[i]);
    return id ? { key, label, entityId: id, on: r.on(id) } : null;
  };
  const policies = [sw('filtering', 'Filtering'), sw('safe_browsing', 'Safe browsing'), sw('parental_control', 'Parental control'), sw('safe_search', 'Safe search'), sw('query_log', 'Query log')].filter((t): t is Toggle => !!t);
  const total = r.n(...AG('dns_queries'));
  const blocked = r.n(...AG('dns_queries_blocked'));
  return {
    protection: sw('protection', 'Protection'),
    policies,
    total,
    blocked,
    ratio: r.n(...AG('dns_queries_blocked_ratio')) ?? (total && blocked != null ? (blocked / total) * 100 : null),
    safeBrowsing: r.n(...AG('safe_browsing_blocked')),
    parental: r.n(...AG('parental_control_blocked')),
    safeSearches: r.n(...AG('safe_searches_enforced')),
    rules: r.n(...AG('rules_count')),
    speed: r.n(...AG('average_processing_speed')),
    speedUnit: r.unit(...AG('average_processing_speed')) || 'ms',
    ids: { totalId: r.first(AG('dns_queries')), blockedId: r.first(AG('dns_queries_blocked')), safeBrowsingId: r.first(AG('safe_browsing_blocked')), parentalId: r.first(AG('parental_control_blocked')) }
  };
}

// ── Speed test ───────────────────────────────────────────────────────────────

export interface SpeedTestModel {
  download: number | null;
  upload: number | null;
  unit: string;
  downloadPlan: number | null;
  uploadPlan: number | null;
  ping: number | null;
  pingMin: number | null;
  pingMax: number | null;
  jitter: number | null;
  jitterDown: number | null;
  jitterUp: number | null;
  grade: string;
  isp: string;
  server: string;
  lastTest: string;
  resultUrl: string;
  start?: string;
}

const ST = (k: string) => [`sensor.ookla_speedtest_${k}`, `sensor.speedtest_${k}`];

export function readSpeedTest(states: States): SpeedTestModel | null {
  const ids = Object.keys(states);
  if (!ids.some((id) => /^(sensor|button)\.(ookla_)?speedtest_/.test(id))) return null;
  const r = reader(states);
  const url = r.raw(...ST('result_url'));
  return {
    download: r.n(...ST('download'), 'sensor.speedtest_download_speed'),
    upload: r.n(...ST('upload'), 'sensor.speedtest_upload_speed'),
    unit: r.unit(...ST('download'), 'sensor.speedtest_download_speed') || 'Mbps',
    downloadPlan: r.n(...ST('download_percent')),
    uploadPlan: r.n(...ST('upload_percent')),
    ping: r.n(...ST('ping'), 'sensor.speedtest_latency'),
    pingMin: r.n(...ST('ping_min')),
    pingMax: r.n(...ST('ping_max')),
    jitter: r.n(...ST('jitter')),
    jitterDown: r.n(...ST('jitter_during_download')),
    jitterUp: r.n(...ST('jitter_during_upload')),
    grade: r.raw(...ST('bufferbloat_grade')),
    isp: r.raw(...ST('isp')),
    server: r.raw(...ST('server')),
    lastTest: r.raw(...ST('last_test')),
    // Only a web link opens from the page.
    resultUrl: /^https:\/\//.test(url) ? url : '',
    start: ['button.ookla_speedtest_start', 'button.speedtest_start', 'button.ookla_speedtest_run'].find((id) => states[id])
  };
}
