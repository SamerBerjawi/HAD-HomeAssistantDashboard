/**
 * Customize › Rooms: every room as its picture (or its icon on its colour) with an eye, by floor; a room opens
 * its name, look, readings and quick actions (RoomSettingsSheet) and which entities it shows (RoomEntitiesSheet).
 */
import { useMemo } from 'react';
import { Button } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { useUserConfig } from '@/contexts/ConfigContext';
import { resolveHAImageUrl } from '@/services/haImageService';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import type { ResolvedArea } from '@/types';
import { buildAreaTiles } from '../../areas/ha/haRoomTiles';
import { RoomSettingsSheet } from '../../pages/rooms/RoomSettingsSheet';
import { RoomEntitiesSheet } from '../../pages/room/RoomEntitiesSheet';
import { areaIcon } from '../../widgets/areas/concepts/shared';
import { openArea } from '../../widgets/shared/navigate';
import { useHaPicture } from '../../widgets/shared/useHaPicture';
import { SheetEmbedded } from '../ProSheet';
import { useHub } from './hubStore';
import { THUMB_GRID, ThumbCard } from './Thumbs';

type Override = NonNullable<NonNullable<ReturnType<typeof useUserConfig>['config']['rooms']>['areaOverrides']>[string] | undefined;

function roomLook(area: ResolvedArea, o: Override) {
  return {
    name: o?.customName || o?.name || area.name,
    picture: (o?.backgroundImageUrl !== undefined ? o.backgroundImageUrl : o?.picture !== undefined ? o.picture : area.picture) || null,
    color: o?.customColor || o?.color || area.color || null,
    icon: areaIcon({ icon: o?.customIcon || o?.icon || area.icon || '', name: area.name })
  };
}

function RoomThumb({ area, o }: { area: ResolvedArea; o: Override }) {
  const look = roomLook(area, o);
  const picture = useHaPicture(look.picture);
  return (
    <span className="pro relative grid aspect-[3/2] w-full place-items-center overflow-hidden rounded-xl" data-page="rooms" style={{ background: look.color ? `color-mix(in oklab, ${look.color} 22%, transparent)` : 'var(--pro-accent-soft)' }} aria-hidden>
      {picture ? <img src={picture} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" /> : <HugeiconsIcon icon={look.icon} size={26} style={{ color: look.color ?? 'var(--pro-accent-soft-fg)' }} />}
    </span>
  );
}

export function RoomsPanel() {
  const areas = useAutoLayoutStore((s) => s.resolvedAreas);
  const { config, updateConfig, flushPendingSave } = useUserConfig();
  const go = useHub((s) => s.go);
  const overrides = config.rooms?.areaOverrides ?? {};
  const hidden = new Set(config.rooms?.hiddenAreas ?? []);
  const floors = useMemo(() => {
    const byFloor = new Map<string, { name: string; level: number; areas: ResolvedArea[] }>();
    for (const a of areas) {
      const key = a.floor?.floor_id ?? '';
      const f = byFloor.get(key) ?? { name: a.floor?.name ?? 'Other rooms', level: a.floor ? a.floor.level ?? 0 : Number.MAX_SAFE_INTEGER, areas: [] };
      f.areas.push(a);
      byFloor.set(key, f);
    }
    return [...byFloor.values()].sort((x, y) => x.level - y.level);
  }, [areas]);
  const setShown = (id: string, shown: boolean) =>
    void Promise.resolve(updateConfig((prev) => {
      const next = new Set(prev.rooms?.hiddenAreas ?? []);
      if (shown) next.delete(id);
      else next.add(id);
      return { ...prev, rooms: { ...prev.rooms, hiddenAreas: [...next] } };
    })).then(() => flushPendingSave());

  if (areas.length === 0) return <p className="text-sm text-muted">No rooms yet. Areas you create in Home Assistant show up here.</p>;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[13px] text-muted">The eye takes a room off the Rooms page; its page still opens from links. Tap a room for its name, picture, readings and entities.</p>
      {floors.map((f) => (
        <section key={f.name} aria-label={f.name} className="flex flex-col gap-1.5">
          <h3 className="px-1 text-xs font-semibold text-muted">{f.name}</h3>
          <div className={THUMB_GRID}>
            {f.areas.map((a) => (
              <ThumbCard
                key={a.area_id}
                title={roomLook(a, overrides[a.area_id]).name}
                thumb={<RoomThumb area={a} o={overrides[a.area_id]} />}
                shown={!hidden.has(a.area_id)}
                onToggle={(on) => setShown(a.area_id, on)}
                onPress={() => go(`room:${a.area_id}`)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** One room's options, the same sheets the room page opens, shown inside the hub. */
export function RoomDetail({ areaId }: { areaId: string }) {
  const area = useAutoLayoutStore((s) => s.resolvedAreas.find((a) => a.area_id === areaId) ?? null);
  const serverUrl = useAutoLayoutStore((s) => s.serverUrl);
  const { config } = useUserConfig();
  const close = useHub((s) => s.close);
  const auto = useMemo(() => new Set(area ? buildAreaTiles(area, { picture: (p) => resolveHAImageUrl(p, serverUrl) || null }).map((t) => t.entityId) : []), [area, serverUrl]);
  if (!area) return <p className="text-sm text-muted">This room is gone from Home Assistant.</p>;
  return (
    <SheetEmbedded.Provider value>
      <div className="flex flex-col gap-6">
        <Button
          variant="secondary"
          onPress={() => {
            close();
            openArea(areaId);
          }}
          className="gap-1.5 self-start rounded-full"
        >
          Open the room to arrange its tiles
          <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
        </Button>
        <RoomSettingsSheet areaId={areaId} isOpen onOpenChange={() => {}} />
        <RoomEntitiesSheet areaId={areaId} areaName={roomLook(area, config.rooms?.areaOverrides?.[areaId]).name} isOpen onOpenChange={() => {}} autoTileEntityIds={auto} />
      </div>
    </SheetEmbedded.Provider>
  );
}
