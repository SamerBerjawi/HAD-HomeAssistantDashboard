import { describe, expect, it } from 'vitest';
import type { ResolvedEntity } from '@/types';
import { buildSensorList, formatSensor, sparkValues } from '@/pro/widgets/sensorList/model';
import { buildControlList, controlCall } from '@/pro/widgets/controlList/model';
import { groupEvents } from '@/pro/widgets/calendar/model';
import { openItems } from '@/pro/widgets/todo/model';
import { repairItems, sortAttention, stateItems } from '@/pro/widgets/attention/model';

const ent = (entity_id: string, state: string, attributes: Record<string, unknown> = {}, extra: Partial<ResolvedEntity> = {}) =>
  ({ entity_id, domain: entity_id.split('.')[0], name: entity_id.split('.')[1], state, attributes, hidden: false, device_id: null, ...extra }) as ResolvedEntity;

describe('Sensors card', () => {
  it('formats values and keeps picked sensors as they are', () => {
    expect(formatSensor(ent('sensor.t', '21.46', { unit_of_measurement: '°C' }))).toBe('21.5 °C');
    expect(formatSensor(ent('sensor.c', '642.3', { unit_of_measurement: 'ppm' }))).toBe('642 ppm');
    expect(formatSensor(ent('sensor.x', 'unavailable'))).toBe('—');
    expect(buildSensorList([ent('sensor.mode', 'eco')]).rows.map((r) => r.value)).toEqual(['eco']);
    expect(sparkValues([{ s: '1' }, { s: 'unknown' }, { s: '2.5' }])).toEqual([1, 2.5]);
  });

  it('starts a long, unpicked list with the measurements', () => {
    const many = Array.from({ length: 20 }, (_, i) => ent(`sensor.misc${i}`, 'x'));
    const temp = ent('sensor.temp', '20', { state_class: 'measurement', device_class: 'temperature' });
    expect(buildSensorList([...many, temp]).rows.map((r) => r.id)).toEqual(['sensor.temp']);
  });
});

describe('Controls card', () => {
  it('gives each helper its control and service', () => {
    const rows = buildControlList([
      ent('input_boolean.guest', 'on'),
      ent('input_number.level', '150', { min: 0, max: 100, step: 5 }),
      ent('input_select.mode', 'Home', { options: ['Home', 'Away'] }),
      ent('script.night', 'off'),
      ent('button.restart', 'unknown')
    ]).rows;
    expect(rows.map((r) => r.kind)).toEqual(['switch', 'slider', 'select', 'button', 'button']);
    expect(rows[1]).toMatchObject({ value: 100, max: 100, step: 5 });
    expect(controlCall(rows[0], false)).toEqual({ service: 'turn_off', data: {} });
    expect(controlCall(rows[1], 40)).toEqual({ service: 'set_value', data: { value: 40 } });
    expect(controlCall(rows[2], 'Away')).toEqual({ service: 'select_option', data: { option: 'Away' } });
    expect(controlCall(rows[3]).service).toBe('turn_on');
    expect(controlCall(rows[4]).service).toBe('press');
  });
});

describe('Calendar card', () => {
  it('drops past events and groups the rest by day', () => {
    const now = new Date(2026, 11, 3, 12, 0);
    const iso = (d: number, h: number) => new Date(2026, 11, d, h).toISOString();
    const days = groupEvents(
      { 'calendar.home': [{ start: iso(3, 8), end: iso(3, 9), summary: 'Done' }, { start: iso(3, 11), end: iso(3, 13), summary: 'Now' }, { start: '2026-12-04', end: '2026-12-05', summary: 'Bins' }] },
      { 'calendar.home': 'Home' },
      now
    );
    expect(days.map((d) => [d.label, d.events.map((e) => e.summary)])).toEqual([['Today', ['Now']], ['Tomorrow', ['Bins']]]);
    expect(days[1].events[0].time).toBe('All day');
  });
});

describe('To-do card', () => {
  it('lists open items, due ones first, and hides ticked ones at once', () => {
    const items = [
      { uid: 'a', summary: 'Milk', status: 'needs_action' as const },
      { uid: 'b', summary: 'Tax', status: 'needs_action' as const, due: '2026-12-10' },
      { uid: 'c', summary: 'Old', status: 'completed' as const },
      { uid: 'd', summary: 'Eggs', status: 'needs_action' as const }
    ];
    expect(openItems(items, new Set(['d'])).map((i) => i.uid)).toEqual(['b', 'a']);
  });
});

describe('Attention card', () => {
  it('finds low batteries, offline devices and updates, worst first', () => {
    const device = { id: 'd1', name: 'Hall sensor' } as never;
    const items = stateItems({
      sensor: [ent('sensor.door_battery', '8', { device_class: 'battery' }), ent('sensor.ok_battery', '80', { device_class: 'battery' }), ent('sensor.hall_temp', 'unavailable', {}, { device_id: 'd1', device }), ent('sensor.hall_hum', 'unavailable', {}, { device_id: 'd1', device })],
      binary_sensor: [ent('binary_sensor.remote_battery', 'on', { device_class: 'battery' })],
      update: [ent('update.core', 'on', { latest_version: '2026.12.1' }), ent('update.zigbee', 'off')]
    });
    const repairs = repairItems([
      { domain: 'zha', issue_id: 'old_firmware', severity: 'warning' },
      { domain: 'hacs', issue_id: 'x', severity: 'error', ignored: true }
    ]);
    const sorted = sortAttention([...items, ...repairs]);
    expect(sorted.map((i) => [i.kind, i.tone, i.detail])).toEqual([
      ['battery', 'danger', 'Battery at 8 %'],
      ['repair', 'warning', 'Zha'],
      ['battery', 'warning', 'Battery low'],
      ['offline', 'warning', 'Unavailable (2 entities)'],
      ['update', 'default', 'Version 2026.12.1 is available']
    ]);
  });
});
