/**
 * The Network page's three sources as the pro page shows them, read from Home Assistant's states
 * with nothing filled in (owner, 2026-11-28: real data only): the TP-Link router (`router.ts`),
 * AdGuard Home and the Ookla speed test. A value HA does not report is '' or null; a source with no entities is null.
 * Unlike the classic hooks, no public IP lookup leaves the browser and no client, count or
 * address is invented.
 */
type Entity = { entity_id?: string; state?: string; last_changed?: string; attributes?: Record<string, unknown> };
type States = Record<string, Entity | undefined>;

const str = (v: unknown) => (typeof v === 'string' ? v : '');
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
  /** The update entity (the AdGuard Home app on HA OS has one; Docker installs don't). */
  version: string;
  latest: string;
  updateId?: string;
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
  const updateId = ids.find((id) => /^update\.adguard/.test(id));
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
    version: str(states[updateId ?? '']?.attributes?.installed_version),
    latest: states[updateId ?? '']?.state === 'on' ? str(states[updateId ?? '']?.attributes?.latest_version) : '',
    updateId,
    ids: { totalId: r.first(AG('dns_queries')), blockedId: r.first(AG('dns_queries_blocked')), safeBrowsingId: r.first(AG('safe_browsing_blocked')), parentalId: r.first(AG('parental_control_blocked')) }
  };
}

// ── Speed test ───────────────────────────────────────────────────────────────

export interface SpeedTestModel {
  download: number | null;
  upload: number | null;
  unit: string;
  /** Measured as a share of the plan, when the plan speeds are set in the integration's options. */
  downloadPlan: number | null;
  uploadPlan: number | null;
  ping: number | null;
  pingMin: number | null;
  pingMax: number | null;
  /** Ping while the line is loaded (the interquartile mean during the download / upload). */
  pingDown: number | null;
  pingDownMax: number | null;
  pingUp: number | null;
  pingUpMax: number | null;
  jitter: number | null;
  jitterDown: number | null;
  jitterUp: number | null;
  grade: string;
  /** How much ping rises under load (ms): the integration grades this A+ to F. */
  bloat: number | null;
  isp: string;
  server: string;
  /** When the last test ran (ms), or null. */
  lastTest: number | null;
  resultUrl: string;
  /** How a test is started: the Ookla integration's service, Home Assistant's update of the core Speedtest.net sensor, or an old start button. */
  run: { kind: 'ookla' } | { kind: 'update'; entityId: string } | { kind: 'button'; entityId: string } | null;
}

const ST = (...k: string[]) => k.flatMap((x) => [`sensor.ookla_speedtest_${x}`, `sensor.speedtest_${x}`]);

/**
 * The Ookla integration (hass-speedtest-ookla) names its sensors after their display names
 * ("Ping Min", "Download Jitter"); its README uses the attribute keys ("ping_low",
 * "jitter_during_download"). Both are read; the core Speedtest.net integration has download, upload and ping.
 */
export function readSpeedTest(states: States): SpeedTestModel | null {
  const ids = Object.keys(states);
  if (!ids.some((id) => /^(sensor|button)\.(ookla_)?speedtest_/.test(id))) return null;
  const r = reader(states);
  const url = r.raw(...ST('result_url'));
  const ping = r.n(...ST('ping'), 'sensor.speedtest_latency');
  const pingDown = r.n(...ST('download_ping', 'ping_during_download'));
  const pingUp = r.n(...ST('upload_ping', 'ping_during_upload'));
  const last = Date.parse(r.raw(...ST('last_test')));
  const button = ['button.ookla_speedtest_start', 'button.speedtest_start', 'button.ookla_speedtest_run'].find((id) => states[id]);
  const ookla = ids.some((id) => id.startsWith('sensor.ookla_speedtest_'));
  const downloadId = r.first(ST('download', 'download_speed'));
  return {
    download: r.n(...ST('download', 'download_speed')),
    upload: r.n(...ST('upload', 'upload_speed')),
    unit: r.unit(...ST('download', 'download_speed')) || 'Mbps',
    downloadPlan: r.n(...ST('download_plan_compliance', 'download_percent')),
    uploadPlan: r.n(...ST('upload_plan_compliance', 'upload_percent')),
    ping,
    pingMin: r.n(...ST('ping_min', 'ping_low')),
    pingMax: r.n(...ST('ping_max', 'ping_high')),
    pingDown,
    pingDownMax: r.n(...ST('download_ping_max', 'ping_high_during_download')),
    pingUp,
    pingUpMax: r.n(...ST('upload_ping_max', 'ping_high_during_upload')),
    jitter: r.n(...ST('jitter')),
    jitterDown: r.n(...ST('download_jitter', 'jitter_during_download')),
    jitterUp: r.n(...ST('upload_jitter', 'jitter_during_upload')),
    grade: r.raw(...ST('bufferbloat_grade')),
    // As the integration grades it: the worse loaded ping over idle (either one when only one is enabled).
    bloat: ping != null && (pingDown != null || pingUp != null) ? Math.max(0, Math.max(pingDown ?? -Infinity, pingUp ?? -Infinity) - ping) : null,
    isp: r.raw(...ST('isp')),
    server: r.raw(...ST('server')),
    lastTest: Number.isFinite(last) ? last : null,
    // Only a web link opens from the page.
    resultUrl: /^https:\/\//.test(url) ? url : '',
    run: button ? { kind: 'button', entityId: button } : ookla ? { kind: 'ookla' } : downloadId ? { kind: 'update', entityId: downloadId } : null
  };
}
