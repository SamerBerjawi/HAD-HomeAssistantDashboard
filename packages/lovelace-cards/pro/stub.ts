import { OPENING_CLASSES } from '../../../src/pro/areas/ha/haTileModels';
import type { Hass } from './runtime';

/** A starting config for HA's card picker: the first visible entity for an entity card, the first room for a room card. */
export function stubConfig(hass: Pick<Hass, 'states' | 'areas' | 'entities'>, id: string, entityDomains: readonly string[]): Record<string, unknown> {
  if (id === 'room' || id === 'room-page') {
    const area = Object.values(hass.areas ?? {}).sort((a, b) => a.name.localeCompare(b.name))[0];
    return area ? { area: area.area_id } : {};
  }
  if (!entityDomains.length) return {};
  const entity = Object.values(hass.states).find((s) => {
    const reg = hass.entities?.[s.entity_id];
    if (reg?.hidden || reg?.entity_category || !entityDomains.includes(s.entity_id.split('.')[0])) return false;
    return id !== 'opening-entity' || OPENING_CLASSES.has(String(s.attributes?.device_class ?? ''));
  });
  return entity ? { entity: entity.entity_id } : {};
}
