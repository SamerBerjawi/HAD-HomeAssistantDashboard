/**
 * Settings · Layouts (docs/pro-ui/DESIGN.md): who follows the shared layout, this screen's device class, copying a
 * page's layout between Phone, Tablet and Desktop, and putting customised pages back to Auto.
 */
import { useMemo, useState } from 'react';
import { Button, Modal, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, Copy01Icon, DashboardSquare01Icon, RotateLeft01Icon, SmartPhone01Icon, Sofa01Icon, UserGroupIcon } from '@hugeicons/core-free-icons';
import { useUserConfig } from '@/contexts/ConfigContext';
import type { UserDashboardConfig } from '@/types/userConfig';
import { DEVICE_ICON, DEVICE_LABEL, LayoutScopeBar } from '../../components/LayoutScopeControls';
import { useDeviceType } from '../../hooks/useDeviceType';
import { useLayoutScope } from '../../hooks/useLayoutScope';
import { copyDeviceLayout, DEVICE_TYPES, deviceLayoutPatch, getDeviceLayout, type DeviceType } from '../../lib/overviewLayout';
import { WIDGET_LAYOUT_INFO, LEGACY_WIDGET_IDS } from '../../widgets/registry';
import { rawRoomsPrefs, readRoomsPrefs, roomsPrefsPatch } from '../rooms/shared';
import { Card } from '../system/systemKit';

type CopyScope = 'overview' | 'rooms' | 'both';
type ResetTarget = 'overview' | 'rooms' | 'all_rooms';

