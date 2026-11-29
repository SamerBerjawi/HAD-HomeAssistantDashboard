/**
 * A UGreen NAS as the pro System page shows it, read from the UGreen NAS integration's entities
 * (the ids the classic `useUgreenNas` reads) with nothing filled in: a value Home Assistant does
 * not report is '' or null, and a part with no entities (pool, volume, a bay) is left out
 * (owner, 2026-11-28: real data only).
 */
import type { LineDatum } from '../../ui/bklit/LineChart';
import { spanOf } from '../../ui/BandDial';
import { spanIn } from '../historySpan';

type States = Record<string, { state?: string; attributes?: Record<string, unknown> } | undefined>;

/** What the storage section draws: the NAS, each bay's read / write and the volume's history. */
export interface NasStorageView {
  nas: NasModel;
  /** Per bay, `read` and `write` over the window. */
  diskHistory: Record<number, LineDatum[]>;
  /** Volume `read` / `write` and IOPS (`rIops`, `wIops`). */
  volumeHistory: LineDatum[];
  /** The overall rates (`netDown`, `netUp`, `diskRead`, `diskWrite`, `volRead`, `volWrite`). */
  rateHistory: LineDatum[];
  /** Each dial's low–high over the window (`nasGaugeSpans`), in the reading's own unit; none in the studio. */
  spans?: Record<string, [number, number] | null>;
  /** The NAS's controls; the studio leaves them out, so its buttons do nothing. */
  act?: { press: (entityId: string) => void; choose: (entityId: string, option: string) => void };
}

export interface NasSelect {
  entityId: string;
  value: string;
  options: string[];
}
export interface NasDisk {
  bay: number;
  brand: string;
  model: string;
  status: string;
  size: string;
  type: string;
  serial: string;
  sleep: string;
  smart: string;
  smartLast: string;
  smartNext: string;
  hours: string;
  temperature: number | null;
  utilization: number | null;
  read: string;
  write: string;
  usedFor: string;
  slot: string;
  iface: string;
  powerOnCount: string;
  readIops: string;
  writeIops: string;
}
export interface NasModel {
  name: string;
  model: string;
  os: string;
  serial: string;
  owner: string;
  type: string;
  /** Drive bays the model has (DXP4800 → 4), so empty bays can show; null when the model doesn't say. */
  bays: number | null;
  status: string;
  message: string;
  tempMessage: string;
  runtime: string;
  lastBoot: string;
  cpu: number | null;
  temp: number | null;
  ram: number | null;
  cpuModel: string;
  cores: string;
  threads: string;
  speed: string;
  ramTotal: string;
  ramUsed: string;
  ramFree: string;
  ramCache: string;
  ramUsable: string;
  net: { down: string; up: string };
  disk: { read: string; write: string };
  volumeRate: { read: string; write: string };
  fans: { overall: string; cpu: string; device: string };
  fanMode: NasSelect | null;
  powerMode: NasSelect | null;
  pool: { name: string; label: string; available: string; level: string; status: string; disks: string; used: string; free: string; total: string; usedPct: number | null } | null;
  volume: { name: string; label: string; hasCache: string; poolName: string; filesystem: string; health: string; status: string; used: string; available: string; total: string; usedPct: number | null; utilization: number | null; readIops: string; writeIops: string } | null;
  disks: NasDisk[];
  buttons: { reboot?: string; shutdown?: string; wake?: string; adopt?: string };
}

