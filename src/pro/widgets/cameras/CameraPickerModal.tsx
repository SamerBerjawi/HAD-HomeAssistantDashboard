/**
 * Shared "Choose cameras" modal for Overview (CamerasSheet) and Security (CameraStage).
 * Lets the user toggle which camera streams appear and stream live, persisted in
 * `preferences.selectedCameras` (HAD per-user/shared config, AHC per-HA-user data).
 */
import { useMemo } from 'react';
import { Button, Modal, Switch } from '@heroui/react';
import { useUserConfig } from '@/contexts/ConfigContext';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import type { ResolvedEntity } from '@/types';
import { isMapCamera, resolveSelectedCameras } from '../../lib/cameraSelection';

const NONE: ResolvedEntity[] = [];

export function CameraPickerModal({ isOpen, onOpenChange }: { isOpen: boolean; onOpenChange: (open: boolean) => void }) {
  const { config, updateConfig } = useUserConfig();
  const haCameras = useAutoLayoutStore((s) => s.domainGroups['camera'] ?? NONE);
  const selected = config.preferences?.selectedCameras;

  const { all, defaultIds } = useMemo(
    () => resolveSelectedCameras(config.cameras?.sources, haCameras, selected),
    [config.cameras?.sources, haCameras, selected]
  );

  const active = useMemo(() => new Set(Array.isArray(selected) ? selected : defaultIds), [selected, defaultIds]);

  const toggle = (entityId: string) => {
    const nextSet = new Set(active);
    if (nextSet.has(entityId)) nextSet.delete(entityId);
    else nextSet.add(entityId);
    const next = all.map((c) => c.entity_id).filter((id) => nextSet.has(id));
    void updateConfig({ preferences: { selectedCameras: next } });
  };

  const reset = () => {
    void updateConfig({ preferences: { selectedCameras: null } });
  };

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Container size="md">
        <Modal.Dialog aria-label="Choose cameras" className="pro">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Choose cameras</Modal.Heading>
            <p className="mt-1 text-xs text-muted">
              Pick which camera streams show on Overview and Security. Hidden cameras won&apos;t stream.
            </p>
          </Modal.Header>
          <Modal.Body className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto py-2">
            {all.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted">No camera streams available.</p>
            ) : (
              all.map((cam) => {
                const label = cam.name || String(cam.attributes?.friendly_name || cam.entity_id);
                const map = isMapCamera(cam);
                const offline = cam.state === 'unavailable' || cam.state === 'unknown';
                const checked = active.has(cam.entity_id);
                return (
                  <div
                    key={cam.entity_id}
                    className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-[color-mix(in_srgb,currentColor_5%,transparent)]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium">{label}</span>
                        {map ? (
                          <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,currentColor_10%,transparent)] px-1.5 py-0.5 text-[10px] font-medium text-muted">
                            Map
                          </span>
                        ) : null}
                        {offline ? (
                          <span className="shrink-0 rounded-full bg-danger/15 px-1.5 py-0.5 text-[10px] font-medium text-danger">
                            Offline
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate font-mono text-[11px] text-muted">{cam.entity_id}</p>
                    </div>
                    <Switch
                      size="sm"
                      isSelected={checked}
                      onChange={() => toggle(cam.entity_id)}
                      aria-label={`Include ${label}`}
                    >
                      <Switch.Content>
                        <Switch.Control>
                          <Switch.Thumb />
                        </Switch.Control>
                      </Switch.Content>
                    </Switch>
                  </div>
                );
              })
            )}
          </Modal.Body>
          <Modal.Footer className="flex items-center justify-between gap-2">
            <div>
              {Array.isArray(selected) ? (
                <Button size="sm" variant="ghost" onPress={reset}>
                  Reset to automatic
                </Button>
              ) : null}
            </div>
            <Button size="sm" variant="primary" onPress={() => onOpenChange(false)}>
              Done
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
