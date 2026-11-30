/**
 * Dashboard strategy `custom:at-home`: HAD's Overview with its own editor (Customize, since 2026-11-30), a Rooms view
 * with one section per floor, and a subview per area holding its room page, so opening a room is
 * a real HA navigation instead of a dialog. Energy (when HA's Energy is set up), Security, Media, Mobility, Health, Vacuums, System and Network get a panel view
 * with their whole page when the house has one. Options, all set from HA's dashboard editor (`strategy-editor.ts`):
 * `hide_views`/`view_order` (HAD's "Pages in the menu"; the Overview always stays first), `room_size` and `room_options` for every room tile,
 * `hide_rooms`/`room_order` (area ids) for the Rooms view and the Overview's Rooms card, and `ha_theme: true` to give every card HA's theme colour.
 */
import { MOTION_CLASSES, OPENING_CLASSES, SAFETY_CLASSES } from '../../../src/pro/areas/ha/haTileModels';

type Area = { area_id: string; name: string; floor_id?: string | null };
type Floor = { floor_id: string; name: string; level?: number | null };
type State = { entity_id: string; attributes: { device_class?: string } };
type StrategyHass = {
  areas?: Record<string, Area>; floors?: Record<string, Floor>; states?: Record<string, State>;
  entities?: Record<string, { hidden?: boolean; entity_category?: string | null }>;
  devices?: Record<string, unknown>;
  callWS?: <T>(message: Record<string, unknown>) => Promise<T>;
};
/** What `generate` found with HAD's own finders: HA Energy set up, a phone with health sensors, a vehicle, host or NAS sensors, a router, AdGuard or speed test. */
export type Found = { energy?: boolean; health?: boolean; mobility?: boolean; system?: boolean; network?: boolean };
type EnergyPrefs = { energy_sources?: unknown[]; device_consumption?: unknown[] };

const domain = (...domains: string[]) => (s: State) => domains.includes(s.entity_id.split('.')[0]);
const sensor = (classes: Set<string>) => (s: State) => s.entity_id.startsWith('binary_sensor.') && classes.has(s.attributes.device_class ?? '');

const usable = (hass: StrategyHass) => Object.values(hass.states ?? {}).filter((s) => !hass.entities?.[s.entity_id]?.hidden && !hass.entities?.[s.entity_id]?.entity_category);

// Pages that are one composition, each a panel view holding its page card, in HAD's nav order.
const any = (...tests: ((s: State) => boolean)[]) => (states: State[]) => states.some((s) => tests.some((t) => t(s)));
const PAGES: { title: string; path: string; icon: string; uses: (states: State[], found: Found) => boolean }[] = [
  { title: 'Energy', path: 'energy', icon: 'mdi:lightning-bolt', uses: (_, found) => !!found.energy },
  { title: 'Security', path: 'security', icon: 'mdi:shield-home', uses: any(domain('alarm_control_panel', 'lock', 'camera', 'siren'), sensor(MOTION_CLASSES), sensor(SAFETY_CLASSES), sensor(OPENING_CLASSES)) },
  { title: 'Media', path: 'media', icon: 'mdi:music', uses: any(domain('media_player')) },
  { title: 'Mobility', path: 'mobility', icon: 'mdi:car', uses: (_, found) => !!found.mobility },
  { title: 'Health', path: 'health', icon: 'mdi:heart-pulse', uses: (_, found) => !!found.health },
  { title: 'Vacuums', path: 'vacuums', icon: 'mdi:robot-vacuum', uses: any(domain('vacuum')) },
  { title: 'System', path: 'system', icon: 'mdi:cpu-64-bit', uses: (_, found) => !!found.system },
  { title: 'Network', path: 'network', icon: 'mdi:router-wireless', uses: (_, found) => !!found.network },
];

