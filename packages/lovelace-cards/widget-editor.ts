import { OPENING_CLASSES } from '../../src/pro/areas/ha/haTileModels';
import { DEFAULT_ROOMS_PREFS, ROOMS_TOGGLES } from '../../src/pro/pages/rooms/shared';

// Widgets that find their own entities (HA Energy, the car's sensors): nothing to pick.
const NO_ENTITIES = ['energy', 'car', 'attention'];
export const roomToggles = ROOMS_TOGGLES.filter(option => option.group !== 'page');
export const roomLabels: Record<string, string> = {
  metric: 'Primary reading', room_options: 'Room appearance and controls',
  showStates: 'Show status dot and activity details', showReading: 'Show primary reading or state', showCounts: 'Show lights and device counts',
  ...Object.fromEntries(roomToggles.map(option => [option.key, option.group === 'actions' ? option.label + ' quick action' : option.label])),
};
export const roomDefaults: Record<string, unknown> = {
  metric: DEFAULT_ROOMS_PREFS.metric, showStates: true, showReading: true, showCounts: true,
  ...Object.fromEntries(roomToggles.map(({key}) => [key, DEFAULT_ROOMS_PREFS[key]])),
};
// One column in the default Sections picker spans three underlying grid columns.
const presets = {
  '2x0.5': { columns: 12, rows: 2 },
  '1x1': { columns: 6, rows: 3 },
  '2x1': { columns: 12, rows: 3 },
  '1x2': { columns: 6, rows: 6 },
  '2x2': { columns: 12, rows: 6 },
} as const;

export type Size = keyof typeof presets;
export const SIZES = Object.keys(presets) as Size[];
type Hass = { states: Record<string, { attributes: Record<string, unknown> }> };
const STREAM = 'stream:';
/** The card's `webrtc` map with each camera's `url` from the form; other WebRTC Camera options a camera has stay. */
export function streams(current: unknown, cameras: string[], value: Record<string, unknown>) {
  const next = { ...(current as Record<string, Record<string, unknown>> | undefined) };
  for (const e of cameras) {
    const url = typeof value[STREAM + e] === 'string' ? (value[STREAM + e] as string).trim() : '';
    const { url: _old, ...rest } = next[e] ?? {};
    next[e] = url ? { ...rest, url } : rest;
    if (!Object.keys(next[e]).length) delete next[e];
  }
  return Object.keys(next).length ? next : undefined;
}
type EditorConfig = { size?: Size; grid_options?: Record<string, unknown>; [key: string]: unknown };

export function applySize(card: HTMLElement, size?: string) {
  if (size && !Object.hasOwn(presets, size)) throw Error('Choose a supported tile size.');
  if (size) {
    card.dataset.preset = size;

  } else {
    delete card.dataset.preset;

  }
}

// Every card can shrink to 3 columns by 1 row in HA's Layout tab.
export function grid(size?: string) {
  return { ...presets[(size ?? '1x1') as Size], min_columns: 3, min_rows: 1 };
}

