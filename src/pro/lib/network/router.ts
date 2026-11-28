/**
 * The TP-Link router as the pro Network page reads it, from the `tplink_router` integration
 * (AlexandrErohin/home-assistant-tplink-router): its sensors and switches, found by their suffixes
 * after the router's prefix; each client's tracker attributes (`connection` host / guest / IoT /
 * wired, `band` 2G / 5G / 6G / MLO, `signal` in dBm, speeds, rates, time online, usage); the mesh
 * node trackers; Access Control and DHCP reservations when the router has them. The device
 * registry adds model, firmware and the admin page. Nothing is invented: a value the integration
 * does not report is '' or null.
 */
import type { HADevice, HAEntityRegistryEntry } from '@/types';

type Entity = { entity_id?: string; state?: string; last_changed?: string; attributes?: Record<string, unknown> };
type States = Record<string, Entity | undefined>;
/** Home Assistant's registry list also sends `created_at` (seconds), which the shared type leaves out. */
type RegEntry = HAEntityRegistryEntry & { created_at?: number };

const bad = (v?: string) => v == null || v === '' || v === 'unknown' || v === 'unavailable';
const num = (v: unknown) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown) => (v == null ? '' : String(v));
/** MACs come as `AA-BB-…` from the router and `aa:bb:…` from Home Assistant; compare bare hex. */
export const macKey = (m: string) => m.toLowerCase().replace(/[^0-9a-f]/g, '');

export interface Toggle {
  key: string;
  label: string;
  entityId: string;
  on: boolean;
}

export type ClientNet = 'main' | 'guest' | 'iot' | 'wired' | 'unknown';
export type WifiBand = '2.4 GHz' | '5 GHz' | '6 GHz' | 'MLO';
export interface RouterClient {
  entityId: string;
  name: string;
  ip: string;
  mac: string;
  net: ClientNet;
  band: WifiBand | null;
  /** dBm. */
  signal: number | null;
  /** Bytes per second, as the router reports them. */
  down: number | null;
  up: number | null;
  /** Link rates, Mbit/s. */
  txRate: number | null;
  rxRate: number | null;
  /** Seconds connected, bytes used. */
  onlineFor: number | null;
  traffic: number | null;
  /** The mesh node it connects through. */
  ap: string;
  online: boolean;
  since: string;
  /** When Home Assistant first saw it (ms), from the entity registry. */
  firstSeen: number | null;
  blocked: boolean;
  reservedIp: string;
  /** This is the machine Home Assistant runs on: never block it. */
  isHost: boolean;
}
export interface MeshNode {
  entityId: string;
  name: string;
  model: string;
  mac: string;
  ip: string;
  main: boolean;
  role: string;
  connected: boolean;
  parentMac: string;
  clients: number | null;
  /** 1 to 3 bars for a satellite's uplink. */
  bars: number | null;
  connection: string;
}
export type WifiGroup = 'Main' | 'Guest' | 'IoT' | 'MLO';
export interface RouterModel {
  name: string;
  model: string;
  firmware: string;
  /** The router's own admin page (http/https only). */
  adminUrl: string;
  /** For the integration's services (`block_device`, `add_reservation`…). */
  deviceId: string;
  internet: string;
  wanIp: string;
  wanIpv6: string;
  lanIp: string;
  publicIp: string;
  connectionType: string;
  /** Seconds since the WAN came up. */
  wanUptime: number | null;
  cpu: number | null;
  memory: number | null;
  counts: { total: number | null; wifi: number | null; wired: number | null; iot: number | null; guest: number | null };
  radios: (Toggle & { group: WifiGroup; band: Exclude<WifiBand, 'MLO'> })[];
  dataFetching: Toggle | null;
  /** Null when the router has no Access Control (then nothing can be blocked). */
  access: (Toggle & { mode: string; blockedList: { name: string; mac: string }[] }) | null;
  /** Null when the integration doesn't read reservations. */
  reservations: { mac: string; ip: string; name: string; enabled: boolean }[] | null;
  reboot?: string;
  clients: RouterClient[];
  mesh: MeshNode[];
  /** Live totals over the clients that report speeds (bytes/s); null when none do. */
  traffic: { down: number; up: number } | null;
}

const ROUTER_HINT = /(tp_?link|archer|deco)/;

function netOf(a: Record<string, unknown>): ClientNet {
  const c = str(a.connection).toLowerCase();
  if (c === 'host') return 'main';
  if (c === 'guest' || c === 'iot' || c === 'wired') return c;
  return 'unknown';
}
function bandOf(a: Record<string, unknown>): WifiBand | null {
  // The integration sends '2G' / '5G' / '6G' / 'MLO'; '2.4ghz'-style values (older builds, the demo) also map.
  const b = str(a.band).toUpperCase().replace(/HZ$/, '').replace('2.4G', '2G');
  return ({ '2G': '2.4 GHz', '5G': '5 GHz', '6G': '6 GHz', MLO: 'MLO' } as const)[b as '2G'] ?? null;
}