export type Choice = { value: string; label: string };
/** What the dashboard editor offers, in the default order. A page or card still shows only when the house can use it. */
export const VIEW_CHOICES: Choice[] = [{ value: 'rooms', label: 'Rooms' }, ...PAGES.map((p) => ({ value: p.path, label: p.title }))];
// HA's own sizes below the cards' designs (columns × rows), set as grid_options; the rest are the cards' presets.
export const TILE_SIZES: Record<string, { columns: number; rows: number }> = { '3x1': { columns: 3, rows: 1 }, '6x1': { columns: 6, rows: 1 } };
const PRESETS = ['2x0.5', '1x1', '2x1', '1x2', '2x2'];
/** A card's config for a size from the options; nothing when it isn't one. */
export const sized = (size: unknown) => (typeof size !== 'string' ? {} : TILE_SIZES[size] ? { grid_options: TILE_SIZES[size] } : PRESETS.includes(size) ? { size } : {});
const record = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
/** `items` in the user's `order`: the ones it lists first, in its order, then the rest in their default order. */
export function ordered<T>(items: readonly T[], id: (item: T) => string, order: string[]) {
  const rank = (item: T) => { const i = order.indexOf(id(item)); return i >= 0 ? i : order.length + items.indexOf(item); };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

type Card = { type: string; [key: string]: unknown };
type View = { path: string; cards?: Card[]; sections?: { type: string; cards: Card[] }[]; [key: string]: unknown };

/** The strategy's own options, from the dashboard config (`strategy: {type: custom:at-home, ...}`). */
export type Options = {
  hide_views?: unknown; view_order?: unknown; ha_theme?: unknown; room_size?: unknown; room_options?: unknown; hide_rooms?: unknown; room_order?: unknown;
};

export function generateDashboard(hass: StrategyHass, found: Found = {}, options: Options = {}) {
  const hidden = new Set(strings(options.hide_views));
  const allAreas = Object.values(hass.areas ?? {}).sort((a, b) => a.name.localeCompare(b.name));
  const hiddenRooms = new Set(strings(options.hide_rooms));
  const areas = ordered(allAreas, (a) => a.area_id, strings(options.room_order)).filter((a) => !hiddenRooms.has(a.area_id));
  const roomOptions = record(options.room_options);
  const floors = Object.values(hass.floors ?? {}).sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name));
  const room = (area: Area) => ({ type: 'custom:at-home-room-card', area: area.area_id, room_navigation: 'subview', ...(Object.keys(roomOptions).length ? { room_options: roomOptions } : {}), ...sized(options.room_size) });
  const section = (heading: string, members: Area[]) => ({ type: 'grid', cards: [{ type: 'heading', heading }, ...members.map(room)] });
  const known = new Set(floors.map((f) => f.floor_id));
  const sections = floors.map((f) => section(f.name, areas.filter((a) => a.floor_id === f.floor_id)));
  const loose = areas.filter((a) => !a.floor_id || !known.has(a.floor_id));
  if (loose.length) sections.push(section(floors.length ? 'Other areas' : 'Rooms', loose));
  const states = usable(hass);
  const views: View[] = [
      { title: 'Overview', path: 'home', icon: 'mdi:home', type: 'panel', cards: [{ type: 'custom:at-home-overview-page-card', room_navigation: 'subview' }] },
      ...ordered([{ title: 'Rooms', path: 'rooms', icon: 'mdi:floor-plan', uses: () => true }, ...PAGES], (p) => p.path, strings(options.view_order))
        .filter((p) => !hidden.has(p.path) && p.uses(states, found))
        .map(({ title, path, icon }) => path === 'rooms'
          ? { title, path, icon, type: 'sections', max_columns: 4, sections: sections.filter((s) => s.cards.length > 1) }
          : { title, path, icon, type: 'panel', cards: [{ type: `custom:at-home-${path}-page-card` }] }),
      // Hidden rooms keep their view, so links to them still work.
      ...allAreas.map((area) => ({
        title: area.name, path: 'room-' + area.area_id, subview: true, type: 'panel',
        cards: [{ type: 'custom:at-home-room-page-card', area: area.area_id, room_navigation: 'subview' }],
      })),
  ];
  if (options.ha_theme !== true) return { views };
  const themed = (cards: Card[]) => cards.map((c) => (c.type.startsWith('custom:at-home-') ? { ...c, ha_theme: true } : c));
  return { views: views.map((v) => ({ ...v, ...(v.cards && { cards: themed(v.cards) }), ...(v.sections && { sections: v.sections.map((s) => ({ ...s, cards: themed(s.cards) })) }) })) };
}

const tag = 'll-strategy-dashboard-at-home';
// HA 2026.5+ lists it under Settings → Dashboards → Add dashboard.
const listed = window as Window & { customStrategies?: { type: string; strategyType: string; name?: string; description?: string; documentationURL?: string }[] };
listed.customStrategies ??= [];
if (!listed.customStrategies.some((s) => s.type === 'at-home' && s.strategyType === 'dashboard')) {
  listed.customStrategies.push({ type: 'at-home', strategyType: 'dashboard', name: 'At Home', description: 'HAD’s Overview, Rooms and pages, built from your home', documentationURL: 'https://github.com/SamerBerjawi/at-home-cards' });
}
if (!customElements.get(tag)) {
  customElements.define(tag, class extends HTMLElement {
    // HA's dashboard editor (Edit dashboard) shows this form instead of YAML.
    static async getConfigElement() {
      await import('./strategy-editor');
      return document.createElement('at-home-strategy-editor');
    }
    static async generate(config: Options | undefined, hass: StrategyHass) {
      // The Health and Mobility finders load only here, to keep them out of the cards' startup bundle.
      const states = (hass.states ?? {}) as never;
      const [prefs, health, mobility, system, network] = await Promise.all([
        hass.callWS?.<EnergyPrefs>({ type: 'energy/get_prefs' }).catch(() => null),
        import('../../../src/pro/lib/health/live').then((m) => !!m.healthSensors((hass.states ?? {}) as never)).catch(() => false),
        import('../../../src/pro/lib/mobility/adapters').then((m) => m.buildMobilityHome({
          states: (hass.states ?? {}) as never, registry: Object.values(hass.entities ?? {}) as never, devices: Object.values(hass.devices ?? {}) as never, zones: [], now: Date.now(),
        }).home.vehicles.length > 0).catch(() => false),
        Promise.all([import('../../../src/pro/hooks/useSystemHost'), import('../../../src/pro/lib/system/nas')])
          .then(([host, nas]) => Object.values(host.hostParts(states)).some(Boolean) || !!nas.readNas(states)).catch(() => false),
        import('../../../src/pro/lib/network/network').then((m) => !!(m.readRouter(states) || m.readAdGuard(states) || m.readSpeedTest(states))).catch(() => false),
      ]);
      return generateDashboard(hass, { energy: !!(prefs?.energy_sources?.length || prefs?.device_consumption?.length), health, mobility, system, network }, config ?? {});
    }
  });
}
