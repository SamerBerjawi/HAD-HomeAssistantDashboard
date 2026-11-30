/**
 * Dashboard strategy `custom:at-home`: an Overview of the cards this house can use, a Rooms view
 * with one section per floor, and a subview per area holding its room page, so opening a room is
 * a real HA navigation instead of a dialog. Energy (when HA's Energy is set up), Security, Media, Mobility, Health, Vacuums, System and Network get a panel view
 * with their whole page when the house has one. Option `hide_views: [paths]` leaves views out, as HAD's
 * "Pages in the menu" setting did (the Overview always stays); `ha_theme: true` gives every card HA's theme colour.
 */
import { MOTION_CLASSES, OPENING_CLASSES, SAFETY_CLASSES } from '../../../src/pro/areas/ha/haTileModels';
import { DEFAULT_OVERVIEW_SECTION_ORDER, OVERVIEW_SECTION_LABELS, type OverviewSectionId } from '../../../src/pro/lib/overviewSections';

type Area = { area_id: string; name: string; floor_id?: string | null };
type Floor = { floor_id: string; name: string; level?: number | null };
type State = { entity_id: string; attributes: { device_class?: string } };
type StrategyHass = {
  areas?: Record<string, Area>; floors?: Record<string, Floor>; states?: Record<string, State>;
  entities?: Record<string, { hidden?: boolean; entity_category?: string | null }>;
  devices?: Record<string, unknown>;
  callWS?: <T>(message: Record<string, unknown>) => Promise<T>;
};
/** What `generate` found with HAD's own finders: HA Energy set up, a phone with health sensors, a vehicle, a car, host or NAS sensors, a router, AdGuard or speed test. */
export type Found = { energy?: boolean; health?: boolean; mobility?: boolean; car?: boolean; system?: boolean; network?: boolean };
type EnergyPrefs = { energy_sources?: unknown[]; device_consumption?: unknown[] };

const domain = (...domains: string[]) => (s: State) => domains.includes(s.entity_id.split('.')[0]);
const sensor = (classes: Set<string>) => (s: State) => s.entity_id.startsWith('binary_sensor.') && classes.has(s.attributes.device_class ?? '');

// Overview cards in HAD's section order, with what makes one useful. Energy cards depend on HA's Energy setup.
// shortcut: motion/safety/openings match by device class only, while the widgets also match by name; fine until a user misses one.
const OVERVIEW: [card: string, section: OverviewSectionId, uses: (s: State) => boolean][] = [
  ['weather', 'climate', domain('weather')], ['thermostat', 'climate', domain('climate')], ['fans', 'climate', domain('fan')],
  ['people', 'people', domain('person')],
  ['lighting', 'lights', domain('light')], ['scenes', 'lights', domain('scene')],
  ['switches', 'switches', domain('switch')],
  ['alarm', 'security', domain('alarm_control_panel')], ['locks', 'security', domain('lock')],
  ['motion', 'security', sensor(MOTION_CLASSES)], ['safety', 'security', sensor(SAFETY_CLASSES)],
  ['cameras', 'cameras', domain('camera')], ['openings', 'openings', sensor(OPENING_CLASSES)],
  ['media', 'media', domain('media_player')], ['vacuums', 'vacuums', domain('vacuum')],
];

const usable = (hass: StrategyHass) => Object.values(hass.states ?? {}).filter((s) => !hass.entities?.[s.entity_id]?.hidden && !hass.entities?.[s.entity_id]?.entity_category);

const ENERGY: [string, OverviewSectionId, unknown][] = [['energy-now', 'energy', null], ['energy-today', 'energy', null]];
const CAR: [string, OverviewSectionId, unknown][] = [['car', 'people', null]];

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

function overviewSections(states: State[], areas: Area[], found: Found) {
  const cards = [...OVERVIEW.filter(([, , uses]) => states.some(uses)), ...(found.car ? CAR : []), ...(found.energy ? ENERGY : [])];
  return DEFAULT_OVERVIEW_SECTION_ORDER.map((id) => {
    const members = id === 'rooms'
      ? (areas.length ? [{ type: 'custom:at-home-areas-card', room_navigation: 'subview' }] : [])
      : cards.filter(([, section]) => section === id).map(([card]) => ({ type: `custom:at-home-${card}-card` }));
    return { type: 'grid', cards: [{ type: 'heading', heading: OVERVIEW_SECTION_LABELS[id] }, ...members] };
  }).filter((s) => s.cards.length > 1);
}

type Card = { type: string; [key: string]: unknown };
type View = { path: string; cards?: Card[]; sections?: { type: string; cards: Card[] }[]; [key: string]: unknown };

