// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { generateDashboard } from '../../packages/lovelace-cards/pro/strategy';

describe('custom:at-home dashboard strategy', () => {
  const hass = {
    floors: { up: { floor_id: 'up', name: 'Upstairs', level: 1 }, down: { floor_id: 'down', name: 'Ground', level: 0 }, attic: { floor_id: 'attic', name: 'Attic', level: 2 } },
    areas: {
      bed: { area_id: 'bed', name: 'Bedroom', floor_id: 'up' }, kitchen: { area_id: 'kitchen', name: 'Kitchen', floor_id: 'down' },
      garden: { area_id: 'garden', name: 'Garden' }, living: { area_id: 'living', name: 'Living room', floor_id: 'down' },
    },
  };

  it('groups rooms by floor level, then other areas, and drops empty floors', () => {
    const [rooms] = generateDashboard(hass).views as { sections: { cards: { heading?: string; area?: string }[] }[] }[];
    expect(rooms.sections.map((s) => [s.cards[0].heading, ...s.cards.slice(1).map((c) => c.area)])).toEqual([
      ['Ground', 'kitchen', 'living'], ['Upstairs', 'bed'], ['Other areas', 'garden'],
    ]);
  });

  it('adds a room page subview per area that room tiles navigate to', () => {
    const [rooms, ...subviews] = generateDashboard(hass).views as Record<string, unknown>[];
    expect(rooms.path).toBe('rooms');
    expect(subviews.map((v) => [v.path, v.subview])).toEqual([['room-bed', true], ['room-garden', true], ['room-kitchen', true], ['room-living', true]]);
    expect(subviews[0].cards).toEqual([{ type: 'custom:at-home-room-page-card', area: 'bed', room_navigation: 'subview' }]);
    expect(customElements.get('ll-strategy-dashboard-at-home')).toBeDefined();
  });

  it('titles the only section Rooms when there are no floors', () => {
    const [rooms] = generateDashboard({ areas: hass.areas }).views as { sections: { cards: { heading?: string }[] }[] }[];
    expect(rooms.sections.map((s) => s.cards[0].heading)).toEqual(['Rooms']);
  });
});
