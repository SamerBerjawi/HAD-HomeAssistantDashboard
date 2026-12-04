/**
 * Global setup for the HA smoke test: onboards a fresh test Home Assistant (or signs in again),
 * registers the card module and saves a dashboard with one section per At Home card.
 * Writes test-results/ha-auth.json (Playwright storage state) and test-results/ha-dashboard.json.
 */
import fs from 'node:fs';
import { HA_URL } from '../../playwright.ha.config';

// Throwaway credentials for the disposable test instance only.
const USER = process.env.HA_TEST_USER || 'athome';
const PASSWORD = process.env.HA_TEST_PASSWORD || 'athome-smoke-test';
const CLIENT_ID = HA_URL + '/';
export const DASHBOARD = 'at-home-test';
export const STRATEGY_DASHBOARD = 'at-home-rooms';
export const RESOURCE = '/local/at-home-cards/at-home-cards.js';

// Every card the bundle registers, with the entity domain an entity card needs (null: a widget, configured by its domain).
export const CARDS: Record<string, string | null> = {
  'camera-entity': 'camera', 'opening-entity': 'binary_sensor', 'media-player-entity': 'media_player', 'vacuum-entity': 'vacuum',
  'climate-entity': 'climate', 'cover-entity': 'cover', 'reading-entity': 'sensor', 'switch-entity': 'switch', 'scene-entity': 'scene',
  'light-entity': 'light', 'fan-entity': 'fan',
  people: null, car: null, lighting: null, switches: null, fans: null, scenes: null, areas: null, room: null, 'room-page': null, 'rooms-page': null, 'energy-now': null, 'energy-today': null, 'energy-flow': null, 'energy-page': null, 'overview-page': null, 'security-page': null, 'media-page': null, 'vacuums-page': null, 'mobility-page': null, 'health-page': null, 'system-page': null, 'network-page': null, openings: null,
  weather: null, thermostat: null, media: null, vacuums: null, cameras: null,
  alarm: null, locks: null, motion: null, safety: null,
  sensors: null, controls: null, calendar: null, todo: null, attention: null,
};

type Tokens = { access_token: string; refresh_token: string; expires_in: number; token_type: string };
type State = { entity_id: string; state: string; attributes: Record<string, unknown> };

async function post(path: string, body: unknown, token?: string) {
  const form = path === '/auth/token';
  const res = await fetch(HA_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: form ? new URLSearchParams(body as Record<string, string>) : JSON.stringify(body),
  });
  if (!res.ok) throw Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

