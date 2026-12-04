import { useMemo } from 'react';
import { useUserConfig } from '@/contexts/ConfigContext';
import { resolveSelectedCameras } from '../../lib/cameraSelection';
import { buildOverviewCamerasModel, type ProOverviewCamerasModel } from '../../lib/overviewSecurity';
import { useAllDomainEntities, useDomainEntities } from '../shared/entities';

/** Cameras that have a configured stream source, with motion from paired binary sensors. */
export function useCamerasModel(): ProOverviewCamerasModel {
  const { config } = useUserConfig();
  const sources = config.cameras?.sources;
  const selected = config.preferences?.selectedCameras;
  const haCameras = useAllDomainEntities('camera');
  const sensors = useDomainEntities('binary_sensor');
  return useMemo(() => buildOverviewCamerasModel({ cameras: resolveSelectedCameras(sources, haCameras, selected).visible, binarySensors: sensors }), [sources, haCameras, selected, sensors]);
}

/** The model with another featured camera (the body and sheet pick one locally). */
export function withFeatured(model: ProOverviewCamerasModel, entityId: string | null): ProOverviewCamerasModel {
  const pick = entityId ? model.cameras.find((c) => c.entityId === entityId) : undefined;
  return pick && pick !== model.featuredCamera ? { ...model, featuredCamera: pick } : model;
}