function DevicePicker({ label, value, onChange }: { label: string; value: DeviceType; onChange: (d: DeviceType) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] font-medium text-muted">{label}</span>
      <ToggleButtonGroup aria-label={label} size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([value])} onSelectionChange={(k) => { const d = [...k][0] as DeviceType | undefined; if (d) onChange(d); }}>
        {DEVICE_TYPES.map((d) => (
          <ToggleButton key={d} id={d} className="gap-1.5">
            <HugeiconsIcon icon={DEVICE_ICON[d]} size={14} />
            {DEVICE_LABEL[d]}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

/** `sharing={false}` in At Home Cards, where every HA user keeps their own settings. */
export function LayoutsTab({ sharing = true }: { sharing?: boolean } = {}) {
  const { config } = useUserConfig();
  const {
    scope,
    effectivePrefs,
    setAdminTarget,
    toggleShareEnabled,
    forkToPersonal,
    revertToShared,
    saveScopedPrefs
  } = useLayoutScope();
  const { device, detected, pinned, setPinned } = useDeviceType();

  const [copyFrom, setCopyFrom] = useState<DeviceType>('desktop');
  const [copyTo, setCopyTo] = useState<DeviceType>('phone');
  const [copyScope, setCopyScope] = useState<CopyScope>('both');
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [busyCopy, setBusyCopy] = useState(false);

  const [pendingReset, setPendingReset] = useState<ResetTarget | null>(null);
  const [resetStatus, setResetStatus] = useState<string | null>(null);
  const [busyReset, setBusyReset] = useState(false);

  const overviewMode = useMemo(() => {
    if (effectivePrefs.overviewMode === 'auto' || effectivePrefs.overviewMode === 'custom') {
      return effectivePrefs.overviewMode;
    }
    const stored = (effectivePrefs as Record<string, unknown>).proOverviewLayout;
    return stored && typeof stored === 'object' ? 'custom' : 'auto';
  }, [effectivePrefs]);

  const roomsMode = useMemo(() => {
    if (effectivePrefs.roomsMode === 'auto' || effectivePrefs.roomsMode === 'custom') {
      return effectivePrefs.roomsMode;
    }
    return Object.keys(rawRoomsPrefs(effectivePrefs)).length > 0 ? 'custom' : 'auto';
  }, [effectivePrefs]);

  const customRoomsCount = useMemo(() => {
    const modes = effectivePrefs.roomModes ?? {};
    const storedAreas = (effectivePrefs as Record<string, unknown>).proAreaLayouts;
    const ids = new Set<string>([
      ...Object.keys(modes),
      ...(storedAreas && typeof storedAreas === 'object' ? Object.keys(storedAreas).filter((k) => k !== 'version') : [])
    ]);
    let count = 0;
    for (const id of ids) {
      if (modes[id] === 'auto') continue;
      if (modes[id] === 'custom') {
        count++;
        continue;
      }
      if (storedAreas && typeof storedAreas === 'object' && (storedAreas as Record<string, unknown>)[id]) {
        count++;
      }
    }
    return count;
  }, [effectivePrefs]);

  const handleCopyLayouts = async () => {
    if (copyFrom === copyTo) return;
    setBusyCopy(true);
    setCopyStatus(null);
    try {
      const patch: Record<string, unknown> = {};
      if (copyScope === 'overview' || copyScope === 'both') {
        const scopedConfig = {
          ...config,
          preferences: effectivePrefs as UserDashboardConfig['preferences']
        };
        const sourceLayout = getDeviceLayout(scopedConfig, WIDGET_LAYOUT_INFO, copyFrom, LEGACY_WIDGET_IDS);
        const adapted = copyDeviceLayout(sourceLayout, WIDGET_LAYOUT_INFO, copyTo);
        patch.overviewMode = 'custom';
        patch.proOverviewLayout = deviceLayoutPatch(copyTo, adapted).preferences?.proOverviewLayout;
      }
      if (copyScope === 'rooms' || copyScope === 'both') {
        const srcRooms = readRoomsPrefs(effectivePrefs, copyFrom);
        patch.roomsMode = 'custom';
        patch.proRooms = roomsPrefsPatch(copyTo, srcRooms);
      }
      await saveScopedPrefs(patch, true);
      setCopyStatus(`Copied ${copyScope === 'both' ? 'Overview & Rooms' : copyScope} layout from ${DEVICE_LABEL[copyFrom]} to ${DEVICE_LABEL[copyTo]}.`);
    } finally {
      setBusyCopy(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!pendingReset) return;
    setBusyReset(true);
    setResetStatus(null);
    try {
      if (pendingReset === 'overview') {
        await saveScopedPrefs(
          {
            overviewMode: 'auto',
            proOverviewLayout: { phone: null, tablet: null, desktop: null }
          },
          true
        );
        setResetStatus('Overview reset to Auto for all device layouts in this scope.');
      } else if (pendingReset === 'rooms') {
        const existingKeys = Object.keys(rawRoomsPrefs(effectivePrefs));
        const nullMap = Object.fromEntries(existingKeys.map((k) => [k, null]));
        await saveScopedPrefs(
          {
            roomsMode: 'auto',
            ...(Object.keys(nullMap).length > 0 ? { proRooms: nullMap } : {}),
            areaOrder: [],
            floorOrder: [],
            hiddenAreas: [],
            hiddenFloors: []
          },
          true
        );
        setResetStatus('Rooms page reset to Auto defaults.');
      } else {
        const modeKeys = Object.keys(effectivePrefs.roomModes ?? {});
        const storedAreas = (effectivePrefs as Record<string, unknown>).proAreaLayouts;
        const areaKeys =
          storedAreas && typeof storedAreas === 'object'
            ? Object.keys(storedAreas).filter((k) => k !== 'version')
            : [];
        const allIds = new Set([...modeKeys, ...areaKeys]);
        const nextModes = Object.fromEntries([...allIds].map((id) => [id, 'auto']));
        const nullAreas = Object.fromEntries(areaKeys.map((id) => [id, null]));
        await saveScopedPrefs(
          {
            ...(Object.keys(nextModes).length > 0 ? { roomModes: nextModes } : {}),
            ...(Object.keys(nullAreas).length > 0 ? { proAreaLayouts: nullAreas } : {})
          },
          true
        );
        setResetStatus('All individual rooms reset to Auto defaults.');
      }
      setPendingReset(null);
    } finally {
      setBusyReset(false);
    }
  };

  const resets = [
    { id: 'overview' as const, icon: DashboardSquare01Icon, label: 'Overview', state: overviewMode === 'auto' ? 'Auto' : 'Custom', off: overviewMode === 'auto', action: 'Reset' },
    { id: 'rooms' as const, icon: Sofa01Icon, label: 'Rooms page', state: roomsMode === 'auto' ? 'Auto' : 'Custom', off: roomsMode === 'auto', action: 'Reset' },
    { id: 'all_rooms' as const, icon: Sofa01Icon, label: 'Each room', state: customRoomsCount === 0 ? 'All Auto' : `${customRoomsCount} custom`, off: customRoomsCount === 0, action: 'Reset all' }
  ];

  return (
    <div className="flex flex-col gap-3">
      {sharing ? <Card title="Sharing" icon={UserGroupIcon}>
        <p className="text-[13px] text-muted">
          {scope.isAdmin
            ? scope.shareEnabled
              ? 'Others follow the shared layout unless they make their own copy.'
              : 'Sharing is off: everyone has their own layout, starting in Auto.'
            : scope.activeTarget === 'personal'
              ? 'You use your own layout. You can go back to the shared one at any time.'
              : scope.shareEnabled
                ? 'You follow the shared home layout. Make your own copy to change it for you only.'
                : 'Your admin turned sharing off, so your changes go to your own layout.'}
        </p>
        <div className="pro-soft rounded-2xl px-3.5 py-2.5 has-[>div:empty]:hidden">
          <LayoutScopeBar scope={scope} onAdminTargetChange={setAdminTarget} onToggleShare={(on) => void toggleShareEnabled(on)} onForkToPersonal={() => void forkToPersonal()} onRevertToShared={() => void revertToShared()} />
        </div>
      </Card> : null}

      <Card title="This screen" icon={SmartPhone01Icon} aside={<span className="text-[12px] text-muted">Now {DEVICE_LABEL[device]} · detected {DEVICE_LABEL[detected]}</span>}>
        <p className="text-[13px] text-muted">Pin this browser (a wall tablet, say) to one layout, whatever its size.</p>
        <ToggleButtonGroup aria-label="Layout for this screen" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([pinned ?? 'auto'])} onSelectionChange={(k) => { const v = String([...k][0] ?? 'auto'); setPinned(v === 'auto' ? null : (v as DeviceType)); }}>
          <ToggleButton id="auto" className="gap-1.5">
            <HugeiconsIcon icon={RotateLeft01Icon} size={14} />
            Auto
          </ToggleButton>
          {DEVICE_TYPES.map((d) => (
            <ToggleButton key={d} id={d} className="gap-1.5">
              <HugeiconsIcon icon={DEVICE_ICON[d]} size={14} />
              {DEVICE_LABEL[d]}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Card>

      <Card title="Copy a layout" icon={Copy01Icon}>
        <p className="text-[13px] text-muted">Start a device from a layout you already arranged on another.</p>
        <div className="grid grid-cols-1 gap-3 @[700px]:grid-cols-3">
          <DevicePicker label="From" value={copyFrom} onChange={setCopyFrom} />
          <DevicePicker label="To" value={copyTo} onChange={setCopyTo} />
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-muted">Pages</span>
            <ToggleButtonGroup aria-label="Pages to copy" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([copyScope])} onSelectionChange={(k) => { const v = [...k][0] as CopyScope | undefined; if (v) setCopyScope(v); }}>
              <ToggleButton id="both" className="gap-1.5"><HugeiconsIcon icon={Copy01Icon} size={14} />Both</ToggleButton>
              <ToggleButton id="overview" className="gap-1.5"><HugeiconsIcon icon={DashboardSquare01Icon} size={14} />Overview</ToggleButton>
              <ToggleButton id="rooms" className="gap-1.5"><HugeiconsIcon icon={Sofa01Icon} size={14} />Rooms</ToggleButton>
            </ToggleButtonGroup>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" variant="primary" isDisabled={copyFrom === copyTo || busyCopy} onPress={() => void handleCopyLayouts()}>
            <HugeiconsIcon icon={Copy01Icon} size={14} />
            {busyCopy ? 'Copying…' : `Copy ${DEVICE_LABEL[copyFrom]} to ${DEVICE_LABEL[copyTo]}`}
          </Button>
          {copyFrom === copyTo ? <span className="text-[12px] text-muted">Pick two different devices.</span> : null}
          {copyStatus ? <span className="text-[12px] text-[var(--success)]">{copyStatus}</span> : null}
        </div>
      </Card>

      <Card title="Back to Auto" icon={RotateLeft01Icon}>
        <p className="text-[13px] text-muted">Auto pages fill themselves from Home Assistant, so new rooms and devices show up on their own.</p>
        <div className="grid grid-cols-1 gap-2 @[700px]:grid-cols-3">
          {resets.map((r) => (
            <div key={r.id} className="pro-soft flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5">
              <span className="flex min-w-0 items-center gap-2.5">
                <HugeiconsIcon icon={r.icon} size={16} className="shrink-0 opacity-70" />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold">{r.label}</span>
                  <span className="block text-[12px] text-muted">{r.state}</span>
                </span>
              </span>
              <Button size="sm" variant="secondary" isDisabled={r.off} onPress={() => setPendingReset(r.id)}>
                <HugeiconsIcon icon={RotateLeft01Icon} size={14} />
                {r.action}
              </Button>
            </div>
          ))}
        </div>
        {resetStatus ? <p className="text-[12px] text-[var(--success)]">{resetStatus}</p> : null}
      </Card>

      <Modal.Backdrop isOpen={Boolean(pendingReset)} onOpenChange={(open) => !open && !busyReset && setPendingReset(null)}>
        <Modal.Container size="sm">
          <Modal.Dialog aria-label="Confirm reset to Auto" className="pro" data-page="settings">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Back to Auto?</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4 pb-4">
              <p className="text-sm text-muted">
                {pendingReset === 'overview'
                  ? 'Overview goes back to Auto on Phone, Tablet and Desktop, for this layout. Your arrangement is lost.'
                  : pendingReset === 'rooms'
                    ? 'The Rooms page loses its order, hidden rooms and floors, and tile sizes.'
                    : 'Every customised room goes back to Auto.'}
              </p>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" isDisabled={busyReset} onPress={() => setPendingReset(null)}>
                  <HugeiconsIcon icon={Cancel01Icon} size={14} />
                  Cancel
                </Button>
                <Button size="sm" variant="danger" isDisabled={busyReset} onPress={() => void handleConfirmReset()}>
                  <HugeiconsIcon icon={RotateLeft01Icon} size={14} />
                  {busyReset ? 'Resetting…' : 'Reset to Auto'}
                </Button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
