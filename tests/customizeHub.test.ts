import { describe, expect, it } from 'vitest';
import { withHidden } from '../packages/lovelace-cards/pro/graph';
import { orderedNavGroups } from '../src/pro/components/proNav';

describe('Customize hub', () => {
  it('orders pages within their groups and keeps the Overview first', () => {
    const groups = orderedNavGroups(['security', 'overview', 'rooms', 'vacuums', 'media']);
    expect(groups[0].items.map((i) => i.id)).toEqual(['overview', 'security', 'rooms', 'energy']);
    expect(groups[1].items.map((i) => i.id)).toEqual(['vacuums', 'media', 'mobility', 'health']);
    expect(orderedNavGroups()[0].items.map((i) => i.id)).toEqual(['overview', 'rooms', 'energy', 'security']);
  });

  it('marks HAD-hidden entities as registry-hidden for At Home Cards, with a stable result', () => {
    const entities = { 'light.a': { entity_id: 'light.a' }, 'light.b': { entity_id: 'light.b' } } as never;
    const once = withHidden(entities, ['light.b', 'light.gone']);
    expect(once).not.toBe(entities);
    expect((once as Record<string, { hidden?: boolean }>)['light.b'].hidden).toBe(true);
    expect((once as Record<string, { hidden?: boolean }>)['light.a'].hidden).toBeUndefined();
    expect('light.gone' in (once as object)).toBe(false);
    expect(withHidden(entities, ['light.b', 'light.gone'])).toBe(once);
    expect(withHidden(entities, [])).toBe(entities);
  });
});
