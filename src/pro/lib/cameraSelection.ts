/**
 * Camera stream selection for Overview and Security: defaults to surveillance cameras (excluding
 * vacuum maps), or the explicit list saved in `preferences.selectedCameras`.
 */
import { getConfiguredRtspCameras, getSelectableCameras } from '@/lib/cameraSources';
import { isSurveillanceCamera } from '@/lib/entityClassifiers';
import type { ResolvedEntity } from '@/types';
import type { CameraSourceConfig } from '@/types/userConfig';

export function isMapCamera(cam: ResolvedEntity): boolean {
  return !isSurveillanceCamera(cam);
}

export function resolveSelectedCameras(
  sources: Record<string, CameraSourceConfig> | undefined,
  haCameras: ResolvedEntity[],
  selectedIds?: readonly string[] | null
): { visible: ResolvedEntity[]; all: ResolvedEntity[]; defaultIds: string[] } {
  const defaults = getConfiguredRtspCameras(sources, haCameras);
  const all = getSelectableCameras(sources, haCameras);
  const defaultIds = defaults.map((c) => c.entity_id);
  if (!Array.isArray(selectedIds)) {
    return { visible: defaults, all, defaultIds };
  }
  const byId = new Map(all.map((c) => [c.entity_id, c]));
  const seen = new Set<string>();
  const visible: ResolvedEntity[] = [];
  for (const id of selectedIds) {
    if (seen.has(id)) continue;
    const cam = byId.get(id);
    if (cam) {
      seen.add(id);
      visible.push(cam);
    }
  }
  return { visible, all, defaultIds };
}
