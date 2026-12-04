import { describe, expect, it } from 'vitest';
import { dashboardGraph } from '../packages/lovelace-cards/pro/graph';
import type { Hass } from '../packages/lovelace-cards/pro/runtime';
import type { HAState } from '@/types';

const st = (entity_id: string, state: string) => ({ entity_id, state, attributes: {} }) as unknown as HAState;

describe('card dashboard graph', () => {
  it('keeps untouched domain groups when another entity changes', () => {
    const light = st('light.a', 'on');
    const registry = { areas: {}, devices: {}, floors: {}, entities: {} };
    const first = dashboardGraph({ ...registry, states: { 'light.a': light, 'sensor.t': st('sensor.t', '20') } } as unknown as Hass);
    const next = dashboardGraph({ ...registry, states: { 'light.a': light, 'sensor.t': st('sensor.t', '21') } } as unknown as Hass);
    expect(next.domainGroups.light).toBe(first.domainGroups.light);
    expect(next.domainGroups.sensor).not.toBe(first.domainGroups.sensor);
    expect(next.domainGroups.sensor[0].state).toBe('21');
  });
});
