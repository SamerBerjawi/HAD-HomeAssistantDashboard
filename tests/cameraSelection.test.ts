// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { ResolvedEntity } from '@/types';
import { getConfiguredRtspCameras, getSelectableCameras } from '../packages/lovelace-cards/pro/runtime';
import { isMapCamera, resolveSelectedCameras } from '../src/pro/lib/cameraSelection';
import type { CameraSourceConfig } from '@/types/userConfig';

function cam(entity_id: string, opts: { hidden?: boolean; disabled_by?: string | null; name?: string; attributes?: Record<string, unknown> } = {}): ResolvedEntity {
  return {
    entity_id,
    name: opts.name ?? entity_id,
    state: 'idle',
    domain: 'camera',
    attributes: { friendly_name: opts.name ?? entity_id, ...(opts.attributes ?? {}) },
    area_id: null,
    device_id: null,
    floor_id: null,
    device: null,
    area: null,
    floor: null,
    resolutionSource: 'unassigned',
    hidden: Boolean(opts.hidden),
    disabled_by: opts.disabled_by ?? null,
    isDiagnostic: false,
  };
}

describe('AHC camera runtime filtering', () => {
  it('excludes vacuum maps, hidden, and disabled cameras in getConfiguredRtspCameras while keeping HD/SD feeds', () => {
    const cameras = [
      cam('camera.front_hd', { name: 'Front Door HD' }),
      cam('camera.front_sd', { name: 'Front Door SD' }),
      cam('camera.roborock_map', { name: 'Roborock Map' }),
      cam('camera.dreame_cleaning_map', { name: 'Dreame Cleaning Map' }),
      cam('camera.hallway_hidden', { hidden: true }),
      cam('camera.garage_disabled', { disabled_by: 'user' }),
    ];

    expect(getConfiguredRtspCameras(undefined, cameras).map((c) => c.entity_id)).toEqual([
      'camera.front_hd',
      'camera.front_sd',
    ]);
    expect(getSelectableCameras(undefined, cameras).map((c) => c.entity_id)).toEqual([
      'camera.front_hd',
      'camera.front_sd',
      'camera.roborock_map',
      'camera.dreame_cleaning_map',
    ]);
  });
});

describe('resolveSelectedCameras', () => {
  const sources: Record<string, CameraSourceConfig> = {
    'camera.front_hd': { id: 'camera.front_hd', haEntityId: 'camera.front_hd', name: 'Front HD', rtspUrl: 'rtsp://cam/hd' },
    'camera.front_sd': { id: 'camera.front_sd', haEntityId: 'camera.front_sd', name: 'Front SD', rtspUrl: 'rtsp://cam/sd' },
    'camera.roborock_map': { id: 'camera.roborock_map', haEntityId: 'camera.roborock_map', name: 'Vacuum Map', rtspUrl: 'rtsp://vac/map' },
  };
  const haCameras = [
    cam('camera.front_hd', { name: 'Front HD' }),
    cam('camera.front_sd', { name: 'Front SD' }),
    cam('camera.roborock_map', { name: 'Vacuum Map' }),
  ];

  it('defaults to surveillance cameras when selectedIds is null or undefined', () => {
    const resNull = resolveSelectedCameras(sources, haCameras, null);
    expect(resNull.visible.map((c) => c.entity_id)).toEqual(['camera.front_hd', 'camera.front_sd']);
    expect(resNull.defaultIds).toEqual(['camera.front_hd', 'camera.front_sd']);

    const resUndef = resolveSelectedCameras(sources, haCameras, undefined);
    expect(resUndef.visible.map((c) => c.entity_id)).toEqual(['camera.front_hd', 'camera.front_sd']);
  });

  it('uses explicit selectedIds in order, hides unselected streams, and drops unknown IDs', () => {
    const res = resolveSelectedCameras(sources, haCameras, ['camera.front_sd', 'camera.missing', 'camera.front_sd']);
    expect(res.visible.map((c) => c.entity_id)).toEqual(['camera.front_sd']);
    expect(res.all.map((c) => c.entity_id)).toEqual(['camera.front_hd', 'camera.front_sd']);
  });

  it('returns empty visible when selectedIds is [] while preserving all', () => {
    const res = resolveSelectedCameras(sources, haCameras, []);
    expect(res.visible).toEqual([]);
    expect(res.all.map((c) => c.entity_id)).toEqual(['camera.front_hd', 'camera.front_sd']);
  });

  it('identifies vacuum map cameras with isMapCamera', () => {
    expect(isMapCamera(cam('camera.roborock_map'))).toBe(true);
    expect(isMapCamera(cam('camera.front_hd'))).toBe(false);
  });
});
