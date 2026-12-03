import { resolveHAGraph, shareGraphStructure } from '@/services/graphResolution';
import type { HAArea, HADevice, HAEntityRegistryEntry, HAFloor } from '@/types';
import type { Hass } from './runtime';

type Graph = ReturnType<typeof resolveHAGraph> & {
  states: Hass['states']; areas: HAArea[]; devices: HADevice[]; floors: HAFloor[]; entityRegistry: HAEntityRegistryEntry[];
};
// Home Assistant supplies the same immutable states object to every card on a dashboard.
const cache = new WeakMap<Hass['states'], { hass: Hass; value: Graph }>();
// The previous graph, so unchanged entities, areas and domain groups keep their identity and
// widget models (memoised on them) skip recomputing on every state event elsewhere in the house.
let last: { hass: Hass; value: Graph } | undefined;

function resolve(hass: Hass, prev?: { hass: Hass; value: Graph }): Graph {
  const same = (key: 'areas' | 'devices' | 'floors' | 'entities') => prev && prev.hass[key] === hass[key];
  const areas = same('areas') ? prev!.value.areas : Object.values(hass.areas ?? {});
  const devices = same('devices') ? prev!.value.devices : Object.values(hass.devices ?? {});
  const floors = same('floors') ? prev!.value.floors : Object.values(hass.floors ?? {});
  const entityRegistry = same('entities') ? prev!.value.entityRegistry : Object.entries(hass.entities ?? {}).map(([id, entry]) => ({
    ...entry,
    entity_id: id,
    hidden_by: entry.hidden ? 'user' : entry.hidden_by,
  }));
  const graph = resolveHAGraph(areas, devices, entityRegistry, floors, hass.states, [], { previousEntities: prev?.value.resolvedEntities });
  const old = prev?.value;
  const shared = old ? {
    ...graph,
    resolvedEntities: shareGraphStructure(old.resolvedEntities, graph.resolvedEntities),
    resolvedAreas: shareGraphStructure(old.resolvedAreas, graph.resolvedAreas),
    areasMap: shareGraphStructure(old.areasMap, graph.areasMap),
    resolvedFloors: shareGraphStructure(old.resolvedFloors, graph.resolvedFloors),
    unassignedEntities: shareGraphStructure(old.unassignedEntities, graph.unassignedEntities),
    domainGroups: shareGraphStructure(old.domainGroups, graph.domainGroups),
    securityOverview: shareGraphStructure(old.securityOverview, graph.securityOverview),
    overviewSummary: shareGraphStructure(old.overviewSummary, graph.overviewSummary),
    // Zones are rebuilt every time and carry entity_id, so shareGraphStructure never reuses them
    resolvedZones: JSON.stringify(old.resolvedZones) === JSON.stringify(graph.resolvedZones) ? old.resolvedZones : graph.resolvedZones,
  } : graph;
  return { ...shared, states: hass.states, areas, devices, floors, entityRegistry };
}

export function dashboardGraph(hass: Hass) {
  const saved = cache.get(hass.states);
  if (saved && saved.hass.areas === hass.areas && saved.hass.entities === hass.entities &&
      saved.hass.floors === hass.floors && saved.hass.devices === hass.devices) return saved.value;
  const value = resolve(hass, last);
  last = { hass, value };
  cache.set(hass.states, last);
  return value;
}

const withHiddenCache = new WeakMap<object, { key: string; value: Hass['entities'] }>();
/** HAD's "hide everywhere" (`entities.hiddenEntityIds`, Customize hub) as registry-hidden entries, kept stable for the graph cache. */
export function withHidden(entities: Hass['entities'], ids: readonly string[] | undefined): Hass['entities'] {
  if (!entities || !ids?.length) return entities;
  const key = ids.join('\u0000');
  const saved = withHiddenCache.get(entities);
  if (saved?.key === key) return saved.value;
  const value = { ...entities };
  for (const id of ids) if (value[id]) value[id] = { ...value[id], hidden: true };
  withHiddenCache.set(entities, { key, value });
  return value;
}
