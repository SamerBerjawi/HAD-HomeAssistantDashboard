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

  it('renders HAD’s Rooms page in a panel view, with a room page subview per area', () => {
    const [, rooms, ...subviews] = generateDashboard(hass).views as Record<string, unknown>[];
    expect(rooms).toMatchObject({ path: 'rooms', type: 'panel', cards: [{ type: 'custom:at-home-rooms-page-card', room_navigation: 'subview' }] });
    expect(subviews.map((v) => [v.path, v.subview])).toEqual([['room-bed', true], ['room-garden', true], ['room-kitchen', true], ['room-living', true]]);
    expect(subviews[0].cards).toEqual([{ type: 'custom:at-home-room-page-card', area: 'bed', room_navigation: 'subview' }]);
    expect(subviews[0].back_path).toBeUndefined();
    const withBack = generateDashboard(hass, {}, {}, 'at-home').views as Record<string, unknown>[];
    expect(withBack.find((v) => v.path === 'room-bed')?.back_path).toBe('/at-home/rooms');
    const roomsHidden = generateDashboard(hass, {}, { hide_views: ['rooms'] }, 'at-home').views as Record<string, unknown>[];
    expect(roomsHidden.find((v) => v.path === 'room-bed')?.back_path).toBe('/at-home/home');
    expect(customElements.get('ll-strategy-dashboard-at-home')).toBeDefined();
    expect((window as unknown as { customStrategies: { type: string }[] }).customStrategies.filter((x) => x.type === 'at-home')).toHaveLength(1);
  });

  it('opens on HAD’s Overview page, which has its own editor', () => {
    const [overview] = generateDashboard(hass).views as Record<string, unknown>[];
    expect(overview).toMatchObject({ path: 'home', type: 'panel', cards: [{ type: 'custom:at-home-overview-page-card', room_navigation: 'subview' }] });
  });

  it('adds a panel view per page the house can use, before the room subviews', () => {
    const states = { 'binary_sensor.door': { entity_id: 'binary_sensor.door', attributes: { device_class: 'door' } }, 'media_player.tv': { entity_id: 'media_player.tv', attributes: {} }, 'vacuum.hidden': { entity_id: 'vacuum.hidden', attributes: {} } };
    const views = generateDashboard({ ...hass, states, entities: { 'vacuum.hidden': { hidden: true } } }).views as Record<string, unknown>[];
    expect(views.slice(0, 5).map((v) => v.path)).toEqual(['home', 'rooms', 'security', 'media', 'room-bed']);
    expect(views[3]).toMatchObject({ type: 'panel', cards: [{ type: 'custom:at-home-media-page-card' }] });
  });

  it('adds the Energy view only when HA Energy is set up', () => {
    const paths = (energy: boolean) => (generateDashboard(hass, { energy }).views as { path: string }[]).map((v) => v.path).slice(0, 3);
    expect(paths(false)).toEqual(['home', 'rooms', 'room-bed']);
    expect(paths(true)).toEqual(['home', 'rooms', 'energy']);
  });

  it('puts Mobility and Health between Media and Vacuums when generate found them', () => {
    const states = { 'media_player.tv': { entity_id: 'media_player.tv', attributes: {} }, 'vacuum.bot': { entity_id: 'vacuum.bot', attributes: {} } };
    const views = generateDashboard({ states }, { health: true, mobility: true }).views as { path: string; cards?: { type: string }[] }[];
    expect(views.map((v) => v.path)).toEqual(['home', 'rooms', 'media', 'mobility', 'health', 'vacuums']);
    expect(views[4].cards).toEqual([{ type: 'custom:at-home-health-page-card' }]);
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

  it('orders views by view_order', () => {
    const states = { 'media_player.tv': { entity_id: 'media_player.tv', attributes: {} }, 'lock.a': { entity_id: 'lock.a', attributes: {} } };
    const views = generateDashboard({ ...hass, states }, { energy: true }, { view_order: ['media', 'energy'] }).views as { path: string }[];
    expect(views.slice(0, 5).map((v) => v.path)).toEqual(['home', 'media', 'energy', 'rooms', 'security']);
  });

  it('the dashboard editor saves only what differs from the default', async () => {
    const { toOptions } = await import('../../packages/lovelace-cards/pro/strategy-editor');
    const { VIEW_CHOICES } = await import('../../packages/lovelace-cards/pro/strategy');
    const all = (c: { value: string }[]) => c.map((x) => x.value);
    const base = { pages: all(VIEW_CHOICES), ha_theme: false };
    expect(toOptions({ type: 'custom:at-home', hide_views: ['media'] }, base)).toEqual({ type: 'custom:at-home' });
    const next = toOptions({ type: 'custom:at-home' }, { ...base, pages: ['media', ...all(VIEW_CHOICES).filter((p) => p !== 'media' && p !== 'energy')], ha_theme: true });
    expect(next).toEqual({ type: 'custom:at-home', hide_views: ['energy'], view_order: next.view_order, ha_theme: true });
    expect((next.view_order as string[])[0]).toBe('media');
  }, 20_000); // importing the editor alone takes seconds under the full suite
});
