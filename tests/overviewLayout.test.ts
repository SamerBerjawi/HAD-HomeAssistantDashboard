import { describe, expect, it } from 'vitest';
import { DEFAULT_USER_CONFIG, type UserDashboardConfig } from '@/types/userConfig';
import {
  allPinnedCardIds,
  appendToFlow,
  buildDefaultDeviceLayout,
  copyDeviceLayout,
  createOverviewSection,
  deleteOverviewSection,
  deviceLayoutPatch,
  deviceLayoutResetPatch,
  flowPlacements,
  moveInFlow,
  moveWidgetToSection,
  pinCardToSection,
  readingOrder,
  removePinnedCard,
  renameOverviewSection,
  resizeInFlow,
  sectionVisibilityOf,
  setSectionVisibility,
  cellsFor,
  deviceTypeForWidth,
  getDeviceLayout,
  migrateLegacyOverview,
  normalizeDeviceLayout,
  packPlacements,
  snapToAllowedSize,
  updateOverviewHeader,
  withDeviceLayout,
  withoutDeviceLayout,
  type LayoutWidgetInfo
} from '@/pro/lib/overviewLayout';

const WIDGETS: LayoutWidgetInfo[] = [
  { id: 'lights', section: 'security', sizes: ['s', 'w', 'l'], defaultSize: 'w' },
  { id: 'weather', section: 'climate', sizes: ['s', 'w', 't', 'l'], defaultSize: 'w' },
  { id: 'fans', section: 'climate', sizes: ['s', 'w'], defaultSize: 's' },
  { id: 'energy_now', section: 'media', sizes: ['w', 'l'], defaultSize: 'l' },
  { id: 'energy_today', section: 'media', sizes: ['w', 'l'], defaultSize: 'w' }
];

const config = (extra: Partial<UserDashboardConfig>): UserDashboardConfig => ({ ...DEFAULT_USER_CONFIG, ...extra });

