/**
 * Dashboard strategy `custom:at-home`: a Rooms view with one section per floor, and a subview per
 * area holding its room page, so opening a room is a real HA navigation instead of a dialog.
 */
type Area = { area_id: string; name: string; floor_id?: string | null };
type Floor = { floor_id: string; name: string; level?: number | null };
type StrategyHass = { areas?: Record<string, Area>; floors?: Record<string, Floor> };

export function generateDashboard(hass: StrategyHass) {
  const areas = Object.values(hass.areas ?? {}).sort((a, b) => a.name.localeCompare(b.name));
  const floors = Object.values(hass.floors ?? {}).sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name));
  const room = (area: Area) => ({ type: 'custom:at-home-room-card', area: area.area_id, room_navigation: 'subview' });
  const section = (heading: string, members: Area[]) => ({ type: 'grid', cards: [{ type: 'heading', heading }, ...members.map(room)] });
  const known = new Set(floors.map((f) => f.floor_id));
  const sections = floors.map((f) => section(f.name, areas.filter((a) => a.floor_id === f.floor_id)));
  const loose = areas.filter((a) => !a.floor_id || !known.has(a.floor_id));
  if (loose.length) sections.push(section(floors.length ? 'Other areas' : 'Rooms', loose));
  return {
    views: [
      { title: 'Rooms', path: 'rooms', icon: 'mdi:floor-plan', type: 'sections', max_columns: 4, sections: sections.filter((s) => s.cards.length > 1) },
      ...areas.map((area) => ({
        title: area.name, path: 'room-' + area.area_id, subview: true, type: 'panel',
        cards: [{ type: 'custom:at-home-room-page-card', area: area.area_id, room_navigation: 'subview' }],
      })),
    ],
  };
}

const tag = 'll-strategy-dashboard-at-home';
if (!customElements.get(tag)) {
  customElements.define(tag, class extends HTMLElement {
    static async generate(_config: unknown, hass: StrategyHass) { return generateDashboard(hass); }
  });
}
