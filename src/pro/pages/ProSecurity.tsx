/**
 * Pro Security page, redesigned in the Security Studio (docs/pro-ui/SECURITY.md, approved by the
 * owner 2026-11-26): the one clear answer first (Slide hero with the Summary line), cameras right
 * below (Stage + filmstrip, live over WebRTC), then the devices that want a look and everything
 * else in tabs (Today is a tab). The same layout on phone and desktop. Loading, empty and
 * "HA unreachable" states as reviewed in the studio's round 6.
 * Since 2026-11-30 every part is a card the user arranges with Customize page (`CustomPage`): Status,
 * Cameras, Today, and each device in its kind's section; "Needs a look" is left to the Status card.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { haWebSocketService } from '@/services/haWebSocket';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import type { ResolvedEntity } from '@/types';
import { ProCameraPlayer } from '../components/security/ProCameraPlayer';
import { useSecurityHome } from '../hooks/useSecurityHome';
import { CameraPickerModal } from '../widgets/cameras/CameraPickerModal';
import { useBoxSize } from '../widgets/shared/useBoxSize';
import { cn } from '@/lib/utils';
import SecurityHero from './security/SecurityHero';
import { Stage, StillView, type CameraViewProps } from './security/CameraStage';
import { KINDS, SecurityTile, sizeOf, TodayList } from './security/SecurityDevices';
import { TILE_SIZES, type TileSize } from '../areas/tileTypes';
import { Boxed } from './layout/Boxed';
import { CustomPage, type PageCard, type PageSection } from './layout/CustomPage';
import { SecurityEmpty, SecurityError, SecurityLoading } from './security/SecurityStates';

const CameraEntities = createContext<Record<string, ResolvedEntity>>({});
const SNAPSHOT_REFRESH_MS = 25_000;

/** A camera on the page: the live WebRTC player for the big view, HA snapshots for thumbnails. */
function LiveView({ c, live, radius, className }: CameraViewProps) {
  const entity = useContext(CameraEntities)[c.entityId];
  if (!entity) return <StillView c={c} live={live} radius={radius} className={className} />;
  return <ProCameraPlayer camera={entity} live={live && c.available} refreshIntervalMs={live ? undefined : SNAPSHOT_REFRESH_MS} className={cn('aspect-video w-full', radius, className)} />;
}

export default function ProSecurity() {
  const { home, act, camerasById, allCameras, isLoading, isEmpty, offline } = useSecurityHome();
  const [pickerOpen, setPickerOpen] = useState(false);
  const box = useBoxSize<HTMLDivElement>({ width: 375, height: 0 });
  const width = box.width;
  const haUrl = useAutoLayoutStore((s) => s.serverUrl);
  // When HA was last reachable, for "showing the last known state from 12:04".
  const lastSeen = useRef(Date.now());
  useEffect(() => {
    if (!offline) lastSeen.current = Date.now();
  });
  const retry = () => {
    const url = haWebSocketService.getCurrentUrl();
    const token = haWebSocketService.getCurrentToken();
    if (url && token) haWebSocketService.connect(url, token, true);
  };

  // A card at full width gets the page's width; in a grid cell, its own.
  const fit = (full: boolean, draw: (w: number) => ReactNode) => (full ? draw(width) : <Boxed>{draw}</Boxed>);
  const sections: PageSection[] = [
    { id: 'status', title: 'Status', bare: true },
    { id: 'cameras', title: 'Cameras', bare: true },
    ...KINDS.map((k) => ({ id: k.kind, title: k.title })),
    { id: 'today', title: 'Today', bare: true }
  ];
  const cards: PageCard[] = [
    { key: 'status', section: 'status', name: 'Status', sizes: ['l'], size: { phone: 'l', wide: 'l' }, full: true, render: (_, full) => fit(full, (w) => <div className="h-full [&>section]:min-h-full"><SecurityHero home={home} width={w} act={act} /></div>) },
    ...(allCameras.length
      ? [{ key: 'cameras', section: 'cameras', name: 'Cameras', sizes: ['w', 'l'], size: { phone: 'l', wide: 'l' }, full: true, fit: true, render: (_, full) => fit(full, (w) => <Stage home={home} width={w} View={LiveView} onChooseCameras={() => setPickerOpen(true)} />) } satisfies PageCard]
      : []),
    ...home.devices.map((d) => ({
      key: d.entityId,
      section: d.kind,
      name: d.name,
      entityId: d.entityId,
      sizes: TILE_SIZES,
      size: { phone: sizeOf(d), wide: sizeOf(d) },
      render: (size: TileSize) => <SecurityTile d={d} size={size} act={act} />
    })),
    { key: 'today', section: 'today', name: 'Today', sizes: ['t', 'l'], size: { phone: 'l', wide: 'l' }, render: (_, full) => (full ? <TodayList home={home} limit={20} /> : <TodayList home={home} limit={100} fill />) }
  ];
  const page = <CustomPage id="security" label="Security" sections={sections} cards={cards} />;

  return (
    <CameraEntities.Provider value={camerasById}>
      <div ref={box.ref} className="min-w-0">
        {isLoading ? <SecurityLoading width={width} /> : isEmpty ? <SecurityEmpty haUrl={haUrl} /> : offline ? <SecurityError lastSeen={lastSeen.current} onRetry={retry}>{page}</SecurityError> : page}
        <CameraPickerModal isOpen={pickerOpen} onOpenChange={setPickerOpen} />
      </div>
    </CameraEntities.Provider>
  );
}