describe('overviewLayout', () => {
  it('picks the device type from width', () => {
    expect(deviceTypeForWidth(375)).toBe('phone');
    expect(deviceTypeForWidth(1024)).toBe('tablet');
    expect(deviceTypeForWidth(1440)).toBe('desktop');
  });

  it('clamps sizes to the column count and snaps a dragged corner to an allowed size', () => {
    expect(cellsFor('l', 1)).toEqual({ w: 1, h: 2 });
    expect(snapToAllowedSize(2, 1, ['s', 'w', 'l'], 6)).toBe('w');
    expect(snapToAllowedSize(3, 3, ['s', 'w', 'l'], 6)).toBe('l');
    expect(snapToAllowedSize(1, 2, ['s', 'w'], 6)).toBe('s');
  });

  it('packs widgets densely, row by row', () => {
    expect(
      packPlacements(
        [
          { i: 'a', size: 'l' },
          { i: 'b', size: 's' },
          { i: 'c', size: 'w' },
          { i: 'd', size: 's' }
        ],
        4
      )
    ).toEqual([
      { i: 'a', x: 0, y: 0, size: 'l' },
      { i: 'b', x: 2, y: 0, size: 's' },
      { i: 'c', x: 2, y: 1, size: 'w' },
      { i: 'd', x: 3, y: 0, size: 's' }
    ]);
  });

  it('builds defaults per section', () => {
    const layout = buildDefaultDeviceLayout(WIDGETS, 'desktop');
    // At a glance, then Rooms; this test registry has neither, so they are empty.
    expect(layout.sectionOrder.slice(0, 2)).toEqual(['people', 'rooms']);
    expect(layout.items.climate).toEqual([
      { i: 'weather', x: 0, y: 0, size: 'w' },
      { i: 'fans', x: 2, y: 0, size: 's' }
    ]);
    expect(layout.items.people).toBeUndefined();
  });

  it('cleans stored layouts: unknown ids, wrong sections, disallowed sizes, duplicates, new widgets', () => {
    const layout = normalizeDeviceLayout(
      {
        sectionOrder: ['media', 'bogus', 'media'],
        collapsed: ['climate', 7],
        hidden: ['fans', 'gone'],
        items: {
          climate: [{ i: 'fans', x: 5, y: 0, size: 'l' }, { i: 'lights', x: 0, y: 0, size: 's' }, 'junk'],
          media: [
            { i: 'energy_now', x: -1, y: 2.5, size: 'l' },
            { i: 'energy_now', x: 0, y: 0, size: 'w' }
          ]
        }
      },
      WIDGETS,
      'desktop'
    );
    // Rooms was added after this layout was saved: it goes first, like on a new layout.
    expect(layout.sectionOrder.slice(0, 3)).toEqual(['rooms', 'media', 'people']);
    expect(layout.sectionOrder).toHaveLength(5);
    expect(layout.collapsed).toEqual(['climate']);
    expect(layout.hidden).toEqual(['fans']);
    // fans is hidden, so it has no place; weather was missing → added on a new row (the first).
    expect(layout.items.climate).toEqual([{ i: 'weather', x: 0, y: 0, size: 'w' }]);
    // A stored size a widget doesn't allow falls back to its default.
    expect(normalizeDeviceLayout({ items: { climate: [{ i: 'fans', x: 5, y: 0, size: 'l' }] } }, WIDGETS, 'desktop').items.climate?.[0]).toEqual({ i: 'fans', x: 5, y: 0, size: 's' });
    // A bad x/y falls back to 0; the missing energy_today goes on a new row below.
    expect(layout.items.media).toEqual([
      { i: 'energy_now', x: 0, y: 0, size: 'l' },
      { i: 'energy_today', x: 0, y: 2, size: 'w' }
    ]);
    expect(layout.items.security).toEqual([{ i: 'lights', x: 0, y: 0, size: 'w' }]);
    expect(normalizeDeviceLayout('nope', WIDGETS, 'phone')).toEqual(buildDefaultDeviceLayout(WIDGETS, 'phone'));
  });

  it('moves a saved layout out of the sections merged on 2026-12-03, keeping sizes and pinned cards', () => {
    const widgets: LayoutWidgetInfo[] = [
      { id: 'areas', section: 'rooms', sizes: ['s', 'w', 'l'], defaultSize: 'w' },
      { id: 'lights', section: 'rooms', sizes: ['s', 'w', 'l'], defaultSize: 'w' },
      { id: 'cameras', section: 'security', sizes: ['w', 'l'], defaultSize: 'w' }
    ];
    const layout = normalizeDeviceLayout(
      {
        sectionOrder: ['lights', 'rooms', 'cameras'],
        collapsed: ['cameras'],
        items: {
          rooms: [{ i: 'areas', x: 0, y: 0, size: 'l' }],
          lights: [{ i: 'lights', x: 0, y: 0, size: 's' }, { i: 'entity:light.hall', x: 1, y: 0, size: 's' }],
          cameras: [{ i: 'cameras', x: 0, y: 0, size: 'l' }]
        },
        sectionOverrides: { cameras: 'openings' }
      },
      widgets,
      'desktop'
    );
    expect(layout.sectionOrder.slice(0, 2)).toEqual(['rooms', 'security']);
    expect(layout.collapsed).toEqual(['security']);
    expect(layout.sectionOverrides).toBeUndefined();
    // The old Lights section's cards follow below Rooms, with their saved sizes.
    expect(layout.items.rooms).toEqual([
      { i: 'areas', x: 0, y: 0, size: 'l' },
      { i: 'lights', x: 0, y: 2, size: 's' },
      { i: 'entity:light.hall', x: 1, y: 2, size: 's' }
    ]);
    expect(layout.items.security).toEqual([{ i: 'cameras', x: 0, y: 0, size: 'l' }]);
  });

  it('leaves Energy flow off a new Overview', () => {
    const layout = buildDefaultDeviceLayout([...WIDGETS, { id: 'energy_flow', section: 'climate', sizes: ['l'], defaultSize: 'l' }], 'desktop');
    expect(layout.hidden).toEqual(['energy_flow']);
    expect(layout.items.climate?.map((p) => p.i)).toEqual(['weather', 'fans']);
  });

  it('migrates the old tile order, sizes, hidden list and section order, mapping merged ids', () => {
    const old = config({
      overview: {
        tileOrder: ['fans', 'power_flow', 'weather_hourly', 'weather', 'lights'],
        tileSizes: { fans: '2x', power_flow: '2x', weather_hourly: '2x2' } as unknown as Record<string, '1x' | '2x'>,
        hiddenTiles: ['solar_production']
      },
      preferences: { ...DEFAULT_USER_CONFIG.preferences, proOverviewSectionOrder: ['media'] } as UserDashboardConfig['preferences']
    });
    const map = { power_flow: 'energy_now', solar_production: 'energy_today', weather_hourly: 'weather' };
    const layout = migrateLegacyOverview(old, WIDGETS, 'tablet', map);
    expect(layout.sectionOrder.slice(0, 2)).toEqual(['rooms', 'media']);
    expect(layout.hidden).toEqual(['energy_today']);
    expect(layout.items.climate).toEqual([
      { i: 'fans', x: 0, y: 0, size: 'w' },
      { i: 'weather', x: 2, y: 0, size: 'l' }
    ]);
    expect(layout.items.media?.[0]).toEqual({ i: 'energy_now', x: 0, y: 0, size: 'w' });
  });

  it('stores each device type on its own and falls back to migration when missing', () => {
    const base = config({});
    const phone = buildDefaultDeviceLayout(WIDGETS, 'phone');
    const stored = withDeviceLayout(base, 'phone', { ...phone, collapsed: ['media'] });
    expect(getDeviceLayout(stored, WIDGETS, 'phone').collapsed).toEqual(['media']);
    expect(getDeviceLayout(stored, WIDGETS, 'desktop').collapsed).toEqual([]);
    const both = withDeviceLayout(stored, 'desktop', buildDefaultDeviceLayout(WIDGETS, 'desktop'));
    const reset = withoutDeviceLayout(both, 'phone');
    expect(getDeviceLayout(reset, WIDGETS, 'phone').collapsed).toEqual([]);
    expect((reset.preferences as { proOverviewLayout?: { desktop?: unknown } }).proOverviewLayout?.desktop).toBeDefined();
    expect(base.overview).toEqual(stored.overview);
  });

  it('flows in reading order without overlaps, whatever the sizes', () => {
    const placed = flowPlacements(
      [
        { i: 'a', size: 'l' },
        { i: 'b', size: 's' },
        { i: 'c', size: 'w' },
        { i: 'd', size: 's' },
        { i: 'e', size: 't' },
        { i: 'f', size: 'w' }
      ],
      4
    );
    const cells = new Set<string>();
    for (const p of placed) {
      const c = cellsFor(p.size, 4);
      for (let y = p.y; y < p.y + c.h; y++)
        for (let x = p.x; x < p.x + c.w; x++) {
          expect(cells.has(`${x},${y}`)).toBe(false);
          cells.add(`${x},${y}`);
        }
    }
    // Order is kept: each widget starts at or after the previous one.
    for (let k = 1; k < placed.length; k++) {
      const prev = placed[k - 1];
      const cur = placed[k];
      expect(cur.y > prev.y || (cur.y === prev.y && cur.x > prev.x)).toBe(true);
    }
  });

  it('moves, resizes and appends within the flow', () => {
    const base = flowPlacements(
      [
        { i: 'a', size: 's' },
        { i: 'b', size: 'w' },
        { i: 'c', size: 's' }
      ],
      4
    );
    expect(readingOrder(moveInFlow(base, 'c', -1, 4)).map((p) => p.i)).toEqual(['a', 'c', 'b']);
    expect(moveInFlow(base, 'a', -1, 4)).toEqual(base);
    const grown = resizeInFlow(base, 'a', 'l', 4);
    expect(grown.find((p) => p.i === 'a')).toEqual({ i: 'a', x: 0, y: 0, size: 'l' });
    expect(readingOrder(appendToFlow(base, 'z', 's', 4)).map((p) => p.i)).toEqual(['a', 'b', 'c', 'z']);
  });

  it('builds granular patches and adapts layouts across device types', () => {
    const desktop = buildDefaultDeviceLayout(WIDGETS, 'desktop');
    const copiedToPhone = copyDeviceLayout(desktop, WIDGETS, 'phone');
    for (const p of Object.values(copiedToPhone.items).flat()) {
      expect(p!.x + cellsFor(p!.size, 2).w).toBeLessThanOrEqual(2);
    }
    const patch = deviceLayoutPatch('phone', copiedToPhone);
    expect(patch.preferences?.proOverviewLayout).toMatchObject({ version: 1, phone: copiedToPhone });
    expect(deviceLayoutResetPatch('phone').preferences?.proOverviewLayout).toEqual({ phone: null });
  });

  it('creates, renames, deletes custom sections, moves widgets across sections, pins cards, and persists visibility/header prefs', () => {
    let layout = buildDefaultDeviceLayout(WIDGETS, 'desktop');
    const created = createOverviewSection(layout, 'Quick Controls');
    layout = created.layout;
    expect(layout.sectionOrder[0]).toBe(created.id);

    layout = renameOverviewSection(layout, created.id, 'Morning');
    layout = moveWidgetToSection(layout, 'lights', 'security', created.id, 6, WIDGETS);
    layout = pinCardToSection(layout, 'entity:light.hall', created.id, 6);
    layout = setSectionVisibility(layout, created.id, 'tab_only');
    layout = updateOverviewHeader(layout, { showAttentionPills: false, defaultTab: created.id });

    const normalized = normalizeDeviceLayout(layout, WIDGETS, 'desktop');
    expect(normalized.customSections).toEqual([{ id: created.id, title: 'Morning' }]);
    expect(normalized.items[created.id]?.map((p) => p.i)).toEqual(['lights', 'entity:light.hall']);
    expect(normalized.items.security).toBeUndefined();
    expect(allPinnedCardIds(normalized)).toEqual(['entity:light.hall']);
    expect(sectionVisibilityOf(normalized, created.id)).toBe('tab_only');
    expect(normalized.header).toEqual({ showAttentionPills: false, defaultTab: created.id });

    const removedPin = removePinnedCard(normalized, 'entity:light.hall', created.id, 6);
    expect(allPinnedCardIds(removedPin)).toEqual([]);

    const deleted = deleteOverviewSection(removedPin, created.id, WIDGETS, 6);
    expect(deleted.customSections).toBeUndefined();
    expect(deleted.items[created.id]).toBeUndefined();
    expect(deleted.items.security?.map((p) => p.i)).toEqual(['lights']);
  });

  it('normalizes sectionRules and cardRules, cleans deleted sections, and omits empty maps', () => {
    let layout = buildDefaultDeviceLayout(WIDGETS, 'desktop');
    const created = createOverviewSection(layout, 'Night');
    layout = {
      ...created.layout,
      sectionRules: {
        [created.id]: [{ kind: 'device', devices: ['phone'] }],
        nonexistent: [{ kind: 'active_only' }]
      },
      cardRules: {
        lights: [{ kind: 'active_only' }],
        emptyRule: []
      }
    };
    const normalized = normalizeDeviceLayout(layout, WIDGETS, 'desktop');
    expect(normalized.sectionRules).toEqual({ [created.id]: [{ kind: 'device', devices: ['phone'] }] });
    expect(normalized.cardRules).toEqual({ lights: [{ kind: 'active_only' }] });

    const afterDelete = deleteOverviewSection(normalized, created.id, WIDGETS, 6);
    expect(afterDelete.sectionRules).toBeUndefined();
    expect(afterDelete.cardRules).toEqual({ lights: [{ kind: 'active_only' }] });
  });
});
