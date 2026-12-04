import { describe, expect, it } from 'vitest';
import { nasHistoryPoints, readNas } from '@/pro/lib/system/nas';
import { hostParts } from '@/pro/hooks/useSystemHost';

describe('readNas', () => {
  it('is null without the UGreen integration', () => {
    expect(readNas({ 'sensor.other': { state: '1' } })).toBeNull();
  });
  it('fills in nothing Home Assistant does not report', () => {
    const m = readNas({
      'sensor.ugreen_nas_cpu_usage': { state: '12.5' },
      'sensor.ugreen_nas_nas_name': { state: 'Vault' },
      'sensor.ugreen_nas_ram_usage': { state: 'unavailable' },
      'sensor.ugreen_nas_pool_1_disk_2_model': { state: 'IronWolf' },
      'sensor.ugreen_nas_pool_1_used_size': { state: '3', attributes: { unit_of_measurement: 'TB' } },
      'sensor.ugreen_nas_pool_1_free_size': { state: '1', attributes: { unit_of_measurement: 'TB' } },
      'select.dxp_ugreen_nas_fan_mode': { state: 'Quiet', attributes: { options: ['Quiet', 'Default'] } }
    })!;
    expect(m.name).toBe('Vault');
    expect(m.cpu).toBe(12.5);
    expect(m.ram).toBeNull();
    expect(m.model).toBe('');
    expect(m.disks.map((d) => [d.bay, d.model, d.brand])).toEqual([[2, 'IronWolf', '']]);
    expect(m.pool?.used).toBe('3 TB');
    expect(m.pool?.usedPct).toBe(75);
    expect(m.volume).toBeNull();
    expect(m.fanMode).toEqual({ entityId: 'select.dxp_ugreen_nas_fan_mode', value: 'Quiet', options: ['Quiet', 'Default'] });
    expect(m.powerMode).toBeNull();
    expect(m.buttons.reboot).toBeUndefined();
  });
  it('reads a bay split across the dxp_ and ugreen_nas_ prefixes', () => {
    const m = readNas({
      'sensor.dxp_pool_1_disk_1_utilization': { state: '5' },
      'sensor.ugreen_nas_pool_1_disk_1_model': { state: 'ST4000VN006' },
      'sensor.ugreen_nas_pool_1_disk_1_temperature': { state: '35' },
      'sensor.ugreen_nas_pool_1_disk_1_slot': { state: 'ata1' }
    })!;
    expect(m.disks.map((d) => [d.bay, d.model, d.utilization, d.temperature, d.slot])).toEqual([[1, 'ST4000VN006', 5, 35, 'ata1']]);
  });
});

describe('nasHistoryPoints', () => {
  it('carries the last recorded value forward and leaves gaps empty', () => {
    const pts = nasHistoryPoints({ 'sensor.ugreen_nas_overall_lan_download_raw': [{ s: '5', lu: 10 }, { s: '7', lu: 20 }] }, 0, 30_000, 3);
    expect(pts.map((p) => p.values.netDown)).toEqual([null, 5, 7, 7]);
    expect(pts[0].values.netUp).toBeNull();
  });
  it('is empty without any history', () => {
    expect(nasHistoryPoints({}, 0, 1, 2)).toEqual([]);
  });
});

describe('hostParts', () => {
  it('sees only sensors that report', () => {
    const p = hostParts({ 'sensor.processor_use': { state: '4' }, 'sensor.system_monitor_uptime': { state: 'unknown' } });
    expect(p.cpu).toBe(true);
    expect(p.uptime).toBe(false);
    expect(p.disk).toBe(false);
    expect(p.memoryUsed).toBe(false);
  });
});