async function waitForHA() {
  for (let i = 0; i < 180; i++) {
    try { if ((await fetch(HA_URL + '/manifest.json')).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw Error(`Home Assistant did not start at ${HA_URL}`);
}

async function signIn(): Promise<Tokens> {
  // HA drops the onboarding API once onboarding is complete.
  const onboarding = await fetch(HA_URL + '/api/onboarding');
  const steps: { step: string; done: boolean }[] = onboarding.status === 404 ? [{ step: 'user', done: true }] : await onboarding.json();
  let code: string;
  if (!steps.find((s) => s.step === 'user')?.done) {
    ({ auth_code: code } = await post('/api/onboarding/users', { client_id: CLIENT_ID, name: 'At Home test', username: USER, password: PASSWORD, language: 'en' }));
  } else {
    const flow = await post('/auth/login_flow', { client_id: CLIENT_ID, handler: ['homeassistant', null], redirect_uri: CLIENT_ID });
    const done = await post('/auth/login_flow/' + flow.flow_id, { client_id: CLIENT_ID, username: USER, password: PASSWORD });
    if (done.type !== 'create_entry') throw Error('Sign-in to the test instance failed: ' + JSON.stringify(done.errors ?? done));
    code = done.result;
  }
  const tokens: Tokens = await post('/auth/token', { grant_type: 'authorization_code', code, client_id: CLIENT_ID });
  for (const s of steps.filter((s) => !s.done && s.step !== 'user')) {
    await post('/api/onboarding/' + s.step, s.step === 'integration' ? { client_id: CLIENT_ID, redirect_uri: CLIENT_ID } : {}, tokens.access_token);
  }
  return tokens;
}

async function socket(token: string) {
  const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
  const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  let id = 0;
  await new Promise<void>((resolve, reject) => {
    ws.onmessage = (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
      else if (msg.type === 'auth_ok') resolve();
      else if (msg.type === 'auth_invalid') reject(Error('WebSocket auth failed'));
      else if (msg.type === 'result') {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.success) p?.resolve(msg.result);
        else p?.reject(Error(JSON.stringify(msg.error)));
      }
    };
    ws.onerror = () => reject(Error('WebSocket failed'));
  });
  const call = <T>(message: Record<string, unknown>) => new Promise<T>((resolve, reject) => {
    pending.set(++id, { resolve: resolve as (v: unknown) => void, reject });
    ws.send(JSON.stringify({ ...message, id }));
  });
  return { call, close: () => ws.close() };
}

function pickEntity(states: State[], domain: string) {
  const live = states.filter((s) => s.entity_id.startsWith(domain + '.') && s.state !== 'unavailable').sort((a, b) => a.entity_id.localeCompare(b.entity_id));
  if (domain === 'binary_sensor') return live.find((s) => ['door', 'window', 'garage_door', 'opening'].includes(String(s.attributes.device_class))) ?? live[0];
  if (domain === 'sensor') return live.find((s) => Number.isFinite(parseFloat(s.state)) && s.attributes.unit_of_measurement) ?? live[0];
  return live[0];
}

export default async function setup() {
  if (!fs.existsSync('build/at-home-cards/at-home-cards.js')) throw Error('Run npm run build:cards first');
  await waitForHA();
  const tokens = await signIn();
  const ha = await socket(tokens.access_token);
  try {
    const resources = await ha.call<{ url: string }[]>({ type: 'lovelace/resources' });
    if (!resources.some((r) => r.url === RESOURCE)) await ha.call({ type: 'lovelace/resources/create', res_type: 'module', url: RESOURCE });
    // HA answers before the demo platforms finish loading; wait for them.
    let states: State[] = [];
    for (let i = 0; i < 120 && !states.some((s) => s.entity_id.startsWith('light.')); i++) {
      if (i) await new Promise((r) => setTimeout(r, 1000));
      states = await ha.call<State[]>({ type: 'get_states' });
    }
    if (!states.some((s) => s.entity_id.startsWith('light.'))) throw Error('The demo integration did not load');
    // The demo has energy sensors but no Energy setup; a grid source (HA 2026.11 flat format, no flow_from/flow_to) gives the Energy cards and view data.
    const energySensor = states.find((s) => s.attributes.device_class === 'energy' && s.attributes.unit_of_measurement === 'kWh');
    const prefs = await ha.call({ type: 'energy/get_prefs' }).catch(() => null);
    if (!prefs && energySensor) {
      await ha.call({ type: 'energy/save_prefs', energy_sources: [{ type: 'grid', stat_energy_from: energySensor.entity_id, stat_energy_to: null, stat_cost: null, stat_compensation: null, entity_energy_price: null, number_energy_price: null, entity_energy_price_export: null, number_energy_price_export: null, cost_adjustment_day: 0 }] });
    }
    const areas = await ha.call<{ area_id: string }[]>({ type: 'config/area_registry/list' });
    const entities: Record<string, string | null> = {};
    const sections = Object.entries(CARDS).map(([id, domain]) => {
      const card: Record<string, unknown> = { type: `custom:at-home-${id}-card` };
      if (domain) card.entity = entities[id] = pickEntity(states, domain)?.entity_id ?? null;
      if (id.startsWith('room')) card.area = areas[0]?.area_id;
      return { type: 'grid', cards: [{ type: 'heading', heading: id }, card] };
    });
    const dashboards = await ha.call<{ url_path: string }[]>({ type: 'lovelace/dashboards/list' });
    for (const [url_path, title] of [[DASHBOARD, 'At Home test'], [STRATEGY_DASHBOARD, 'At Home rooms']]) {
      if (!dashboards.some((d) => d.url_path === url_path)) {
        await ha.call({ type: 'lovelace/dashboards/create', url_path, title, icon: 'mdi:home', mode: 'storage', show_in_sidebar: true, require_admin: false });
      }
    }
    await ha.call({ type: 'lovelace/config/save', url_path: STRATEGY_DASHBOARD, config: { strategy: { type: 'custom:at-home' } } });
    await ha.call({ type: 'lovelace/config/save', url_path: DASHBOARD, config: { views: [{ title: 'Cards', path: 'cards', type: 'sections', max_columns: 4, sections }] } });
    fs.mkdirSync('test-results', { recursive: true });
    fs.writeFileSync('test-results/ha-dashboard.json', JSON.stringify({ entities, area: areas[0]?.area_id ?? null }, null, 2));
  } finally {
    ha.close();
  }
  const hassTokens = { ...tokens, hassUrl: HA_URL, clientId: CLIENT_ID, expires: Date.now() + tokens.expires_in * 1000 };
  fs.writeFileSync('test-results/ha-auth.json', JSON.stringify({ cookies: [], origins: [{ origin: HA_URL, localStorage: [{ name: 'hassTokens', value: JSON.stringify(hassTokens) }] }] }));
}
