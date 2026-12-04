import { describe, expect, it } from 'vitest';
import { readRouter, routerEvents, routerPresence } from '@/pro/lib/network/router';

const st = (state: string, attributes: Record<string, unknown> = {}) => ({ state, attributes });
const P = 'living_room_tp_link_router';

const states = {
  [`sensor.${P}_cpu_used`]: st('9'),
  [`sensor.${P}_lan_ipv4_address`]: st('192.168.0.1'),
  [`switch.${P}_wifi_2_4g`]: st('on'),
  [`switch.${P}_guest_wifi_5g`]: st('off'),
  [`switch.${P}_wifi_mlo_2_4g`]: st('on'),
  [`switch.${P}_access_control`]: st('on', { mode: 'blacklist', blocked_devices: [{ name: 'tv', mac: 'AA-BB-CC-00-00-02' }] }),
  [`sensor.${P}_dhcp_reservations`]: st('1', { reservations: [{ mac: 'AA-BB-CC-00-00-01', ip: '192.168.0.10', hostname: 'phone', enabled: true }] }),
  'sensor.system_monitor_ipv4_address_end0': st('192.168.0.5'),
  'device_tracker.phone': st('home', { source_type: 'router', ip: '192.168.0.10', mac: 'AA-BB-CC-00-00-01', connection: 'guest', band: '5G', signal: -72, down_speed: 1000, up_speed: 200 }),
  'device_tracker.tv': st('not_home', { source_type: 'router', mac: 'AA-BB-CC-00-00-02', connection: 'wired' }),
  'device_tracker.homeassistant': st('home', { source_type: 'router', ip: '192.168.0.5', connection: 'wired', down_speed: 50, up_speed: 10 }),
  [`device_tracker.${P}_living_room`]: st('home', { source_type: 'router', is_main_router: true, device_model: 'BE550', client_num: 3 }),
  'device_tracker.gps_phone': st('home', { source_type: 'gps', connection: 'host' })
};

describe('readRouter', () => {
  const r = readRouter(states)!;

  it('reads guest / IoT / wired, band and dBm from the integration’s own attributes', () => {
    const phone = r.clients.find((c) => c.entityId === 'device_tracker.phone')!;
    expect([phone.net, phone.band, phone.signal]).toEqual(['guest', '5 GHz', -72]);
    expect(r.clients.find((c) => c.entityId === 'device_tracker.tv')!.net).toBe('wired');
    const lower = readRouter({ ...states, 'device_tracker.phone': st('home', { source_type: 'router', connection: 'host', band: '2.4ghz' }) })!;
    expect(lower.clients.find((c) => c.entityId === 'device_tracker.phone')!.band).toBe('2.4 GHz');
  });

  it('keeps mesh nodes and other integrations’ trackers out of the client list', () => {
    expect(r.clients.map((c) => c.entityId).sort()).toEqual(['device_tracker.homeassistant', 'device_tracker.phone', 'device_tracker.tv']);
    expect(r.mesh).toMatchObject([{ main: true, model: 'BE550', clients: 3 }]);
  });

  it('adds the MLO switches to the Wi-Fi grid', () => {
    expect(r.radios.map((x) => `${x.group} ${x.band}`)).toEqual(['Main 2.4 GHz', 'Guest 5 GHz', 'MLO 2.4 GHz']);
  });

  it('marks blocked, reserved and the Home Assistant host, matching MACs in either form', () => {
    const by = (id: string) => r.clients.find((c) => c.entityId === id)!;
    expect(by('device_tracker.tv').blocked).toBe(true);
    expect(by('device_tracker.phone').reservedIp).toBe('192.168.0.10');
    expect(by('device_tracker.homeassistant').isHost).toBe(true);
    expect(r.access?.mode).toBe('blacklist');
  });

  it('sums live traffic over online clients and falls back to the LAN address for the admin page', () => {
    expect(r.traffic).toEqual({ down: 1050, up: 210 });
    expect(r.adminUrl).toBe('http://192.168.0.1');
  });

  it('uses the registry for model, firmware, admin page and first seen', () => {
    const x = readRouter(
      states,
      [
        { entity_id: `sensor.${P}_cpu_used`, device_id: 'dev1', platform: 'tplink_router' },
        { entity_id: 'device_tracker.phone', platform: 'tplink_router', created_at: 1_800_000_000 }
      ],
      [{ id: 'dev1', name: 'Router', model: 'Archer BE550', sw_version: '1.2', configuration_url: 'javascript:alert(1)' }]
    )!;
    expect([x.model, x.firmware, x.deviceId]).toEqual(['Archer BE550', '1.2', 'dev1']);
    expect(x.adminUrl).toBe('http://192.168.0.1');
    // With the registry loaded only its own platform counts.
    expect(x.clients.map((c) => c.entityId)).toEqual(['device_tracker.phone']);
    expect(x.clients[0].firstSeen).toBe(1_800_000_000_000);
  });
});

describe('who came and went', () => {
  const t0 = Date.UTC(2026, 10, 28, 0, 0, 0);
  const s = (min: number) => (t0 + min * 60_000) / 1000;
  const presence = routerPresence({ 'device_tracker.phone': [{ s: 'home', lu: s(0) }, { s: 'home', lu: s(5) }, { s: 'not_home', lu: s(30) }, { s: 'unavailable', lu: s(40) }, { s: 'home', lu: s(50) }] }, t0, t0 + 3600_000);

  it('turns states into spans, merging repeats and skipping unavailable', () => {
    expect(presence['device_tracker.phone'].map((x) => [x.on, (x.from - t0) / 60_000, (x.to - t0) / 60_000])).toEqual([
      [true, 0, 30],
      [false, 30, 50],
      [true, 50, 60]
    ]);
  });

  it('lists changes newest first, not the window’s opening state', () => {
    const ev = routerEvents(presence, [{ entityId: 'device_tracker.phone', name: 'Phone', firstSeen: t0 + 10 * 60_000 } as never], t0);
    expect(ev.map((e) => e.kind)).toEqual(['online', 'offline', 'joined']);
  });
});
