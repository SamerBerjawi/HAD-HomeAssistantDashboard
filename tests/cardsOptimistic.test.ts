import { describe, expect, it } from 'vitest';
import { predicted } from '../packages/lovelace-cards/pro/optimistic';
import type { HAState } from '@/types';

const light = { entity_id: 'light.a', state: 'off', attributes: {} } as unknown as HAState;

describe('card predicted states', () => {
  it('hands every card the same merged object, so the graph is built once', () => {
    const states = { 'light.a': light };
    const current = { 'light.a': { base: light, state: { ...light, state: 'on' }, timeout: 0 } };
    const first = predicted(states, current);
    expect(first['light.a'].state).toBe('on');
    expect(predicted(states, current)).toBe(first);
  });

  it('drops a prediction once HA sends a newer state', () => {
    const current = { 'light.a': { base: light, state: { ...light, state: 'on' }, timeout: 0 } };
    const states = { 'light.a': { ...light, state: 'off' } };
    expect(predicted(states, current)).toBe(states);
  });
});
