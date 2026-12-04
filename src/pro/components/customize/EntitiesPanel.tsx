/**
 * Customize › Entities: one searchable list. The eye hides an entity everywhere in HAD (`entities.hiddenEntityIds`);
 * a row opens its name, "display as" and tap confirmation (TileEditSheet).
 */
import { useMemo, useState } from 'react';
import { Button, InputGroup, TextField } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  DashboardSquare01Icon,
  BulbIcon,
  Camera01Icon,
  DashboardSpeed01Icon,
  DoorLockIcon,
  Fan01Icon,
  FlashIcon,
  BlindsIcon,
  MusicNote01Icon,
  PlayIcon,
  PowerSocket01Icon,
  Robot01Icon,
  Search01Icon,
  ThermometerIcon,
  ToggleOnIcon,
  UserIcon
} from '@hugeicons/core-free-icons';
import { useUserConfig } from '@/contexts/ConfigContext';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import type { ResolvedEntity } from '@/types';
import { TileEditSheet } from '../../pages/room/TileEditSheet';
import { SheetFilter } from '../../widgets/shared/sheet/SheetKit';
import { SheetEmbedded } from '../ProSheet';
import { useHub } from './hubStore';
import { EyeToggle } from './Thumbs';

const DOMAINS: { id: string; label: string; icon: IconSvgElement }[] = [
  { id: 'light', label: 'Lights', icon: BulbIcon },
  { id: 'switch', label: 'Switches', icon: PowerSocket01Icon },
  { id: 'climate', label: 'Climate', icon: ThermometerIcon },
  { id: 'cover', label: 'Covers', icon: BlindsIcon },
  { id: 'fan', label: 'Fans', icon: Fan01Icon },
  { id: 'lock', label: 'Locks', icon: DoorLockIcon },
  { id: 'media_player', label: 'Media', icon: MusicNote01Icon },
  { id: 'camera', label: 'Cameras', icon: Camera01Icon },
  { id: 'vacuum', label: 'Vacuums', icon: Robot01Icon },
  { id: 'sensor', label: 'Sensors', icon: DashboardSpeed01Icon },
  { id: 'binary_sensor', label: 'Binary sensors', icon: FlashIcon },
  { id: 'person', label: 'People', icon: UserIcon },
  { id: 'scene', label: 'Scenes', icon: PlayIcon },
  { id: 'script', label: 'Scripts', icon: PlayIcon },
  { id: 'input_boolean', label: 'Helpers', icon: ToggleOnIcon }
];
const ICON = Object.fromEntries(DOMAINS.map((d) => [d.id, d.icon])) as Record<string, IconSvgElement>;
const LISTED = new Set(DOMAINS.map((d) => d.id));
const LIMIT = 80;

const listed = (e: ResolvedEntity) => LISTED.has(e.domain) && !e.disabled_by && !e.entity_category && !e.isDiagnostic;

export function EntitiesPanel() {
  const entities = useAutoLayoutStore((s) => s.resolvedEntities);
  const { config, updateConfig, flushPendingSave } = useUserConfig();
  const go = useHub((s) => s.go);
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('all');
  const [onlyHidden, setOnlyHidden] = useState('all');
  const hidden = new Set(config.entities?.hiddenEntityIds ?? []);
  const all = useMemo(() => Object.values(entities).filter(listed).sort((a, b) => a.name.localeCompare(b.name)), [entities]);
  const q = query.trim().toLowerCase();
  const rows = all.filter(
    (e) =>
      (domain === 'all' || e.domain === domain) &&
      (onlyHidden === 'all' || hidden.has(e.entity_id)) &&
      (!q || e.name.toLowerCase().includes(q) || e.entity_id.includes(q) || (e.area?.name ?? '').toLowerCase().includes(q))
  );

  const setShown = (id: string, shown: boolean) => {
    void Promise.resolve(updateConfig((prev) => {
      const next = new Set(prev.entities?.hiddenEntityIds ?? []);
      if (shown) next.delete(id);
      else next.add(id);
      return { ...prev, entities: { ...prev.entities, hiddenEntityIds: [...next] } };
    })).then(() => flushPendingSave());
    // HAD's store applies config.entities only on load; At Home Cards rebuilds from the config itself.
    (useAutoLayoutStore.getState() as { setEntityHidden?: (id: string, hidden: boolean) => void }).setEntityHidden?.(id, !shown);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] text-muted">The eye hides an entity from every page and card in HAD; Home Assistant keeps it. Tap a row to rename it or change how its tile behaves.</p>
      <TextField aria-label="Search entities" value={query} onChange={setQuery}>
        <InputGroup fullWidth variant="secondary">
          <InputGroup.Prefix>
            <HugeiconsIcon icon={Search01Icon} size={16} />
          </InputGroup.Prefix>
          <InputGroup.Input placeholder="Search by name, room or id" />
        </InputGroup>
      </TextField>
      <div className="flex flex-wrap gap-2">
        <SheetFilter label="Kind" value={domain} onChange={setDomain} options={[{ id: 'all', label: 'All kinds' }, ...DOMAINS.filter((d) => all.some((e) => e.domain === d.id)).map((d) => ({ id: d.id, label: d.label }))]} />
        <SheetFilter label="Show" value={onlyHidden} onChange={setOnlyHidden} options={[{ id: 'all', label: 'Everything' }, { id: 'hidden', label: `Hidden (${hidden.size})` }]} />
      </div>
      <ul className="flex flex-col">
        {rows.slice(0, LIMIT).map((e) => {
          const shown = !hidden.has(e.entity_id);
          return (
            <li key={e.entity_id} className="flex min-h-12 items-center gap-1">
              <Button variant="ghost" onPress={() => go(`entity:${e.entity_id}`)} className="flex h-auto min-w-0 flex-1 items-center justify-start gap-3 rounded-xl px-2 py-1.5 text-left">
                <span className="pro-soft grid size-9 shrink-0 place-items-center rounded-xl" data-page="rooms">
                  <HugeiconsIcon icon={ICON[e.domain] ?? DashboardSquare01Icon} size={17} />
                </span>
                <span className={shown ? 'flex min-w-0 flex-col' : 'flex min-w-0 flex-col opacity-45'}>
                  <span className="truncate text-sm font-medium">{e.name}</span>
                  <span className="truncate text-xs font-normal text-muted">{shown ? e.area?.name ?? e.entity_id : 'Hidden'}</span>
                </span>
              </Button>
              <EyeToggle label={e.name} shown={shown} onChange={(on) => setShown(e.entity_id, on)} />
            </li>
          );
        })}
      </ul>
      {rows.length > LIMIT ? <p className="text-xs text-muted">Showing {LIMIT} of {rows.length}. Search to narrow it down.</p> : rows.length === 0 ? <p className="text-sm text-muted">Nothing matches.</p> : null}
    </div>
  );
}

export function EntityDetail({ entityId }: { entityId: string }) {
  return (
    <SheetEmbedded.Provider value>
      <TileEditSheet entityId={entityId} isOpen onOpenChange={() => {}} />
    </SheetEmbedded.Provider>
  );
}