export function widgetEditor(label: string, domains: string[], id = label.toLowerCase(), designs: { id: string; name: string }[] = [], defaultSize: Size = '1x1', allowedSizes?: readonly Size[]) {
  const singleEntity = id.endsWith('-entity');
  const tag = 'at-home-' + id + '-editor';
  const ACTIONS = ['tap_action', 'hold_action', 'double_tap_action'];
  const ACTION_LABELS: Record<string, string> = { tap_action: 'Tap behaviour', hold_action: 'Hold behaviour', double_tap_action: 'Double tap behaviour' };
  if (!customElements.get(tag)) {
    customElements.define(tag, class extends HTMLElement {
      private config: EditorConfig = {};
      private readonly form = document.createElement('ha-form') as HTMLElement & {
        hass?: Hass; data?: EditorConfig; schema?: unknown[]; computeLabel?: (field: {name: string}) => string; computeHelper?: (field: {name: string}) => string;
      };
      private base: unknown[] = [];
      private cameras: string[] = [];
      private readonly buttons = new Map<Size, HTMLButtonElement>();

      constructor() {
        super();
        const root = this.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = 'fieldset{border:0;margin:16px 0;padding:0;display:flex;gap:8px;flex-wrap:wrap}legend{margin-bottom:8px}button{background:transparent;color:inherit;border:1px solid var(--divider-color,#888);border-radius:8px;padding:9px 12px;cursor:pointer}button[aria-pressed=true]{color:var(--primary-color);border-color:currentColor}';
        this.base = [
          { name: 'title', selector: { text: {} } },
          ...(singleEntity && ['light-entity','fan-entity','switch-entity','scene-entity','cover-entity'].includes(id) ? [{name:'confirm_action',selector:{boolean:{}}}] : []),
          ...(id === 'switch-entity' ? [{name:'display_role',selector:{select:{options:['auto','switch','plug','helper','light']}}}] : []),
          ...(designs.length > 1 ? [{name:'design', selector:{select:{options:designs.map(d=>({value:d.id,label:d.name}))}}}] : []),
          ...((id.endsWith('-page') && id !== 'room-page') || NO_ENTITIES.includes(domains[0]) ? [] : [singleEntity ? {name:'entity', selector:{entity:{filter:[{domain:domains, ...(id === 'opening-entity' ? {device_class:[...OPENING_CLASSES]} : {})}]}}} : id === 'room' || id === 'room-page' ? {name:'area', selector:{area:{}}} : domains[0] === 'area' ? { name: 'areas', selector: { area: { multiple: true } } } : { name: 'entities', selector: { entity: { filter: [{ domain: domains }], multiple: true } } }]),
          ...(id === 'areas' || id === 'room' || id === 'room-page' || id === 'rooms-page' ? [{name:'room_navigation', selector:{select:{mode:'dropdown', options:[{value:'dialog',label:'In a pop-up'},{value:'subview',label:'On the room’s own view'}]}}}] : []),
          // The car finder matches sensor names; picking the device makes it exact.
          ...(id === 'car' ? [{name:'device', selector:{device:{}}}] : []),
          {name:'ha_theme', selector:{boolean:{}}},
          // HA's own action picker, as on its Tile card. Empty: the tile's own behaviour.
          ...(singleEntity ? [{type:'expandable', name:'', flatten:true, title:'Interactions', schema: ACTIONS.map(name => ({name, selector:{ui_action:{}}}))}] : []),
          ...(id === 'room' ? [
              {name:'metric', selector:{select:{options:[{value:'temperature',label:'Temperature'},{value:'humidity',label:'Humidity'}]}}},
              ...['showReading', 'showStates', 'showCounts', ...roomToggles.map(option => option.key)].map(name => ({name, selector:{boolean:{}}})),
          ] : []),
        ];
        this.form.computeHelper = field => field.name === 'device' ? 'Empty: HAD finds the car by its sensor names. Pick the car’s device if it finds the wrong one.' : field.name === 'room_navigation' ? 'The room’s own view is the subview the At Home dashboard makes for every room (path room-<area id>).' : field.name.startsWith(STREAM) ? 'A go2rtc stream name or camera URL for the WebRTC Camera card. Empty: the camera’s own stream.' : '';
        this.form.computeLabel = field => field.name.startsWith(STREAM) ? String(this.form.hass?.states[field.name.slice(STREAM.length)]?.attributes.friendly_name ?? field.name.slice(STREAM.length)) : field.name === 'room_navigation' ? 'Open rooms' : roomLabels[field.name] ?? (field.name === 'ha_theme' ? 'Use my Home Assistant theme colour' : field.name === 'device' ? 'Car (optional)' : ACTION_LABELS[field.name] ?? ( field.name === 'display_role' ? 'Display as' : field.name === 'confirm_action' ? (id === 'cover-entity' ? 'Confirm cover commands' : 'Confirm power and run actions') : field.name === 'entity' ? 'Entity' : field.name === 'area' ? 'Room' : field.name === 'design' ? 'Design' : field.name === 'areas' ? 'Rooms (optional)' : field.name === 'entities' ? label + ' entities (optional)' : 'Title'));
        this.form.addEventListener('value-changed', event => {
          const value = (event as CustomEvent).detail.value;
          const { title, entity, confirm_action, display_role, entities, area, areas, design, ha_theme, room_navigation, device } = value;
          this.save({ ...this.config, title, ha_theme: ha_theme || undefined, ...(id === 'car' ? {device: device || undefined} : {}), ...(this.cameras.length ? {webrtc: streams(this.config.webrtc, this.cameras, value)} : {}), ...(this.base.some(f => (f as {name?: string}).name === 'room_navigation') ? {room_navigation: room_navigation === 'subview' ? 'subview' : undefined} : {}), ...(designs.length > 1 ? {design} : {}), ...(singleEntity ? {entity, confirm_action, ...Object.fromEntries(ACTIONS.map(name => [name, value[name] || undefined])), ...(id === 'switch-entity' ? {display_role} : {})} : id === 'room' ? { area, room_options: Object.fromEntries(Object.keys(roomDefaults).map(key => [key, (event as CustomEvent).detail.value[key]])) } : id === 'room-page' ? { area } : id.endsWith('-page') || NO_ENTITIES.includes(domains[0]) ? {} : domains[0] === 'area' ? { areas } : { entities }) });
        });
        const sizes = document.createElement('fieldset');
        const legend = document.createElement('legend');
        legend.textContent = 'Tile size';
        sizes.append(legend);
        for (const size of Object.keys(presets) as Size[]) {
          if (allowedSizes && !allowedSizes.includes(size)) continue;
          if (size === '2x0.5' && id !== 'room' && !singleEntity) continue;
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = size.replace('x', ' × ');
          button.onclick = () => {
            const config = { ...this.config, size };
            const options = { ...config.grid_options };
            delete options.columns;
            delete options.rows;
            if (Object.keys(options).length) config.grid_options = options;
            else delete config.grid_options;
            this.save(config);
          };
          this.buttons.set(size, button);
          sizes.append(button);
        }
        root.append(style, this.form, ...(this.buttons.size ? [sizes] : []));
      }
      set hass(hass: Hass) { this.form.hass = hass; this.refresh(); }
      // The stream fields depend on the cameras: the card's own, else every camera in HA.
      private refresh() {
        const states = this.form.hass?.states ?? {};
        const picked = singleEntity ? [this.config.entity] : (this.config.entities as string[] | undefined)?.length ? this.config.entities as string[] : Object.keys(states).filter(e => e.startsWith('camera.'));
        const cameras = domains[0] === 'camera' && customElements.get('webrtc-camera') ? picked.filter((e): e is string => typeof e === 'string' && e.startsWith('camera.')) : [];
        if (this.form.schema && cameras.join() === this.cameras.join()) return;
        this.cameras = cameras;
        this.form.schema = [...this.base, ...(cameras.length ? [{type:'expandable', name:'', flatten:true, title:'Camera streams (WebRTC Camera)', schema: cameras.map(e => ({name: STREAM + e, selector:{text:{}}}))}] : [])];
      }
      setConfig(config: EditorConfig) {
        this.config = config;
        this.refresh();
        const webrtc = (config.webrtc ?? {}) as Record<string, {url?: unknown}>;
        const urls = Object.fromEntries(this.cameras.map(e => [STREAM + e, typeof webrtc[e]?.url === 'string' ? webrtc[e].url : '']));
        this.form.data = {...(id === 'room' ? {...roomDefaults, ...config, ...(config.room_options as object)} : config), room_navigation: config.room_navigation ?? 'dialog', ...urls};
        const selectedSize = config.size && this.buttons.has(config.size) ? config.size : defaultSize;
        for (const [size, button] of this.buttons) button.setAttribute('aria-pressed', String(selectedSize === size));
      }
      private save(config: EditorConfig) {
        this.setConfig(config);
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
      }
    });
  }
  return document.createElement(tag);
}
