/**
 * The at-home dashboard's form in HA's dashboard editor (Edit dashboard): which pages show and
 * their order, and the HA theme colour. The Overview, Rooms and every page have their own
 * Customize button. HA's own ha-form and its reorderable multi-select, so it looks and works like
 * HA's built-in dashboards; it saves the strategy options `generateDashboard` reads.
 */
import { VIEW_CHOICES, ordered, strings, type Choice, type Options } from './strategy';

type Config = Options & { type: string; [key: string]: unknown };
type Data = { pages: string[]; ha_theme: boolean; [key: string]: unknown };

/** The ticked choices in order, as the multi-select shows them. */
const shown = (choices: Choice[], hide: unknown, order: unknown) => ordered(choices, (c) => c.value, strings(order)).map((c) => c.value).filter((v) => !strings(hide).includes(v));

/** Back to options: what isn't ticked is hidden; the order is saved only when it isn't the default. */
export function toOptions(config: Config, data: Data): Config {
  const next: Config = { ...config };
  const hide = VIEW_CHOICES.map((c) => c.value).filter((v) => !(data.pages ?? []).includes(v));
  if (hide.length) next.hide_views = hide; else delete next.hide_views;
  const byDefault = VIEW_CHOICES.map((c) => c.value).filter((v) => (data.pages ?? []).includes(v));
  if ((data.pages ?? []).join() !== byDefault.join()) next.view_order = data.pages ?? []; else delete next.view_order;
  if (data.ha_theme) next.ha_theme = true; else delete next.ha_theme;
  return next;
}

const schema = [
  { name: 'pages', selector: { select: { multiple: true, reorder: true, options: VIEW_CHOICES } } },
  { name: 'ha_theme', selector: { boolean: {} } },
];
const LABELS: Record<string, string> = { pages: 'Pages', ha_theme: 'Use my Home Assistant theme colour' };
const HELP: Record<string, string> = {
  pages: 'Drag to reorder. A page shows only when your home has what it needs. The Overview is always first. To arrange a page’s cards, open it and select Customize.',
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
      this.form.schema = schema;
      this.form.computeLabel = (f) => LABELS[f.name] ?? f.name;
      this.form.computeHelper = (f) => HELP[f.name] ?? '';
      this.form.addEventListener('value-changed', (event) => {
        event.stopPropagation();
        this.config = toOptions(this.config, (event as CustomEvent<{ value: Data }>).detail.value);
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this.config }, bubbles: true, composed: true }));
      });
    }
    set hass(hass: unknown) {
      this.form.hass = hass;
    }
    setConfig(config: Config) {
      this.config = config;
      this.form.data = {
        pages: shown(VIEW_CHOICES, config.hide_views, config.view_order),
        ha_theme: config.ha_theme === true,
      };
    }
  });
}