export function readRouter(states: States, registry: readonly RegEntry[] = [], devices: readonly HADevice[] = []): RouterModel | null {
  const ids = Object.keys(states);
  const anchor = ids.find((id) => /^sensor\..+_(cpu_used|total_clients)$/.test(id) && ROUTER_HINT.test(id));
  if (!anchor) return null;
  const p = anchor.replace(/^sensor\./, '').replace(/_(cpu_used|total_clients)$/, '');
  const raw = (id: string) => (bad(states[id]?.state) ? '' : String(states[id]!.state));
  const s = (k: string) => raw(`sensor.${p}_${k}`);
  const n = (k: string) => num(s(k));
  const sw = (k: string) => `switch.${p}_${k}`;
  const toggle = (key: string, label: string, id: string): Toggle | null => (states[id] ? { key, label, entityId: id, on: states[id]!.state === 'on' } : null);
  const reg = new Map(registry.map((e) => [e.entity_id, e]));

  const deviceId = reg.get(anchor)?.device_id ?? '';
  const device = devices.find((d) => d.id === deviceId);
  const lanIp = s('lan_ipv4_address');
  const conf = str(device?.configuration_url);
  const adminUrl = /^https?:\/\//.test(conf) ? conf : lanIp ? `http://${lanIp}` : '';

  const radios: RouterModel['radios'] = [];
  for (const [group, pre] of [['Main', 'wifi'], ['Guest', 'guest_wifi'], ['IoT', 'iot_wifi'], ['MLO', 'wifi_mlo']] as const)
    for (const [band, suf] of [['2.4 GHz', '2_4g'], ['5 GHz', '5g'], ['6 GHz', '6g']] as const) {
      const t = toggle(`${pre}_${suf}`, `${group} ${band}`, sw(`${pre}_${suf}`));
      if (t) radios.push({ ...t, group, band });
    }

  const ac = states[sw('access_control')];
  const access: RouterModel['access'] = ac
    ? {
        key: 'access_control',
        label: 'Access Control',
        entityId: sw('access_control'),
        on: ac.state === 'on',
        mode: str(ac.attributes?.mode),
        blockedList: (Array.isArray(ac.attributes?.blocked_devices) ? (ac.attributes!.blocked_devices as Record<string, unknown>[]) : []).map((b) => ({ name: str(b.name), mac: str(b.mac) }))
      }
    : null;
  const blockedMacs = new Set(access?.blockedList.map((b) => macKey(b.mac)));
  const resEntity = states[`sensor.${p}_dhcp_reservations`];
  const reservations = resEntity
    ? (Array.isArray(resEntity.attributes?.reservations) ? (resEntity.attributes!.reservations as Record<string, unknown>[]) : []).map((r) => ({ mac: str(r.mac), ip: str(r.ip), name: str(r.hostname), enabled: r.enabled !== false }))
    : null;
  const reservedIp = new Map(reservations?.map((r) => [macKey(r.mac), r.ip]));
  const hostIps = new Set(ids.filter((id) => /^sensor\.(system_monitor_)?ipv4_address_/.test(id)).map(raw).filter(Boolean));

  // This integration's trackers: by platform when the registry is loaded, else by the attributes only it sets.
  const fromRegistry = registry.some((e) => e.platform === 'tplink_router');
  const ours = (id: string) => {
    const a = states[id]?.attributes ?? {};
    if (!id.startsWith('device_tracker.') || a.source_type !== 'router') return false;
    return fromRegistry ? reg.get(id)?.platform === 'tplink_router' : 'connection' in a || 'packets_sent' in a || 'is_main_router' in a;
  };
  const trackers = ids.filter(ours);

  const mesh: MeshNode[] = trackers
    .filter((id) => 'is_main_router' in (states[id]?.attributes ?? {}))
    .map((id) => {
      const a = states[id]!.attributes ?? {};
      return {
        entityId: id,
        name: str(a.friendly_name) || id.slice('device_tracker.'.length),
        model: str(a.device_model),
        mac: str(a.mac),
        ip: str(a.ip),
        main: a.is_main_router === true,
        role: str(a.role),
        connected: states[id]!.state === 'home',
        parentMac: str(a.parent_mac),
        clients: num(a.client_num),
        bars: num(a.signal_level),
        connection: str(a.connection_type)
      };
    })
    .sort((a, b) => Number(b.main) - Number(a.main) || a.name.localeCompare(b.name));
  const meshIds = new Set(mesh.map((m) => m.entityId));

  const clients: RouterClient[] = trackers
    .filter((id) => !meshIds.has(id))
    .map((id) => {
      const e = states[id]!;
      const a = e.attributes ?? {};
      const mac = str(a.mac);
      const ip = str(a.ip);
      const created = reg.get(id)?.created_at;
      return {
        entityId: id,
        name: str(a.friendly_name) || str(a.host_name) || id.slice('device_tracker.'.length).replace(/_/g, ' '),
        ip,
        mac,
        net: netOf(a),
        band: bandOf(a),
        signal: num(a.signal),
        down: num(a.down_speed),
        up: num(a.up_speed),
        txRate: num(a.tx_rate),
        rxRate: num(a.rx_rate),
        onlineFor: num(a.online_time),
        traffic: num(a.traffic_usage),
        ap: str(a.ap_name),
        online: e.state === 'home',
        since: e.last_changed ?? '',
        firstSeen: typeof created === 'number' ? created * 1000 : null,
        blocked: !!mac && blockedMacs.has(macKey(mac)),
        reservedIp: reservedIp.get(macKey(mac)) ?? '',
        isHost: !!ip && hostIps.has(ip)
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const speeding = clients.filter((c) => c.online && (c.down != null || c.up != null));

  const name = states[anchor]?.attributes?.friendly_name;
  return {
    name: device?.name_by_user || device?.name || (typeof name === 'string' ? name.replace(/\s*(CPU used|Total clients)$/i, '') : p.replace(/_/g, ' ')),
    model: str(device?.model),
    firmware: str(device?.sw_version),
    adminUrl,
    deviceId,
    internet: s('internet_status'),
    wanIp: s('wan_ipv4_address'),
    wanIpv6: s('wan_ipv6_address'),
    lanIp,
    publicIp: raw('sensor.public_ip') || raw('sensor.external_ip') || raw('sensor.myip') || raw('sensor.my_ip') || raw('sensor.current_public_ip'),
    connectionType: s('connection_type'),
    wanUptime: n('wan_uptime'),
    cpu: n('cpu_used'),
    memory: n('memory_used'),
    counts: { total: n('total_clients'), wifi: n('total_main_wifi_clients'), wired: n('total_wired_clients'), iot: n('total_iot_clients'), guest: n('total_guest_wifi_clients') },
    radios,
    dataFetching: toggle('fetching', 'Router data fetching', sw('router_data_fetching')),
    access,
    reservations,
    reboot: ids.find((id) => id === `button.${p}_reboot`),
    clients,
    mesh,
    traffic: speeding.length ? { down: speeding.reduce((t, c) => t + (c.down ?? 0), 0), up: speeding.reduce((t, c) => t + (c.up ?? 0), 0) } : null
  };
}

// ── Who came and went (tier 3), from the trackers' recorder history ─────────────

export type Span = { from: number; to: number; on: boolean };
export interface RouterEvent {
  t: number;
  kind: 'joined' | 'online' | 'offline';
  entityId: string;
  name: string;
}

/** Each tracker's online / offline spans over the window, from compact history (`s`, `lu`). */
export function routerPresence(res: Record<string, { s?: string; lu?: number }[]>, start: number, end: number): Record<string, Span[]> {
  const out: Record<string, Span[]> = {};
  for (const [id, list] of Object.entries(res)) {
    const spans: Span[] = [];
    for (const e of list) {
      if (bad(e.s)) continue;
      const t = Math.max(start, (e.lu ?? start / 1000) * 1000);
      const on = e.s === 'home';
      const last = spans[spans.length - 1];
      if (last && last.on === on) continue;
      if (last) last.to = t;
      spans.push({ from: t, to: end, on });
    }
    out[id] = spans;
  }
  return out;
}

/** Newest first: every change after the window's first state, and devices first seen in the window. */
export function routerEvents(presence: Record<string, Span[]>, clients: RouterClient[], start: number): RouterEvent[] {
  const byId = new Map(clients.map((c) => [c.entityId, c]));
  const events: RouterEvent[] = [];
  for (const [id, spans] of Object.entries(presence)) {
    const c = byId.get(id);
    if (!c) continue;
    spans.forEach((sp, i) => {
      if (i || sp.from > start) events.push({ t: sp.from, kind: sp.on ? 'online' : 'offline', entityId: id, name: c.name });
    });
  }
  for (const c of clients) if (c.firstSeen != null && c.firstSeen >= start) events.push({ t: c.firstSeen, kind: 'joined', entityId: c.entityId, name: c.name });
  return events.sort((a, b) => b.t - a.t);
}
