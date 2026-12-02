import fs from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { CARDS, DASHBOARD, STRATEGY_DASHBOARD } from './setup';

// One page for the whole run: loading HA per card would dominate the time.
test.describe.configure({ mode: 'serial' });
let page: Page;
const errors: string[] = [];
const setup = () => JSON.parse(fs.readFileSync('test-results/ha-dashboard.json', 'utf8')) as { entities: Record<string, string | null>; area: string | null };
const card = (id: string) => page.locator(`at-home-${id}-card`);

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && /at-home|atc/i.test(m.text() + (m.location().url ?? ''))) errors.push(m.text()); });
  await page.goto(`/${DASHBOARD}/cards`);
  await expect(card('lighting')).toBeVisible({ timeout: 30_000 });
});
test.afterAll(() => page.close());

test('the dashboard has every card the bundle registers', async () => {
  const registered = await page.evaluate(() => ((window as unknown as { customCards?: { type: string }[] }).customCards ?? []).map((c) => c.type).filter((t) => t.startsWith('at-home-')));
  expect(registered.sort()).toEqual(Object.keys(CARDS).map((id) => `at-home-${id}-card`).sort());
});

for (const [id, domain] of Object.entries(CARDS)) {
  test(`${id} renders and its sheet opens`, async () => {
    test.skip(!!domain && !setup().entities[id], `the demo has no ${domain} entity`);
    const el = card(id);
    await el.scrollIntoViewIfNeeded();
    await expect(el).toBeVisible();
    await expect.poll(() => el.evaluate((e) => e.shadowRoot?.textContent?.trim().length ?? 0)).toBeGreaterThan(0);
    await expect(page.locator('hui-error-card')).toHaveCount(0);
    const details = el.getByRole('button', { name: /^Open .* details$/ });
    if (await details.count()) {
      await details.first().click();
      await expect(page.getByRole('dialog').first()).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
}

const lightStates = () => page.evaluate(() => Object.values((document.querySelector('home-assistant') as unknown as { hass: { states: Record<string, { entity_id: string; state: string }> } }).hass.states)
  .filter((s) => s.entity_id.startsWith('light.')).map((s) => s.state));

test('a tap sends a real service call', async () => {
  const lighting = card('lighting');
  await lighting.scrollIntoViewIfNeeded();
  const all = lighting.getByRole('button', { name: /^All (on|off)$/ });
  const target = (await all.textContent())?.includes('off') ? 'off' : 'on';
  await all.click();
  // hass.states only changes once HA reports it: the demo lights really switch, so this proves the call reached HA.
  expect((await lightStates()).length).toBeGreaterThan(0);
  await expect.poll(async () => (await lightStates()).every((s) => s === target), { timeout: 10_000 }).toBe(true);
  expect(errors).toEqual([]);
});

test('the at-home strategy opens a room as a subview and goes back', async () => {
  await page.goto(`/${STRATEGY_DASHBOARD}/rooms`);
  const roomsPage = card('rooms-page');
  await expect(roomsPage).toBeVisible({ timeout: 30_000 });
  const openBtn = roomsPage.getByRole('button', { name: /^Open / }).first();
  await expect(openBtn).toBeVisible({ timeout: 30_000 });
  await openBtn.click();
  await expect(page).toHaveURL(new RegExp(`/${STRATEGY_DASHBOARD}/room-[^/]+$`));
  const roomPage = card('room-page');
  await expect(roomPage).toBeVisible();
  await expect.poll(() => roomPage.evaluate((e) => e.shadowRoot?.textContent?.trim().length ?? 0)).toBeGreaterThan(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`/${STRATEGY_DASHBOARD}/rooms$`));
  await expect(page.locator('hui-error-card')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Tailwind utilities that need @property work inside the shadow roots', async () => {
  await page.goto(`/${DASHBOARD}/cards`);
  const locks = card('locks');
  await expect(locks).toBeVisible({ timeout: 30_000 });
  // Unregistered, --tw-translate-x is empty and the whole translate falls back to none.
  await expect.poll(() => locks.evaluate((e) => {
    const knob = e.shadowRoot?.querySelector('[class*="-translate-y-1/2"]');
    return knob ? getComputedStyle(knob).translate : 'missing';
  })).toBe('0px -50%');
});

test('the at-home strategy Overview is HAD’s Overview with Customize, and opens rooms as subviews', async () => {
  await page.goto(`/${STRATEGY_DASHBOARD}/home`);
  const el = card('overview-page');
  await expect(el).toBeVisible({ timeout: 30_000 });
  await expect(el.getByRole('button', { name: /Customize/ }).first()).toBeVisible({ timeout: 30_000 });
  // The setup's grid source: the energy widgets load HA's energy statistics, not the "unavailable" fallback.
  await expect.poll(() => el.evaluate((e) => e.shadowRoot?.textContent ?? ''), { timeout: 30_000 }).toContain('Home now');
  await expect(page.locator('hui-error-card')).toHaveCount(0);
  await el.getByRole('button', { name: /^Open (?!.* details$)/ }).first().click();
  await expect(page).toHaveURL(new RegExp(`/${STRATEGY_DASHBOARD}/room-[^/]+$`));
  await expect(card('room-page')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// Mobility, Health, System and Network appear only with a vehicle, a phone's health sensors, host or NAS sensors, or a router, which the demo may not have.
for (const [path, empty, optional] of [['energy', 'Energy isn’t set up yet'], ['security', 'No security devices yet'], ['media', 'No speakers or TVs yet'], ['mobility', 'No vehicles yet', true], ['health', 'No health data yet', true], ['vacuums', 'No vacuums yet'], ['system', 'Nothing to show yet', true], ['network', 'Nothing to show yet', true]] as const) {
  test(`the at-home strategy has a ${path} panel view with the whole page`, async () => {
    await page.goto(`/${STRATEGY_DASHBOARD}/${path}`);
    const el = card(`${path}-page`);
    if (optional) {
      await expect(page.locator('hui-view, hui-panel-view, hui-sections-view').first()).toBeVisible({ timeout: 30_000 });
      test.skip(!(await el.count()), `the demo has no ${path} data, so the strategy has no ${path} view`);
    }
    await expect(el).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => el.evaluate((e) => e.shadowRoot?.textContent?.trim().length ?? 0)).toBeGreaterThan(0);
    const text = await el.evaluate((e) => e.shadowRoot?.textContent ?? '');
    expect(text).not.toContain(empty);
    expect(text).not.toContain('Can’t reach Home Assistant');
    await expect(page.locator('hui-error-card')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
