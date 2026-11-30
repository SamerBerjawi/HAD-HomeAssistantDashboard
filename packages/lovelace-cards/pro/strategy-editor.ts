/**
 * The at-home dashboard's form in HA's dashboard editor (Edit dashboard): which pages, Overview
 * sections and Overview cards show, their order, card sizes, room tiles (look, size, which rooms
 * and their order), and the HA theme colour. HA's own ha-form and its
 * reorderable multi-select, so it looks and works like HA's built-in dashboards; it saves the
 * strategy options `generateDashboard` reads.
 */
import { CARD_CHOICES, SECTION_CHOICES, SIZE_CHOICES, TILE_SIZES, VIEW_CHOICES, ordered, strings, type Choice, type Options } from './strategy';
import { SIZES, roomDefaults, roomLabels } from '../widget-editor';

type Config = Options & { type: string; [key: string]: unknown };
type Data = { pages: string[]; sections: string[]; cards: string[]; ha_theme: boolean; rooms?: string[]; room_size?: string; [key: string]: unknown };
const SIZE = 'size:';
const DEFAULT = 'default';
const record = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** The ticked choices in order, as the multi-select shows them. */
const shown = (choices: Choice[], hide: unknown, order: unknown) => ordered(choices, (c) => c.value, strings(order)).map((c) => c.value).filter((v) => !strings(hide).includes(v));

/** Back to options: what isn't ticked is hidden; the order is saved only when it isn't the default. */
export function toOptions(config: Config, data: Data, rooms: Choice[] = []): Config {
  const next: Config = { ...config };
  const set = (hideKey: keyof Options, orderKey: keyof Options | null, choices: Choice[], picked: string[]) => {
    const hide = choices.map((c) => c.value).filter((v) => !picked.includes(v));
    if (hide.length) next[hideKey] = hide; else delete next[hideKey];
    if (!orderKey) return;
    const byDefault = choices.map((c) => c.value).filter((v) => picked.includes(v));
    if (picked.join() !== byDefault.join()) next[orderKey] = picked; else delete next[orderKey];
  };
  set('hide_views', 'view_order', VIEW_CHOICES, data.pages ?? []);
  set('hide_sections', 'section_order', SECTION_CHOICES, data.sections ?? []);
  set('hide_cards', null, CARD_CHOICES, data.cards ?? []);
  if (rooms.length) set('hide_rooms', 'room_order', rooms, data.rooms ?? []);
  const keep = (key: keyof Options, value: Record<string, unknown>) => { if (Object.keys(value).length) next[key] = value; else delete next[key]; };
  keep('card_sizes', Object.fromEntries(SIZE_CHOICES.map((c) => [c.value, data[SIZE + c.value]]).filter(([, v]) => typeof v === 'string' && v !== DEFAULT)));
  keep('room_options', Object.fromEntries(Object.keys(roomDefaults).filter((k) => k in data && data[k] !== roomDefaults[k]).map((k) => [k, data[k]])));
  if (data.room_size && data.room_size !== DEFAULT) next.room_size = data.room_size; else delete next.room_size;
  if (data.ha_theme) next.ha_theme = true; else delete next.ha_theme;
  return next;
}