/** The strategy's own options, from the dashboard config (`strategy: {type: custom:at-home, ...}`). */
export type Options = { hide_views?: unknown; ha_theme?: unknown };

export function generateDashboard(hass: StrategyHass, found: Found = {}, options: Options = {}) {
  const hidden = new Set(Array.isArray(options.hide_views) ? options.hide_views.filter((v) => v !== 'home') : []);
  const areas = Object.values(hass.areas ?? {}).sort((a, b) => a.name.localeCompare(b.name));
  const floors = Object.values(hass.floors ?? {}).sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name));
  const room = (area: Area) => ({ type: 'custom:at-home-room-card', area: area.area_id, room_navigation: 'subview' });
  const section = (heading: string, members: Area[]) => ({ type: 'grid', cards: [{ type: 'heading', heading }, ...members.map(room)] });
  const known = new Set(floors.map((f) => f.floor_id));
  const sections = floors.map((f) => section(f.name, areas.filter((a) => a.floor_id === f.floor_id)));
  const loose = areas.filter((a) => !a.floor_id || !known.has(a.floor_id));
  if (loose.length) sections.push(section(floors.length ? 'Other areas' : 'Rooms', loose));
  const states = usable(hass);
  const views: View[] = [
      { title: 'Overview', path: 'home', icon: 'mdi:home', type: 'sections', max_columns: 4, sections: overviewSections(states, areas, found) },
      ...(hidden.has('rooms') ? [] : [{ title: 'Rooms', path: 'rooms', icon: 'mdi:floor-plan', type: 'sections', max_columns: 4, sections: sections.filter((s) => s.cards.length > 1) }]),
      ...PAGES.filter((p) => !hidden.has(p.path) && p.uses(states, found)).map(({ title, path, icon }) => ({ title, path, icon, type: 'panel', cards: [{ type: `custom:at-home-${path}-page-card` }] })),
      ...areas.map((area) => ({
        title: area.name, path: 'room-' + area.area_id, subview: true, type: 'panel',
        cards: [{ type: 'custom:at-home-room-page-card', area: area.area_id, room_navigation: 'subview' }],
      })),
  ];
  if (options.ha_theme !== true) return { views };
  const themed = (cards: Card[]) => cards.map((c) => (c.type.startsWith('custom:at-home-') ? { ...c, ha_theme: true } : c));
  return { views: views.map((v) => ({ ...v, ...(v.cards && { cards: themed(v.cards) }), ...(v.sections && { sections: v.sections.map((s) => ({ ...s, cards: themed(s.cards) })) }) })) };
}

const tag = 'll-strategy-dashboard-at-home';
if (!customElements.get(tag)) {
  customElements.define(tag, class extends HTMLElement {
    static async generate(config: Options | undefined, hass: StrategyHass) {
      // The Health and Mobility finders load only here, to keep them out of the cards' startup bundle.
      const states = (hass.states ?? {}) as never;
      const [prefs, health, mobility, car, system, network] = await Promise.all([
        hass.callWS?.<EnergyPrefs>({ type: 'energy/get_prefs' }).catch(() => null),
        import('../../../src/pro/lib/health/live').then((m) => !!m.healthSensors((hass.states ?? {}) as never)).catch(() => false),
        import('../../../src/pro/lib/mobility/adapters').then((m) => m.buildMobilityHome({
          states: (hass.states ?? {}) as never, registry: Object.values(hass.entities ?? {}) as never, devices: Object.values(hass.devices ?? {}) as never, zones: [], now: Date.now(),
        }).home.vehicles.length > 0).catch(() => false),
        // The Car card's own finder, so the card is added exactly when it would show a car.
        import('../../../src/pro/lib/carModelSelector').then((m) => m.createCarModelSelector()({ states: hass.states ?? {}, resolvedZones: [] }, { isDemo: false }).hasCar).catch(() => false),
        Promise.all([import('../../../src/pro/hooks/useSystemHost'), import('../../../src/pro/lib/system/nas')])
          .then(([host, nas]) => Object.values(host.hostParts(states)).some(Boolean) || !!nas.readNas(states)).catch(() => false),
        import('../../../src/pro/lib/network/network').then((m) => !!(m.readRouter(states) || m.readAdGuard(states) || m.readSpeedTest(states))).catch(() => false),
      ]);
      return generateDashboard(hass, { energy: !!(prefs?.energy_sources?.length || prefs?.device_consumption?.length), health, mobility, car, system, network }, config ?? {});
    }
  });
}