const bad = (v?: string) => v == null || v === '' || v === 'unknown' || v === 'unavailable';
const num = (v: string) => {
  const n = parseFloat(v.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : null;
};

/** History ids for the throughput charts: what the `_raw` sensors report, else the text one. */
export const NAS_RATE_IDS = {
  netDown: ['sensor.ugreen_nas_overall_lan_download_raw', 'sensor.ugreen_nas_overall_lan_download'],
  netUp: ['sensor.ugreen_nas_overall_lan_upload_raw', 'sensor.ugreen_nas_overall_lan_upload'],
  diskRead: ['sensor.ugreen_nas_overall_disk_read_rate_raw', 'sensor.ugreen_nas_overall_disk_read_rate'],
  diskWrite: ['sensor.ugreen_nas_overall_disk_write_rate_raw', 'sensor.ugreen_nas_overall_disk_write_rate'],
  volRead: ['sensor.ugreen_nas_overall_volume_read_rate_raw', 'sensor.ugreen_nas_overall_volume_read_rate'],
  volWrite: ['sensor.ugreen_nas_overall_volume_write_rate_raw', 'sensor.ugreen_nas_overall_volume_write_rate']
} as const;
export type NasRate = keyof typeof NAS_RATE_IDS;

const pct = (used: number | null, free: number | null) => (used != null && free != null && used + free > 0 ? (used / (used + free)) * 100 : null);

/** UGreen names its models by bay count: DXP2800, DXP4800 Plus, DXP6800 Pro, DXP480T (four NVMe). */
export const baysOf = (model: string) => {
  const m = /DXP\s?(\d)/i.exec(model);
  return m ? Number(m[1]) : null;
};

export function readNas(states: States): NasModel | null {
  const ids = Object.keys(states);
  if (!ids.some((k) => k.startsWith('sensor.ugreen_nas_'))) return null;
  const raw = (...cands: string[]) => {
    for (const id of cands) if (!bad(states[id]?.state)) return String(states[id]!.state);
    return '';
  };
  /** The state with its unit, as Home Assistant shows it. */
  const text = (...cands: string[]) => {
    for (const id of cands) {
      const s = states[id];
      if (bad(s?.state)) continue;
      const u = s!.attributes?.unit_of_measurement;
      return typeof u === 'string' && u && !String(s!.state).endsWith(u) ? `${s!.state} ${u}` : String(s!.state);
    }
    return '';
  };
  const n = (...cands: string[]) => {
    const v = raw(...cands);
    return v ? num(v) : null;
  };
  const select = (id: string): NasSelect | null => {
    const s = states[id];
    if (!s || bad(s.state)) return null;
    const options = Array.isArray(s.attributes?.options) ? (s.attributes!.options as unknown[]).map(String) : [];
    return { entityId: id, value: String(s.state), options };
  };
  const button = (word: string) => ids.find((k) => k.startsWith('button.') && (k.includes('ugreen') || k.includes('dxp')) && k.includes(word));

  const pool = 'sensor.ugreen_nas_pool_1';
  const vol = 'sensor.ugreen_nas_pool_1_volume_1';
  const used = n(`${pool}_used_size`);
  const free = n(`${pool}_free_size`);
  const disks: NasDisk[] = [];
  for (let bay = 1; bay <= 8; bay++) {
    // A bay's sensors can be split between the two prefixes (owner's NAS: only utilization under dxp_), so each field reads both.
    const prefixes = [`sensor.dxp_pool_1_disk_${bay}`, `sensor.ugreen_nas_pool_1_disk_${bay}`];
    if (!ids.some((k) => prefixes.some((p) => k.startsWith(`${p}_`)))) continue;
    const f = (k: string) => prefixes.map((p) => `${p}_${k}`);
    disks.push({
      bay,
      brand: raw(...f('brand')),
      model: raw(...f('model')),
      status: raw(...f('status')),
      size: text(...f('size')),
      type: raw(...f('type')),
      serial: raw(...f('serial')),
      sleep: raw(...f('sleep_state')),
      smart: raw(...f('smart_last_result')),
      smartLast: raw(...f('smart_last_date')),
      smartNext: raw(...f('smart_next_date')),
      hours: text(...f('power_on_hours')),
      temperature: n(...f('temperature')),
      utilization: n(...f('utilization')),
      read: text(...f('read_rate')),
      write: text(...f('write_rate')),
      usedFor: raw(...f('used_for')),
      slot: raw(...f('slot')),
      iface: raw(...f('interface_type')),
      powerOnCount: text(...f('power_on_count')).replace(/\s*times$/i, ''),
      readIops: text(...f('read_iops')),
      writeIops: text(...f('write_iops'))
    });
  }

  return {
    name: raw('sensor.ugreen_nas_nas_name'),
    model: raw('sensor.ugreen_nas_nas_model', 'sensor.ugreen_nas_model'),
    os: raw('sensor.ugreen_nas_nas_ugos_version', 'sensor.ugreen_nas_ugos_version'),
    serial: raw('sensor.ugreen_nas_nas_serial'),
    owner: raw('sensor.ugreen_nas_nas_owner'),
    type: raw('sensor.ugreen_nas_nas_type'),
    bays: baysOf(raw('sensor.ugreen_nas_nas_model', 'sensor.ugreen_nas_model')),
    status: raw('sensor.ugreen_nas_server_status', 'sensor.ugreen_nas_system_status_code'),
    message: raw('sensor.ugreen_nas_system_message'),
    tempMessage: raw('sensor.ugreen_nas_temperature_message'),
    runtime: text('sensor.ugreen_nas_total_runtime', 'sensor.ugreen_nas_uptime'),
    lastBoot: raw('sensor.ugreen_nas_last_boot'),
    cpu: n('sensor.ugreen_nas_cpu_usage'),
    temp: n('sensor.ugreen_nas_cpu_temperature'),
    ram: n('sensor.ugreen_nas_ram_usage', 'sensor.ugreen_nas_memory_usage'),
    cpuModel: raw('sensor.ugreen_nas_cpu_model'),
    cores: raw('sensor.ugreen_nas_cpu_cores'),
    threads: raw('sensor.ugreen_nas_cpu_threads'),
    speed: text('sensor.ugreen_nas_cpu_speed'),
    // The state can already carry its unit ("16.0 GB DDR5" + unit GB): drop the repeated one.
    ramTotal: text('sensor.ugreen_nas_ram_total_size', 'sensor.ugreen_nas_memory_total').replace(/(\bGB\b.*)\s+GB$/i, '$1'),
    ramUsed: text('sensor.ugreen_nas_ram_usage_used_gb', 'sensor.ugreen_nas_memory_used'),
    ramFree: text('sensor.ugreen_nas_ram_usage_free_ram'),
    ramCache: text('sensor.ugreen_nas_ram_usage_cache'),
    ramUsable: text('sensor.ugreen_nas_ram_usage_usable_ram'),
    net: { down: text('sensor.ugreen_nas_overall_lan_download'), up: text('sensor.ugreen_nas_overall_lan_upload') },
    disk: { read: text('sensor.ugreen_nas_overall_disk_read_rate'), write: text('sensor.ugreen_nas_overall_disk_write_rate') },
    volumeRate: { read: text('sensor.ugreen_nas_overall_volume_read_rate'), write: text('sensor.ugreen_nas_overall_volume_write_rate') },
    fans: { overall: raw('sensor.ugreen_nas_fan_status_overall', 'sensor.ugreen_nas_fan_speed'), cpu: text('sensor.ugreen_nas_cpu_fan'), device: text('sensor.ugreen_nas_device_fan') },
    fanMode: select('select.dxp_ugreen_nas_fan_mode') ?? select('select.ugreen_nas_fan_mode'),
    powerMode: select('select.dxp_ugreen_nas_power_mode') ?? select('select.ugreen_nas_power_mode'),
    pool: ids.some((k) => k.startsWith(`${pool}_`) && !k.startsWith(`${pool}_disk_`) && !k.startsWith(`${pool}_volume_`))
      ? {
          name: raw(`${pool}_name`, `${pool}_label`),
          label: raw(`${pool}_label`),
          available: text(`${pool}_available_size`).replace(/\s*available$/i, ''),
          level: raw(`${pool}_level`),
          status: raw(`${pool}_status`),
          disks: raw(`${pool}_disk_count`),
          used: text(`${pool}_used_size`),
          free: text(`${pool}_free_size`),
          total: text(`${pool}_total_size`),
          usedPct: pct(used, free)
        }
      : null,
    volume: ids.some((k) => k.startsWith(`${vol}_`))
      ? {
          name: raw(`${vol}_name`, `${vol}_label`),
          label: raw(`${vol}_label`),
          hasCache: raw(`${vol}_has_cache`),
          poolName: raw(`${vol}_pool_name`),
          filesystem: raw(`${vol}_filesystem`),
          health: raw(`${vol}_health`),
          status: raw(`${vol}_status`),
          used: text(`${vol}_used_size`),
          available: text(`${vol}_available_size`).replace(/\s*available$/i, ''),
          total: text(`${vol}_total_size`),
          usedPct: pct(n(`${vol}_used_size`), n(`${vol}_available_size`)),
          utilization: n('sensor.dxp_pool_1_volume_1_utilization'),
          readIops: text('sensor.dxp_pool_1_volume_1_read_iops'),
          writeIops: text('sensor.dxp_pool_1_volume_1_write_iops')
        }
      : null,
    disks,
    buttons: { reboot: button('reboot'), shutdown: button('shutdown'), wake: button('wake'), adopt: button('adopt') }
  };
}

/** Recorder history (`history/history_during_period`, minimal) into evenly spaced points, each
 * series from the first of its ids that has history; the last value carries forward, gaps are null. */
/** Time-weighted mean of a step series over (a, b]; an unavailable state is a gap. */
function meanOver(list: { t: number; v: number | null }[], a: number, b: number): number | null {
  let v: number | null = null;
  let from = a;
  let sum = 0;
  let w = 0;
  for (const e of list) {
    if (e.t <= a) {
      if (e.v != null) v = e.v;
      continue;
    }
    if (e.t > b) break;
    if (v != null) {
      sum += v * (e.t - from);
      w += e.t - from;
    }
    v = e.v;
    from = e.t;
  }
  if (v != null) {
    sum += v * (b - from);
    w += b - from;
  }
  return w ? sum / w : v;
}

/** Each bucket holds the last value at or before its time, or for keys in `mean` the time-weighted
 * mean since the previous bucket (as Home Assistant's own charts average). */
export function bucketHistory<K extends string>(res: Record<string, { s?: string; state?: string; lu?: number; last_updated?: string; last_changed?: string }[]>, idsOf: Record<K, readonly string[]>, start: number, end: number, buckets: number, mean: readonly NoInfer<K>[] = []) {
  const keys = Object.keys(idsOf) as K[];
  const series = Object.fromEntries(
    keys.map((k) => {
      const id = idsOf[k].find((i) => res[i]?.length);
      const list = (id ? res[id] : []).map((e) => ({ t: e.lu != null ? e.lu * 1000 : new Date(e.last_updated ?? e.last_changed ?? 0).getTime(), v: num(String(e.s ?? e.state ?? '')) }));
      return [k, list];
    })
  ) as Record<K, { t: number; v: number | null }[]>;
  if (!keys.some((k) => series[k].length)) return [];
  return Array.from({ length: buckets + 1 }, (_, i) => {
    const t = start + ((end - start) * i) / buckets;
    const values = {} as Record<K, number | null>;
    for (const k of keys) {
      if (i && mean.includes(k)) {
        values[k] = meanOver(series[k], t - (end - start) / buckets, t);
        continue;
      }
      let v: number | null = null;
      for (const e of series[k]) {
        if (e.t > t) break;
        if (e.v != null) v = e.v;
      }
      values[k] = v;
    }
    return { date: new Date(t), values };
  });
}

/** History ids for the storage section: each bay's read / write (`r1`, `w1`…) and the volume's IOPS.
 * shortcut: charted in the sensors' own unit (MB/s on the owner's NAS), as the overall rates are; convert if a NAS reports KB/s. */
export function nasStorageIds(bays: number[]) {
  const ids: Record<string, string[]> = {
    rIops: ['sensor.dxp_pool_1_volume_1_read_iops', 'sensor.ugreen_nas_pool_1_volume_1_read_iops'],
    wIops: ['sensor.dxp_pool_1_volume_1_write_iops', 'sensor.ugreen_nas_pool_1_volume_1_write_iops']
  };
  for (const bay of bays)
    for (const [k, s] of [['r', 'read_rate'], ['w', 'write_rate']])
      ids[`${k}${bay}`] = ['dxp', 'ugreen_nas'].flatMap((p) => [`sensor.${p}_pool_1_disk_${bay}_${s}_raw`, `sensor.${p}_pool_1_disk_${bay}_${s}`]);
  return ids;
}

const DISK = (bay: number, k: string) => [`sensor.dxp_pool_1_disk_${bay}_${k}`, `sensor.ugreen_nas_pool_1_disk_${bay}_${k}`];
/** The sensors behind the NAS dials: processor, memory, each bay's temperature (`t1`…) and how busy it is (`u1`…), the volume's busy share, and the sizes behind the used-space dials. */
export function nasGaugeIds(bays: number[]) {
  const ids: Record<string, string[]> = {
    cpu: ['sensor.ugreen_nas_cpu_usage'],
    temp: ['sensor.ugreen_nas_cpu_temperature'],
    ram: ['sensor.ugreen_nas_ram_usage', 'sensor.ugreen_nas_memory_usage'],
    volBusy: ['sensor.dxp_pool_1_volume_1_utilization'],
    poolUsed: ['sensor.ugreen_nas_pool_1_used_size'],
    poolFree: ['sensor.ugreen_nas_pool_1_free_size'],
    volUsed: ['sensor.ugreen_nas_pool_1_volume_1_used_size'],
    volFree: ['sensor.ugreen_nas_pool_1_volume_1_available_size']
  };
  for (const bay of bays) {
    ids[`t${bay}`] = DISK(bay, 'temperature');
    ids[`u${bay}`] = DISK(bay, 'utilization');
  }
  return ids;
}
/** Each dial's low–high: raw readings for the direct ones, the used share per bucket for pool and volume space. */
export function nasGaugeSpans(res: Parameters<typeof bucketHistory>[0], ids: Record<string, string[]>, start: number, end: number): Record<string, [number, number] | null> {
  const out: Record<string, [number, number] | null> = {};
  for (const k of Object.keys(ids)) if (!/^(pool|vol)(Used|Free)$/.test(k)) out[k] = spanIn(res, ids[k]);
  for (const g of ['pool', 'vol'] as const) {
    const pts = bucketHistory(res, { u: ids[`${g}Used`], f: ids[`${g}Free`] }, start, end, 48);
    out[`${g}Pct`] = spanOf(pts.map((p) => pct(p.values.u, p.values.f)));
  }
  return out;
}

export const nasHistoryPoints = (res: Parameters<typeof bucketHistory>[0], start: number, end: number, buckets: number) => bucketHistory(res, NAS_RATE_IDS, start, end, buckets);