const multi = (options: Choice[], reorder: boolean) => ({ select: { multiple: true, reorder, options } });
const sizeLabel = (size: string) => (TILE_SIZES[size] ? `Tile ${size.replace('x', ' × ')}` : size === '2x0.5' ? 'Strip 2 × ½' : size.replace('x', ' × '));
/** Size dropdown choices: Default, HA's tile sizes, then the sizes the card itself offers (it says so in its static `sizes`). */
function sizeSelect(card: string) {
  const own = (customElements.get(`at-home-${card}-card`) as unknown as { sizes?: string[] } | undefined)?.sizes ?? SIZES.filter((s) => s !== '2x0.5');
  return { select: { mode: 'dropdown', options: [DEFAULT, ...Object.keys(TILE_SIZES), ...own].map((value) => ({ value, label: value === DEFAULT ? 'Default' : sizeLabel(value) })) } };
}
const schema = (rooms: Choice[]) => [
  { name: 'pages', selector: multi(VIEW_CHOICES, true) },
  { name: 'sections', selector: multi(SECTION_CHOICES, true) },
  { name: 'cards', selector: multi(CARD_CHOICES, false) },
  { type: 'expandable', name: '', flatten: true, title: 'Card sizes', schema: SIZE_CHOICES.map((c) => ({ name: SIZE + c.value, selector: sizeSelect(c.value) })) },
  { type: 'expandable', name: '', flatten: true, title: 'Room tiles', schema: [
    ...(rooms.length ? [{ name: 'rooms', selector: multi(rooms, true) }] : []),
    { name: 'room_size', selector: sizeSelect('room') },
    { name: 'metric', selector: { select: { options: [{ value: 'temperature', label: 'Temperature' }, { value: 'humidity', label: 'Humidity' }] } } },
    ...Object.keys(roomDefaults).filter((k) => k !== 'metric').map((name) => ({ name, selector: { boolean: {} } })),
  ] },
  { name: 'ha_theme', selector: { boolean: {} } },
];
const LABELS: Record<string, string> = { ...roomLabels, pages: 'Pages', sections: 'Overview sections', cards: 'Overview cards', rooms: 'Rooms', room_size: 'Room tile size', ha_theme: 'Use my Home Assistant theme colour' };
const HELP: Record<string, string> = {
  pages: 'Drag to reorder. A page shows only when your home has what it needs. The Overview is always first.',
  sections: 'Drag to reorder the Overview’s sections.',
  cards: 'A card shows only when your home has what it needs.',
  rooms: 'Drag to reorder the Rooms view; remove a room to hide its tile. Its own view stays.',
  room_size: 'Every room tile on the Rooms view.',
  ha_theme: 'Every card takes your HA theme’s primary colour instead of HAD’s page colours.',
};

const tag = 'at-home-strategy-editor';
if (!customElements.get(tag)) {
  customElements.define(tag, class extends HTMLElement {
    private config: Config = { type: 'custom:at-home' };
    private rooms: Choice[] = [];
    private readonly form = document.createElement('ha-form') as HTMLElement & { hass?: unknown; data?: Data; schema?: unknown[]; computeLabel?: (f: { name: string }) => string; computeHelper?: (f: { name: string }) => string };

    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).append(this.form);
      this.form.schema = schema([]);
      this.form.computeLabel = (f) => (f.name.startsWith(SIZE) ? SIZE_CHOICES.find((c) => SIZE + c.value === f.name)?.label : LABELS[f.name]) ?? f.name;
      this.form.computeHelper = (f) => HELP[f.name] ?? '';
      this.form.addEventListener('value-changed', (event) => {
        event.stopPropagation();
        this.config = toOptions(this.config, (event as CustomEvent<{ value: Data }>).detail.value, this.rooms);
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this.config }, bubbles: true, composed: true }));
      });
    }
    set hass(hass: { areas?: Record<string, { area_id: string; name: string }> }) {
      this.form.hass = hass;
      const rooms = Object.values(hass.areas ?? {}).sort((a, b) => a.name.localeCompare(b.name)).map((a) => ({ value: a.area_id, label: a.name }));
      if (rooms.map((r) => r.value + r.label).join() === this.rooms.map((r) => r.value + r.label).join()) return;
      this.rooms = rooms;
      this.form.schema = schema(rooms);
      this.setConfig(this.config);
    }
    setConfig(config: Config) {
      this.config = config;
      const sizes = record(config.card_sizes);
      this.form.data = {
        pages: shown(VIEW_CHOICES, config.hide_views, config.view_order),
        sections: shown(SECTION_CHOICES, config.hide_sections, config.section_order),
        cards: shown(CARD_CHOICES, config.hide_cards, null),
        ...Object.fromEntries(SIZE_CHOICES.map((c) => [SIZE + c.value, typeof sizes[c.value] === 'string' ? sizes[c.value] : DEFAULT])),
        rooms: shown(this.rooms, config.hide_rooms, config.room_order),
        room_size: typeof config.room_size === 'string' ? config.room_size : DEFAULT,
        ...roomDefaults, ...record(config.room_options),
        ha_theme: config.ha_theme === true,
      };
    }
  });
}
