import { describe, expect, it } from 'vitest';
import { readAdGuard, readRouter, readSpeedTest } from '@/pro/lib/network/network';
import { bucketHistory } from '@/pro/lib/system/nas';

const st = (state: string, attributes: Record<string, unknown> = {}) => ({ state, attributes });

describe('pro network readers', () => {
  it('returns null for every source when HA has none', () => {
    const states = { 'sensor.kitchen_temperature': st('21'), 'device_tracker.phone': st('home', { source_type: 'gps' }) };
    expect(readRouter(states)).toBeNull();
    expect(readAdGuard(states)).toBeNull();
    expect(readSpeedTest(states)).toBeNull();
  });

  it('reads the router by its suffixes and lists only router-tracked clients', () => {
    const r = readRouter({
      'sensor.office_tp_link_cpu_used': st('12', { friendly_name: 'Office TP-Link CPU used' }),
      'sensor.office_tp_link_internet_status': st('Connected'),
      'sensor.office_tp_link_memory_used': st('unavailable'),
      'switch.office_tp_link_wifi_5g': st('on'),
      'button.office_tp_link_reboot': st('unknown'),
      'device_tracker.laptop': st('home', { source_type: 'router', ip: '10.0.0.5', connection: 'host', band: '5G' }),
      'device_tracker.other_router_thing': st('home', { source_type: 'router', ip: '10.0.0.9' }),
      'device_tracker.phone_gps': st('home', { source_type: 'gps' })
    })!;
    expect(r.name).toBe('Office TP-Link');
    expect(r.cpu).toBe(12);
    expect(r.memory).toBeNull();
    expect(r.publicIp).toBe('');
    expect(r.radios.map((x) => [x.group, x.band, x.on])).toEqual([['Main', '5 GHz', true]]);
    expect(r.internet).toBe('Connected');
    expect(r.reboot).toBe('button.office_tp_link_reboot');
    expect(r.clients.map((c) => c.entityId)).toEqual(['device_tracker.laptop']);
  });

  it('computes the AdGuard block ratio when the sensor is missing', () => {
    const a = readAdGuard({ 'sensor.adguard_home_dns_queries': st('200'), 'sensor.adguard_home_dns_queries_blocked': st('50'), 'switch.adguard_home_protection': st('off') })!;
    expect(a.total).toBe(200);
    expect(a.ratio).toBeCloseTo(25);
    expect(a.protection?.on).toBe(false);
  });

  it('keeps only https speed test result links', () => {
    const s = readSpeedTest({ 'sensor.ookla_speedtest_download': st('300', { unit_of_measurement: 'Mbit/s' }), 'sensor.ookla_speedtest_result_url': st('javascript:alert(1)') })!;
    expect(s.download).toBe(300);
    expect(s.unit).toBe('Mbit/s');
    expect(s.resultUrl).toBe('');
  });
});

describe('speed test reader', () => {
  it('reads both Ookla name schemes, the rise under load and how to run a test', () => {
    const named = readSpeedTest({ 'sensor.ookla_speedtest_ping': st('10'), 'sensor.ookla_speedtest_download_ping': st('40'), 'sensor.ookla_speedtest_upload_ping': st('70'), 'sensor.ookla_speedtest_ping_min': st('8'), 'sensor.ookla_speedtest_last_test': st('2026-11-28T10:00:00+00:00') })!;
    expect([named.pingDown, named.pingUp, named.bloat, named.pingMin]).toEqual([40, 70, 60, 8]);
    expect(named.lastTest).toBe(Date.UTC(2026, 10, 28, 10));
    expect(named.run).toEqual({ kind: 'ookla' });
    const readme = readSpeedTest({ 'sensor.ookla_speedtest_ping': st('10'), 'sensor.ookla_speedtest_ping_during_download': st('25'), 'sensor.ookla_speedtest_ping_low': st('9'), 'sensor.ookla_speedtest_download_percent': st('80') })!;
    expect([readme.pingDown, readme.bloat, readme.pingMin, readme.downloadPlan]).toEqual([25, 15, 9, 80]);
  });

  it('runs the core integration by updating its download sensor, with no rise under load', () => {
    const core = readSpeedTest({ 'sensor.speedtest_download': st('500'), 'sensor.speedtest_ping': st('9') })!;
    expect(core.run).toEqual({ kind: 'update', entityId: 'sensor.speedtest_download' });
    expect([core.bloat, core.lastTest]).toEqual([null, null]);
  });
});

describe('bucketHistory', () => {
  it('carries the last value into each bucket and is empty without data', () => {
    const start = 0;
    const end = 4000;
    const pts = bucketHistory({ d: [{ s: '1', lu: 0 }, { s: '5', lu: 2.5 }], u: [] }, { down: ['d'], up: ['u'] }, start, end, 4);
    expect(pts.map((p) => p.values.down)).toEqual([1, 1, 1, 5, 5]);
    expect(pts.every((p) => p.values.up === null)).toBe(true);
    expect(bucketHistory({}, { down: ['d'] }, start, end, 4)).toEqual([]);
  });
});
