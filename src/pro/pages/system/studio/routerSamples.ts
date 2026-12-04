/**
 * Samples for batch 4 (TP-Link router): a busy home with a mesh and Access Control, a small flat
 * whose router reports no speeds or blocking, and a bad day (internet down, a blocked and an
 * unknown device). Shaped as `readRouter` returns them, with a day of who came and went.
 */
import type { MeshNode, RouterClient, RouterModel, Span, WifiBand, ClientNet } from '../../../lib/network/router';

export interface RouterActions {
  toggle: (entityId: string, on: boolean) => void;
  press: (entityId: string) => void;
  service: (name: 'block_device' | 'unblock_device' | 'add_reservation' | 'delete_reservation', data: Record<string, unknown>) => void;
  pauseForAdmin: () => void;
}
export interface RouterView {
  r: RouterModel;
  presence: { start: number; end: number; spans: Record<string, Span[]> } | null;
  loading?: boolean;
  act: RouterActions;
}
export const NO_ACTIONS: RouterActions = { toggle: () => undefined, press: () => undefined, service: () => undefined, pauseForAdmin: () => undefined };

const NOW = Date.UTC(2026, 10, 28, 18, 0, 0);
const H = 3600_000;

type Spec = [name: string, net: ClientNet, band: WifiBand | null, signal: number | null, downKBs: number | null, online: boolean, extra?: Partial<RouterClient>];
function clients(list: Spec[], speeds = true): RouterClient[] {
  return list.map(([name, net, band, signal, down, online, extra], i) => ({
    entityId: `device_tracker.${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    name,
    ip: `192.168.0.${20 + i}`,
    mac: `3C-52-A1-00-00-${(16 + i).toString(16).toUpperCase()}`,
    net,
    band,
    signal: online ? signal : null,
    down: speeds && online && down != null ? down * 1000 : null,
    up: speeds && online && down != null ? Math.round(down * 140) : null,
    txRate: online && band ? (band === '2.4 GHz' ? 144 : band === '6 GHz' ? 2882 : 1201) : null,
    rxRate: online && band ? (band === '2.4 GHz' ? 130 : band === '6 GHz' ? 2402 : 960) : null,
    onlineFor: online ? ((i * 7919) % 90000) + 600 : null,
    traffic: speeds ? ((i * 104729) % 9000) * 1e6 : null,
    ap: i % 3 === 1 ? 'Upstairs' : 'Living Room',
    online,
    since: new Date(NOW - ((i * 37) % 300) * 60_000).toISOString(),
    firstSeen: NOW - (30 + i) * 24 * H,
    blocked: false,
    reservedIp: '',
    isHost: false,
    ...extra
  }));
}

function radios(groups: ('Main' | 'Guest' | 'IoT' | 'MLO')[], off: string[] = []): RouterModel['radios'] {
  const pre = { Main: 'wifi', Guest: 'guest_wifi', IoT: 'iot_wifi', MLO: 'wifi_mlo' } as const;
  return groups.flatMap((group) =>
    (['2.4 GHz', '5 GHz', '6 GHz'] as const).map((band) => {
      const key = `${pre[group]}_${band === '2.4 GHz' ? '2_4g' : band === '5 GHz' ? '5g' : '6g'}`;
      return { key, label: `${group} ${band}`, entityId: `switch.router_${key}`, on: !off.includes(key), group, band };
    })
  );
}

/** Deterministic day of comings and goings: phones leave in the day, laptops sleep at night. */
function presenceFor(list: RouterClient[]): RouterView['presence'] {
  const start = NOW - 24 * H;
  const spans: Record<string, Span[]> = {};
  list.forEach((c, i) => {
    const cuts = [start, start + ((i * 5) % 9 + 7) * H, start + ((i * 3) % 6 + 13) * H, start + ((i * 7) % 4 + 19) * H, NOW];
    const first = i % 4 !== 0;
    const s: Span[] = [];
    for (let k = 0; k < cuts.length - 1; k++) s.push({ from: cuts[k], to: cuts[k + 1], on: k % 2 === 0 ? first : !first });
    // End in the client's current state.
    const last = s[s.length - 1];
    if (last.on !== c.online) {
      last.to = NOW - 40 * 60_000;
      s.push({ from: last.to, to: NOW, on: c.online });
    }
    spans[c.entityId] = s;
  });
  return { start, end: NOW, spans };
}

const base = (over: Partial<RouterModel>): RouterModel => ({
  name: 'Living Room',
  model: 'Archer BE550',
  firmware: '1.1.2 Build 20250612',
  adminUrl: 'http://192.168.0.1',
  deviceId: 'router',
  internet: 'connected',
  wanIp: '100.71.12.40',
  wanIpv6: '',
  lanIp: '192.168.0.1',
  publicIp: '',
  connectionType: 'dhcp',
  wanUptime: 5 * 86400 + 3 * 3600,
  cpu: 14,
  memory: 52,
  counts: { total: null, wifi: null, wired: null, iot: null, guest: null },
  radios: [],
  dataFetching: { key: 'fetching', label: 'Router data fetching', entityId: 'switch.router_router_data_fetching', on: true },
  access: null,
  reservations: null,
  reboot: 'button.router_reboot',
  clients: [],
  mesh: [],
  traffic: null,
  ...over
});
const withCounts = (r: RouterModel): RouterModel => {
  const on = r.clients.filter((c) => c.online);
  const k = (n: ClientNet) => on.filter((c) => c.net === n).length;
  const sp = on.filter((c) => c.down != null);
  return { ...r, counts: { total: on.length, wifi: k('main'), wired: k('wired'), iot: k('iot'), guest: k('guest') }, traffic: sp.length ? { down: sp.reduce((t, c) => t + (c.down ?? 0), 0), up: sp.reduce((t, c) => t + (c.up ?? 0), 0) } : null };
};
const node = (name: string, main: boolean, over: Partial<MeshNode> = {}): MeshNode => ({ entityId: `device_tracker.router_${name.toLowerCase()}`, name, model: main ? 'Archer BE550' : 'Deco BE25', mac: '', ip: '', main, role: main ? 'master' : 'slave', connected: true, parentMac: '', clients: null, bars: main ? null : 3, connection: main ? '' : 'wireless', ...over });

export function routerSamples(): { id: string; label: string; r: RouterView }[] {
  const busyClients = clients([
    ['iPhone', 'main', '6 GHz', -48, 3400, true, { reservedIp: '192.168.0.20' }],
    ['MacBook Pro', 'main', 'MLO', -52, 18200, true],
    ['Living Room TV', 'wired', null, null, 6100, true],
    ['Home Assistant', 'wired', null, null, 120, true, { isHost: true, reservedIp: '192.168.0.23' }],
    ['UGreen NAS', 'wired', null, null, 2400, true, { reservedIp: '192.168.0.24' }],
    ['Kitchen speaker', 'iot', '2.4 GHz', -71, 40, true],
    ['Thermostat', 'iot', '2.4 GHz', -78, 2, true],
    ['Robot vacuum', 'iot', '2.4 GHz', -66, 8, true],
    ['iPad', 'main', '5 GHz', -74, 260, true],
    ['Guest phone', 'guest', '5 GHz', -60, 900, true],
    ['Kindle', 'main', '2.4 GHz', -55, 0, false],
    ['Work laptop', 'main', '5 GHz', -58, null, false]
  ]);
  const busy = withCounts(
    base({
      radios: radios(['Main', 'Guest', 'IoT', 'MLO'], ['guest_wifi_6g', 'iot_wifi_5g', 'iot_wifi_6g', 'wifi_mlo_5g', 'wifi_mlo_6g']),
      access: { key: 'access_control', label: 'Access Control', entityId: 'switch.router_access_control', on: true, mode: 'blacklist', blockedList: [] },
      reservations: busyClients.filter((c) => c.reservedIp).map((c) => ({ mac: c.mac, ip: c.reservedIp, name: c.name, enabled: true })),
      clients: busyClients,
      mesh: [node('Living Room', true, { clients: 7 }), node('Upstairs', false, { clients: 4, bars: 3 }), node('Garden', false, { clients: 1, bars: 1, connection: 'wireless' })]
    })
  );

  const smallClients = clients(
    [
      ['Phone', 'main', '5 GHz', -50, null, true],
      ['Laptop', 'main', '5 GHz', -61, null, true],
      ['Printer', 'main', '2.4 GHz', -69, null, true],
      ['Tablet', 'main', '2.4 GHz', null, null, false]
    ],
    false
  );
  const small = withCounts(base({ model: 'Archer C6', firmware: '', wanUptime: null, cpu: null, memory: null, radios: radios(['Main', 'Guest']).filter((x) => x.band !== '6 GHz'), clients: smallClients, mesh: [node('Archer C6', true, { model: 'Archer C6' })] }));

  const badClients = clients([
    ['iPhone', 'main', '5 GHz', -57, 0, true],
    ['Living Room TV', 'wired', null, null, 0, true, { blocked: true }],
    ['Home Assistant', 'wired', null, null, 0, true, { isHost: true }],
    ['ESP_3A91F2', 'iot', '2.4 GHz', -83, 1, true, { firstSeen: NOW - 50 * 60_000 }],
    ['MacBook Pro', 'main', '5 GHz', -64, null, false]
  ]);
  const trouble = withCounts(
    base({
      internet: 'disconnected',
      wanIp: '',
      wanUptime: null,
      cpu: 91,
      memory: 88,
      radios: radios(['Main', 'IoT']),
      access: { key: 'access_control', label: 'Access Control', entityId: 'switch.router_access_control', on: false, mode: 'whitelist', blockedList: [{ name: 'Living Room TV', mac: badClients[1].mac }] },
      clients: badClients,
      mesh: [node('Living Room', true, { clients: 4 }), node('Upstairs', false, { connected: false, clients: 0, bars: null })]
    })
  );
  const view = (r: RouterModel): RouterView => ({ r, presence: presenceFor(r.clients), act: NO_ACTIONS });
  return [
    { id: 'busy', label: 'Busy home', r: view(busy) },
    { id: 'small', label: 'Small flat', r: view(small) },
    { id: 'bad', label: 'Bad day', r: view(trouble) }
  ];
}
