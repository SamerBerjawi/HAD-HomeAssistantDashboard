/**
 * A UGreen NAS as the pro System page shows it, read from the UGreen NAS integration's entities
 * (the ids the classic `useUgreenNas` reads) with nothing filled in: a value Home Assistant does
 * not report is '' or null, and a part with no entities (pool, volume, a bay) is left out
 * (owner, 2026-11-28: real data only).
 */
type States = Record<string, { state?: string; attributes?: Record<string, unknown> } | undefined>;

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
}
export interface NasModel {
  name: string;
  model: string;
  os: string;
  serial: string;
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
  net: { down: string; up: string };
  disk: { read: string; write: string };
  volumeRate: { read: string; write: string };
  fans: { overall: string; cpu: string; device: string };
  fanMode: NasSelect | null;
  powerMode: NasSelect | null;
  pool: { name: string; level: string; status: string; disks: string; used: string; free: string; total: string; usedPct: number | null } | null;
  volume: { name: string; filesystem: string; health: string; status: string; used: string; available: string; total: string; usedPct: number | null; utilization: number | null; readIops: string; writeIops: string } | null;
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
    const p = ids.some((k) => k.startsWith(`sensor.dxp_pool_1_disk_${bay}_`)) ? `sensor.dxp_pool_1_disk_${bay}` : `sensor.ugreen_nas_pool_1_disk_${bay}`;
    if (!ids.some((k) => k.startsWith(`${p}_`))) continue;
    disks.push({
      bay,
      brand: raw(`${p}_brand`),
      model: raw(`${p}_model`),
      status: raw(`${p}_status`),
      size: text(`${p}_size`),
      type: raw(`${p}_type`),
      serial: raw(`${p}_serial`),
      sleep: raw(`${p}_sleep_state`),
      smart: raw(`${p}_smart_last_result`),
      smartLast: raw(`${p}_smart_last_date`),
      smartNext: raw(`${p}_smart_next_date`),
      hours: text(`${p}_power_on_hours`),
      temperature: n(`${p}_temperature`),
      utilization: n(`${p}_utilization`),
      read: text(`${p}_read_rate`),
      write: text(`${p}_write_rate`),
      usedFor: raw(`${p}_used_for`)
    });
  }

  return {
    name: raw('sensor.ugreen_nas_nas_name'),
    model: raw('sensor.ugreen_nas_nas_model', 'sensor.ugreen_nas_model'),
    os: raw('sensor.ugreen_nas_nas_ugos_version', 'sensor.ugreen_nas_ugos_version'),
    serial: raw('sensor.ugreen_nas_nas_serial'),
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
    ramTotal: text('sensor.ugreen_nas_ram_total_size', 'sensor.ugreen_nas_memory_total'),
    ramUsed: text('sensor.ugreen_nas_ram_usage_used_gb', 'sensor.ugreen_nas_memory_used'),
    ramFree: text('sensor.ugreen_nas_ram_usage_free_ram'),
    ramCache: text('sensor.ugreen_nas_ram_usage_cache'),
    net: { down: text('sensor.ugreen_nas_overall_lan_download'), up: text('sensor.ugreen_nas_overall_lan_upload') },
    disk: { read: text('sensor.ugreen_nas_overall_disk_read_rate'), write: text('sensor.ugreen_nas_overall_disk_write_rate') },
    volumeRate: { read: text('sensor.ugreen_nas_overall_volume_read_rate'), write: text('sensor.ugreen_nas_overall_volume_write_rate') },
    fans: { overall: raw('sensor.ugreen_nas_fan_status_overall', 'sensor.ugreen_nas_fan_speed'), cpu: text('sensor.ugreen_nas_cpu_fan'), device: text('sensor.ugreen_nas_device_fan') },
    fanMode: select('select.dxp_ugreen_nas_fan_mode') ?? select('select.ugreen_nas_fan_mode'),
    powerMode: select('select.dxp_ugreen_nas_power_mode') ?? select('select.ugreen_nas_power_mode'),
    pool: ids.some((k) => k.startsWith(`${pool}_`) && !k.startsWith(`${pool}_disk_`) && !k.startsWith(`${pool}_volume_`))
      ? {
          name: raw(`${pool}_name`, `${pool}_label`),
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
          filesystem: raw(`${vol}_filesystem`),
          health: raw(`${vol}_health`),
          status: raw(`${vol}_status`),
          used: text(`${vol}_used_size`),
          available: text(`${vol}_available_size`),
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

/** Recorder history (`history/history_during_period`, minimal) into evenly spaced points. */
export function nasHistoryPoints(res: Record<string, { s?: string; state?: string; lu?: number; last_updated?: string; last_changed?: string }[]>, start: number, end: number, buckets: number) {
  const series = Object.fromEntries(
    (Object.keys(NAS_RATE_IDS) as NasRate[]).map((k) => {
      const id = NAS_RATE_IDS[k].find((i) => res[i]?.length);
      const list = (id ? res[id] : []).map((e) => ({ t: e.lu != null ? e.lu * 1000 : new Date(e.last_updated ?? e.last_changed ?? 0).getTime(), v: num(String(e.s ?? e.state ?? '')) }));
      return [k, list];
    })
  ) as Record<NasRate, { t: number; v: number | null }[]>;
  if (!Object.values(series).some((l) => l.length)) return [];
  return Array.from({ length: buckets + 1 }, (_, i) => {
    const t = start + ((end - start) * i) / buckets;
    const values = {} as Record<NasRate, number | null>;
    for (const k of Object.keys(series) as NasRate[]) {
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
