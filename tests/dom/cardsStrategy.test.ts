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
    const [, rooms] = generateDashboard(hass).views as { sections: { cards: { heading?: string; area?: string }[] }[] }[];
    expect(rooms.sections.map((s) => [s.cards[0].heading, ...s.cards.slice(1).map((c) => c.area)])).toEqual([
      ['Ground', 'kitchen', 'living'], ['Upstairs', 'bed'], ['Other areas', 'garden'],
    ]);
  });

  it('adds a room page subview per area that room tiles navigate to', () => {
    const [, rooms, ...subviews] = generateDashboard(hass).views as Record<string, unknown>[];
    expect(rooms.path).toBe('rooms');
    expect(subviews.map((v) => [v.path, v.subview])).toEqual([['room-bed', true], ['room-garden', true], ['room-kitchen', true], ['room-living', true]]);
    expect(subviews[0].cards).toEqual([{ type: 'custom:at-home-room-page-card', area: 'bed', room_navigation: 'subview' }]);
    expect(customElements.get('ll-strategy-dashboard-at-home')).toBeDefined();
    expect((window as unknown as { customStrategies: { type: string }[] }).customStrategies.filter((x) => x.type === 'at-home')).toHaveLength(1);
  });

  it('titles the only section Rooms when there are no floors', () => {
    const [, rooms] = generateDashboard({ areas: hass.areas }).views as { sections: { cards: { heading?: string }[] }[] }[];
    expect(rooms.sections.map((s) => s.cards[0].heading)).toEqual(['Rooms']);
  });

  it('builds an Overview of only the cards the house can use, in HAD section order', () => {
    const states = Object.fromEntries([
      ['light.desk', {}], ['lock.front', {}], ['climate.hall', {}],
      ['binary_sensor.hall_motion', { device_class: 'motion' }], ['binary_sensor.door', { device_class: 'door' }],
      ['binary_sensor.plug_update', { device_class: 'update' }], ['vacuum.hidden', {}], ['camera.diag', {}],
    ].map(([id, attributes]) => [id, { entity_id: id, attributes }]));
    const entities = { 'vacuum.hidden': { hidden: true }, 'camera.diag': { entity_category: 'diagnostic' } };
    const [overview] = generateDashboard({ ...hass, states, entities }).views as { path: string; sections: { cards: { type: string; heading?: string; room_navigation?: string }[] }[] }[];
    expect(overview.path).toBe('home');
    expect(overview.sections.map((s) => [s.cards[0].heading, ...s.cards.slice(1).map((c) => c.type.replace(/^custom:at-home-|-card$/g, ''))])).toEqual([
      ['Rooms', 'areas'], ['Climate', 'thermostat'], ['Lights', 'lighting'], ['Security', 'locks', 'motion'], ['Doors & windows', 'openings'],
    ]);
    expect(overview.sections[0].cards[1].room_navigation).toBe('subview');
  });

  it('adds a panel view per page the house can use, before the room subviews', () => {
    const states = { 'binary_sensor.door': { entity_id: 'binary_sensor.door', attributes: { device_class: 'door' } }, 'media_player.tv': { entity_id: 'media_player.tv', attributes: {} }, 'vacuum.hidden': { entity_id: 'vacuum.hidden', attributes: {} } };
    const views = generateDashboard({ ...hass, states, entities: { 'vacuum.hidden': { hidden: true } } }).views as Record<string, unknown>[];
    expect(views.slice(0, 5).map((v) => v.path)).toEqual(['home', 'rooms', 'security', 'media', 'room-bed']);
    expect(views[3]).toMatchObject({ type: 'panel', cards: [{ type: 'custom:at-home-media-page-card' }] });
  });

  it('adds the Energy section and view only when HA Energy is set up', () => {
    const paths = (energy: boolean) => (generateDashboard(hass, { energy }).views as { path: string }[]).map((v) => v.path).slice(0, 3);
    expect(paths(false)).toEqual(['home', 'rooms', 'room-bed']);
    expect(paths(true)).toEqual(['home', 'rooms', 'energy']);
    const [overview] = generateDashboard({}, { energy: true }).views as { sections: { cards: { type: string; heading?: string }[] }[] }[];
    expect(overview.sections.map((s) => s.cards.map((c) => c.heading ?? c.type))).toEqual([['Energy', 'custom:at-home-energy-now-card', 'custom:at-home-energy-today-card']]);
  });

  it('puts Mobility and Health between Media and Vacuums when generate found them', () => {
    const states = { 'media_player.tv': { entity_id: 'media_player.tv', attributes: {} }, 'vacuum.bot': { entity_id: 'vacuum.bot', attributes: {} } };
    const views = generateDashboard({ states }, { health: true, mobility: true }).views as { path: string; cards?: { type: string }[] }[];
    expect(views.map((v) => v.path)).toEqual(['home', 'rooms', 'media', 'mobility', 'health', 'vacuums']);
    expect(views[4].cards).toEqual([{ type: 'custom:at-home-health-page-card' }]);
  });

  it('adds the Car card after People when generate found a car', () => {
    const states = { 'person.sam': { entity_id: 'person.sam', attributes: {} } };
    const [overview] = generateDashboard({ states }, { car: true }).views as { sections: { cards: { type: string; heading?: string }[] }[] }[];
    expect(overview.sections.map((s) => s.cards.map((c) => c.heading ?? c.type))).toEqual([['People', 'custom:at-home-people-card', 'custom:at-home-car-card']]);
  });

  it('puts System and Network last when generate found them', () => {
    const views = generateDashboard({}, { system: true, network: true }).views as { path: string }[];
    expect(views.map((v) => v.path)).toEqual(['home', 'rooms', 'system', 'network']);
  });

  it('leaves out the views hide_views names, but never the Overview or the room subviews', () => {
    const states = { 'media_player.tv': { entity_id: 'media_player.tv', attributes: {} } };
    const paths = (hide_views: unknown) => (generateDashboard({ ...hass, states }, { energy: true }, { hide_views }).views as { path: string }[]).map((v) => v.path).slice(0, 4);
    expect(paths(['rooms', 'energy', 'home'])).toEqual(['home', 'media', 'room-bed', 'room-garden']);
    expect(paths('energy')).toEqual(['home', 'rooms', 'energy', 'media']);
  });

  it('gives every At Home card ha_theme when the option is on, and leaves HA’s own cards alone', () => {
    const states = { 'light.a': { entity_id: 'light.a', attributes: {} }, 'media_player.tv': { entity_id: 'media_player.tv', attributes: {} } };
    const cards = (ha_theme: unknown) => (generateDashboard({ ...hass, states }, {}, { ha_theme }).views as { cards?: Record<string, unknown>[]; sections?: { cards: Record<string, unknown>[] }[] }[])
      .flatMap((v) => [...(v.cards ?? []), ...(v.sections ?? []).flatMap((s) => s.cards)]);
    const ours = cards(true).filter((c) => String(c.type).startsWith('custom:'));
    expect(ours.length).toBeGreaterThan(5);
    expect(ours.every((c) => c.ha_theme === true)).toBe(true);
    expect(cards(true).filter((c) => c.type === 'heading').every((c) => !('ha_theme' in c))).toBe(true);
    expect(cards('yes').some((c) => 'ha_theme' in c)).toBe(false);
  });

  it('generate runs HAD’s finders: nothing on a bare house, System with a host sensor', async () => {
    const Strategy = customElements.get('ll-strategy-dashboard-at-home') as unknown as { generate: (c: unknown, h: unknown) => Promise<{ views: { path: string }[] }> };
    const light = { 'light.a': { entity_id: 'light.a', state: 'on', attributes: {} } };
    expect((await Strategy.generate({}, { states: light })).views.map((v) => v.path)).toEqual(['home', 'rooms']);
    const cpu = { 'sensor.system_monitor_processor_use': { entity_id: 'sensor.system_monitor_processor_use', state: '12', attributes: {} } };
    expect((await Strategy.generate({}, { states: { ...light, ...cpu } })).views.map((v) => v.path)).toEqual(['home', 'rooms', 'system']);
  });

  it('orders views by view_order and the Overview by section_order, and leaves out hide_sections and hide_cards', () => {
    const states = { 'media_player.tv': { entity_id: 'media_player.tv', attributes: {} }, 'light.a': { entity_id: 'light.a', attributes: {} }, 'lock.a': { entity_id: 'lock.a', attributes: {} }, 'binary_sensor.m': { entity_id: 'binary_sensor.m', attributes: { device_class: 'motion' } } };
    const views = generateDashboard({ ...hass, states }, { energy: true }, { view_order: ['media', 'energy'], section_order: ['security'], hide_sections: ['rooms'], hide_cards: ['motion'] }).views as { path: string; sections?: { cards: { type: string; heading?: string }[] }[] }[];
    expect(views.slice(0, 5).map((v) => v.path)).toEqual(['home', 'media', 'energy', 'rooms', 'security']);
    expect(views[0].sections!.map((s) => s.cards.map((c) => c.heading ?? c.type.replace(/^custom:at-home-|-card$/g, '')))).toEqual([
      ['Security', 'locks'], ['Lights', 'lighting'], ['Energy', 'energy-now', 'energy-today'], ['Media', 'media'],
    ]);
  });

  it('the dashboard editor saves only what differs from the default', async () => {
    const { toOptions } = await import('../../packages/lovelace-cards/pro/strategy-editor');
    const { VIEW_CHOICES, SECTION_CHOICES, CARD_CHOICES } = await import('../../packages/lovelace-cards/pro/strategy');
    const all = (c: { value: string }[]) => c.map((x) => x.value);
    const base = { pages: all(VIEW_CHOICES), sections: all(SECTION_CHOICES), cards: all(CARD_CHOICES), ha_theme: false };
    expect(toOptions({ type: 'custom:at-home', hide_views: ['media'] }, base)).toEqual({ type: 'custom:at-home' });
    const next = toOptions({ type: 'custom:at-home' }, { ...base, pages: ['media', ...all(VIEW_CHOICES).filter((p) => p !== 'media' && p !== 'energy')], cards: all(CARD_CHOICES).filter((c) => c !== 'weather'), ha_theme: true });
    expect(next).toEqual({ type: 'custom:at-home', hide_views: ['energy'], view_order: next.view_order, hide_cards: ['weather'], ha_theme: true });
    expect((next.view_order as string[])[0]).toBe('media');
  });

  it('sizes cards from card_sizes, styles room tiles, and hides and orders rooms', () => {
    const states = { 'weather.home': { entity_id: 'weather.home', attributes: {} }, 'light.a': { entity_id: 'light.a', attributes: {} } };
    const views = generateDashboard({ ...hass, states }, {}, {
      card_sizes: { weather: '2x1', lighting: '3x1', areas: '6x1', thermostat: 'huge' }, room_size: '2x0.5', room_options: { metric: 'humidity' },
      hide_rooms: ['garden'], room_order: ['living'],
    }).views as { path: string; sections?: { cards: Record<string, unknown>[] }[] }[];
    const overview = views[0].sections!.flatMap((s) => s.cards);
    const card = (type: string) => overview.find((c) => c.type === `custom:at-home-${type}-card`);
    expect(card('weather')).toMatchObject({ size: '2x1' });
    expect(card('lighting')).toMatchObject({ grid_options: { columns: 3, rows: 1 } });
    expect(card('areas')).toMatchObject({ grid_options: { columns: 6, rows: 1 }, areas: ['living', 'bed', 'kitchen'] });
    const rooms = views[1].sections!;
    expect(rooms.map((s) => s.cards.slice(1).map((c) => c.area))).toEqual([['living', 'kitchen'], ['bed']]);
    expect(rooms[0].cards[1]).toMatchObject({ size: '2x0.5', room_options: { metric: 'humidity' } });
    expect(views.some((v) => v.path === 'room-garden')).toBe(true);
  });

  it('the dashboard editor saves card sizes, room tiles and rooms only when changed', async () => {
    const { toOptions } = await import('../../packages/lovelace-cards/pro/strategy-editor');
    const { VIEW_CHOICES, SECTION_CHOICES, CARD_CHOICES } = await import('../../packages/lovelace-cards/pro/strategy');
    const { roomDefaults } = await import('../../packages/lovelace-cards/widget-editor');
    const all = (c: { value: string }[]) => c.map((x) => x.value);
    const rooms = [{ value: 'bed', label: 'Bedroom' }, { value: 'kitchen', label: 'Kitchen' }];
    const base = { pages: all(VIEW_CHOICES), sections: all(SECTION_CHOICES), cards: all(CARD_CHOICES), ha_theme: false, rooms: ['bed', 'kitchen'], room_size: 'default', 'size:weather': 'default', ...roomDefaults };
    expect(toOptions({ type: 'custom:at-home', card_sizes: { weather: '2x1' } }, base, rooms)).toEqual({ type: 'custom:at-home' });
    expect(toOptions({ type: 'custom:at-home' }, { ...base, rooms: ['kitchen'], room_size: '2x1', 'size:weather': '3x1', metric: 'humidity' }, rooms)).toEqual({
      type: 'custom:at-home', hide_rooms: ['bed'], card_sizes: { weather: '3x1' }, room_options: { metric: 'humidity' }, room_size: '2x1',
    });
    expect(toOptions({ type: 'custom:at-home', hide_rooms: ['x'] }, base)).toEqual({ type: 'custom:at-home', hide_rooms: ['x'] });
  });

  it('leaves Rooms out of the Overview when there are no areas', () => {
    const [overview] = generateDashboard({ states: { 'light.a': { entity_id: 'light.a', attributes: {} } } }).views as { sections: { cards: { heading?: string }[] }[] }[];
    expect(overview.sections.map((s) => s.cards[0].heading)).toEqual(['Lights']);
  });
});
