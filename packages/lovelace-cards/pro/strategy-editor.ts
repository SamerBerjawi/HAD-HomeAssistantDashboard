/**
 * The at-home dashboard's form in HA's dashboard editor (Edit dashboard): which pages, Overview
 * sections and Overview cards show, their order, and the HA theme colour. HA's own ha-form and its
 * reorderable multi-select, so it looks and works like HA's built-in dashboards; it saves the
 * strategy options `generateDashboard` reads.
 */
import { CARD_CHOICES, SECTION_CHOICES, VIEW_CHOICES, ordered, strings, type Choice, type Options } from './strategy';

type Config = Options & { type: string; [key: string]: unknown };
type Data = { pages: string[]; sections: string[]; cards: string[]; ha_theme: boolean };

/** The ticked choices in order, as the multi-select shows them. */
const shown = (choices: Choice[], hide: unknown, order: unknown) => ordered(choices, (c) => c.value, strings(order)).map((c) => c.value).filter((v) => !strings(hide).includes(v));

/** Back to options: what isn't ticked is hidden; the order is saved only when it isn't the default. */
export function toOptions(config: Config, data: Data): Config {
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
  if (data.ha_theme) next.ha_theme = true; else delete next.ha_theme;
  return next;
}

const multi = (options: Choice[], reorder: boolean) => ({ select: { multiple: true, reorder, options } });
const SCHEMA = [
  { name: 'pages', selector: multi(VIEW_CHOICES, true) },
  { name: 'sections', selector: multi(SECTION_CHOICES, true) },
  { name: 'cards', selector: multi(CARD_CHOICES, false) },
  { name: 'ha_theme', selector: { boolean: {} } },
];
const LABELS: Record<string, string> = { pages: 'Pages', sections: 'Overview sections', cards: 'Overview cards', ha_theme: 'Use my Home Assistant theme colour' };
const HELP: Record<string, string> = {
  pages: 'Drag to reorder. A page shows only when your home has what it needs. The Overview is always first.',
  sections: 'Drag to reorder the Overview’s sections.',
  cards: 'A card shows only when your home has what it needs.',
  ha_theme: 'Every card takes your HA theme’s primary colour instead of HAD’s page colours.',
};

const tag = 'at-home-strategy-editor';
if (!customElements.get(tag)) {
  customElements.define(tag, class extends HTMLElement {
    private config: Config = { type: 'custom:at-home' };
    private readonly form = document.createElement('ha-form') as HTMLElement & { hass?: unknown; data?: Data; schema?: unknown[]; computeLabel?: (f: { name: string }) => string; computeHelper?: (f: { name: string }) => string };

    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).append(this.form);
      this.form.schema = SCHEMA;
      this.form.computeLabel = (f) => LABELS[f.name] ?? f.name;
      this.form.computeHelper = (f) => HELP[f.name] ?? '';
      this.form.addEventListener('value-changed', (event) => {
        event.stopPropagation();
        this.config = toOptions(this.config, (event as CustomEvent<{ value: Data }>).detail.value);
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this.config }, bubbles: true, composed: true }));
      });
    }
    set hass(hass: unknown) { this.form.hass = hass; }
    setConfig(config: Config) {
      this.config = config;
      this.form.data = {
        pages: shown(VIEW_CHOICES, config.hide_views, config.view_order),
        sections: shown(SECTION_CHOICES, config.hide_sections, config.section_order),
        cards: shown(CARD_CHOICES, config.hide_cards, null),
        ha_theme: config.ha_theme === true,
      };
    }
  });
}
