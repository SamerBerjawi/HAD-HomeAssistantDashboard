/**
 * One grid of Area tiles (batch 6 + Phase 2 TouchSensor, Edit Tile, & Move-to-Section).
 */
import { useEffect, useRef, useState, type LiHTMLAttributes, type ReactNode, type Ref } from 'react';
import { closestCenter, DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { Button, Dropdown, Header, Label } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowExpandIcon,
  DragDropVerticalIcon,
  EyeIcon,
  MoreHorizontalIcon,
  PencilEdit01Icon,
  PinIcon,
  PinOffIcon,
  Tick02Icon,
  ViewOffSlashIcon
} from '@hugeicons/core-free-icons';
import { useUserConfig } from '@/contexts/ConfigContext';
import { cn } from '@/lib/utils';
import { TILE_SIZE_LABEL, TILE_SIZES, type TileSize } from '../tileTypes';
import type { SectionId } from './roomLayout';

export const SPAN: Record<TileSize, string> = { xs: 'col-span-1 row-span-1', s: 'col-span-1 row-span-2', w: 'col-span-2 row-span-2', t: 'col-span-1 row-span-4', l: 'col-span-2 row-span-4' };
const CELLS: Record<TileSize, string> = { xs: '1×½', s: '1×1', w: '2×1', t: '1×2', l: '2×2' };
export const GRID = 'grid grid-flow-dense grid-cols-2 gap-3 @2xl:grid-cols-4 @5xl:grid-cols-6';
const ROW = 68;
const GAP = 12;

/** Columns only, for cards that keep their own height. */
const COLS: Record<TileSize, string> = { xs: 'col-span-1', s: 'col-span-1', w: 'col-span-2', t: 'col-span-1', l: 'col-span-2' };

/** A card that keeps its own height (full width, or a page card that fits its content): it spans as many grid rows as its content needs. */
function FullCell({ className, children, ref, ...rest }: { className?: string; children: ReactNode; ref?: Ref<HTMLLIElement> } & Omit<LiHTMLAttributes<HTMLLIElement>, 'children'>) {
  const inner = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState(4);
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () => setRows(Math.max(1, Math.ceil((el.offsetHeight + GAP) / (ROW + GAP))));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <li ref={ref} {...rest} className={cn('min-w-0', className)} style={{ gridRow: `span ${rows}` }}>
      <div ref={inner}>{children}</div>
    </li>
  );
}

export interface GridEditing {
  name: (key: string) => string;
  onMoveOnto: (key: string, over: string) => void;
  onMoveBy: (key: string, dir: -1 | 1) => void;
  onSize: (key: string, size: TileSize) => void;
  onHide: (key: string) => void;
  /** Concept C only: pin to the top. */
  pinned?: (key: string) => boolean;
  onPin?: (key: string) => void;
  /** Phase 2.3/2.4: Move tile across sections and open per-tile Editor sheet. */
  sections?: readonly { id: SectionId; title: string }[];
  currentSection?: SectionId;
  onMoveToSection?: (key: string, target: SectionId) => void;
  onEditTile?: (key: string) => void;
  hasVisibilityRules?: (key: string) => boolean;
  onEditVisibility?: (key: string) => void;
  /** Page cards: the sizes a card offers (default: all), and full width. */
  sizes?: (key: string) => readonly TileSize[];
  onFull?: (key: string) => void;
  /** Which cards Edit tile… applies to (default: all). */
  canEditTile?: (key: string) => boolean;
}

interface RoomGridProps {
  keys: string[];
  sizeOf: (key: string) => TileSize;
  renderTile: (key: string, size: TileSize) => ReactNode;
  /** Page cards shown across the whole width at their own height. */
  isFull?: (key: string) => boolean;
  /** Page cards whose height follows their content; their size sets only the columns. */
  isFit?: (key: string) => boolean;
  /** Present while editing. */
  editing?: GridEditing;
  className?: string;
}

export function RoomGrid({ keys, sizeOf, renderTile, isFull, isFit, editing, className }: RoomGridProps) {
  const spanOf = (k: string) => (isFull?.(k) ? 'col-span-full' : isFit?.(k) ? COLS[sizeOf(k)] : null);
  if (!editing) {
    return (
      <ul className={cn(GRID, className)} style={{ gridAutoRows: '68px' }}>
        {keys.map((k) =>
          spanOf(k) ? (
            <FullCell key={k} className={spanOf(k)!}>{renderTile(k, sizeOf(k))}</FullCell>
          ) : (
            <li key={k} className={cn(SPAN[sizeOf(k)], 'min-h-0 min-w-0')}>
              {renderTile(k, sizeOf(k))}
            </li>
          )
        )}
      </ul>
    );
  }
  return <EditGrid keys={keys} sizeOf={sizeOf} renderTile={renderTile} isFull={isFull} spanOf={spanOf} editing={editing} className={className} />;
}

function EditGrid({ keys, sizeOf, renderTile, isFull, spanOf, editing, className }: RoomGridProps & { spanOf: (key: string) => string | null; editing: GridEditing }) {
  const { setDragActive } = useUserConfig();
  const [active, setActive] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  useEffect(() => () => setDragActive?.(false), [setDragActive]);
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={(e) => {
        setActive(String(e.active.id));
        setDragActive?.(true);
      }}
      onDragOver={(e) => e.over && e.active.id !== e.over.id && editing.onMoveOnto(String(e.active.id), String(e.over.id))}
      onDragEnd={() => {
        setActive(null);
        setDragActive?.(false);
      }}
      onDragCancel={() => {
        setActive(null);
        setDragActive?.(false);
      }}
      accessibility={{ screenReaderInstructions: { draggable: 'To move a tile, press Space, use the arrow keys, then press Space again to drop it. Escape cancels.' } }}
    >
      {/* No sorting strategy: the grid reflows for real as the order changes, so tiles of different sizes never overlap. */}
      <SortableContext items={keys} strategy={() => null}>
        <ul className={cn(GRID, className)} style={{ gridAutoRows: '68px' }}>
          {keys.map((k, i) => (
            <EditCell key={k} id={k} size={sizeOf(k)} full={isFull?.(k) ?? false} span={spanOf(k)} first={i === 0} last={i === keys.length - 1} editing={editing} dragging={active === k}>
              {renderTile(k, sizeOf(k))}
            </EditCell>
          ))}
        </ul>
      </SortableContext>
      <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' }}>
        {active ? <div className="h-full max-h-[60vh] w-full overflow-hidden scale-[1.03] rounded-[26px] opacity-95 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)]">{renderTile(active, sizeOf(active))}</div> : null}
      </DragOverlay>
    </DndContext>
  );
}

function EditCell({ id, size, full, span, first, last, editing, dragging, children }: { id: string; size: TileSize; full: boolean; span: string | null; first: boolean; last: boolean; editing: GridEditing; dragging: boolean; children: ReactNode }) {
  const { setNodeRef, attributes, listeners } = useSortable({ id });
  const name = editing.name(id);
  const hasRules = editing.hasVisibilityRules?.(id) ?? false;
  const body = (
    <div inert className={cn('w-full opacity-90 saturate-[.85]', !span && 'h-full')}>
      {children}
    </div>
  );
  const chrome = (
    <>
      <div className="pointer-events-none absolute inset-0 rounded-[26px] ring-2 ring-inset ring-[color-mix(in_srgb,var(--accent)_55%,transparent)] [background:color-mix(in_srgb,var(--accent)_6%,transparent)]" />
      {hasRules ? (
        <span className="pointer-events-none absolute bottom-2 left-2 z-10 rounded-full bg-[var(--surface)]/90 px-2 py-0.5 text-[10px] font-medium text-[var(--accent)] shadow-sm">
          Rule
        </span>
      ) : null}
      <div className="absolute -inset-x-2 -top-2 z-10 flex items-center justify-between">
        <span
          {...attributes}
          {...listeners}
          aria-label={`Move ${name}`}
          className="grid size-8 cursor-grab touch-none place-items-center rounded-full bg-[var(--surface)] shadow-md ring-1 ring-black/10 outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] active:cursor-grabbing dark:ring-white/10"
        >
          <HugeiconsIcon icon={DragDropVerticalIcon} size={16} />
        </span>
        <TileEditMenu id={id} name={name} size={size} full={full} first={first} last={last} editing={editing} />
      </div>
    </>
  );
  if (span) {
    return (
      <FullCell ref={setNodeRef} className={cn(span, 'relative', dragging && 'opacity-30')}>
        {body}
        {chrome}
      </FullCell>
    );
  }
  return (
    <li ref={setNodeRef} className={cn(SPAN[size], 'relative min-h-0 min-w-0', dragging && 'opacity-30')}>
      {body}
      {chrome}
    </li>
  );
}

function TileEditMenu({ id, name, size, full, first, last, editing }: { id: string; name: string; size: TileSize; full: boolean; first: boolean; last: boolean; editing: GridEditing }) {
  const choices = editing.sizes?.(id) ?? TILE_SIZES;
  const pinned = editing.pinned?.(id) ?? false;
  const hasRules = editing.hasVisibilityRules?.(id) ?? false;
  const otherSections = (editing.sections ?? []).filter((s) => s.id !== editing.currentSection);
  return (
    <Dropdown>
      <Button isIconOnly size="sm" variant="secondary" aria-label={`Edit ${name}: ${full ? 'Full width' : TILE_SIZE_LABEL[size]}`} className="size-8 min-w-0 rounded-full bg-[var(--surface)] shadow-md ring-1 ring-black/10 dark:ring-white/10">
        <HugeiconsIcon icon={MoreHorizontalIcon} size={17} />
      </Button>
      <Dropdown.Popover placement="bottom end" className="max-h-[65dvh] overflow-y-auto">
        <Dropdown.Menu
          aria-label={`Edit ${name}`}
          onAction={(key) => {
            const k = String(key);
            if (k === 'full') {
              if (!full) editing.onFull?.(id);
            } else if (k.startsWith('size:')) {
              if (full) editing.onFull?.(id);
              editing.onSize(id, k.slice(5) as TileSize);
            }
            if (k === 'full' || k.startsWith('size:')) return;
            if (k.startsWith('move:')) editing.onMoveToSection?.(id, k.slice(5) as SectionId);
            else if (k === 'editTile') editing.onEditTile?.(id);
            else if (k === 'visibility') editing.onEditVisibility?.(id);
            else if (k === 'earlier') editing.onMoveBy(id, -1);
            else if (k === 'later') editing.onMoveBy(id, 1);
            else if (k === 'pin') editing.onPin?.(id);
            else if (k === 'hide') editing.onHide(id);
          }}
        >
          <Dropdown.Section>
            <Header>Size</Header>
            {choices.map((s) => (
              <Dropdown.Item key={s} id={`size:${s}`} textValue={s === size && !full ? `${TILE_SIZE_LABEL[s]}, current size` : TILE_SIZE_LABEL[s]}>
                <HugeiconsIcon icon={Tick02Icon} size={16} className={s === size && !full ? 'shrink-0 text-[var(--accent)]' : 'invisible shrink-0'} aria-hidden="true" />
                <Label>{TILE_SIZE_LABEL[s]}</Label>
                <span className="ml-auto pl-4 text-xs text-muted">{CELLS[s]}</span>
              </Dropdown.Item>
            ))}
            {editing.onFull ? (
              <Dropdown.Item id="full" textValue={full ? 'Full width, current size' : 'Full width'}>
                <HugeiconsIcon icon={full ? Tick02Icon : ArrowExpandIcon} size={16} className={full ? 'shrink-0 text-[var(--accent)]' : 'shrink-0'} aria-hidden="true" />
                <Label>Full width</Label>
                <span className="ml-auto pl-4 text-xs text-muted">↔</span>
              </Dropdown.Item>
            ) : null}
          </Dropdown.Section>
          <Dropdown.Section>
            <Header>Arrange</Header>
            <Dropdown.Item id="earlier" textValue="Move earlier" isDisabled={first}>
              <HugeiconsIcon icon={ArrowLeft01Icon} size={16} className="shrink-0" />
              <Label>Move earlier</Label>
            </Dropdown.Item>
            <Dropdown.Item id="later" textValue="Move later" isDisabled={last}>
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} className="shrink-0" />
              <Label>Move later</Label>
            </Dropdown.Item>
            {editing.onEditTile && (editing.canEditTile?.(id) ?? true) ? (
              <Dropdown.Item id="editTile" textValue="Edit tile">
                <HugeiconsIcon icon={PencilEdit01Icon} size={16} className="shrink-0" />
                <Label>Edit tile…</Label>
              </Dropdown.Item>
            ) : null}
            {editing.onEditVisibility ? (
              <Dropdown.Item id="visibility" textValue="Visibility rules">
                <HugeiconsIcon icon={EyeIcon} size={16} className={hasRules ? 'shrink-0 text-[var(--accent)]' : 'shrink-0'} />
                <Label>{hasRules ? 'Visibility rules (active)…' : 'Visibility rules…'}</Label>
              </Dropdown.Item>
            ) : null}
            {editing.onPin ? (
              <Dropdown.Item id="pin" textValue={pinned ? 'Unpin' : 'Pin to the top'}>
                <HugeiconsIcon icon={pinned ? PinOffIcon : PinIcon} size={16} className="shrink-0" />
                <Label>{pinned ? 'Unpin' : 'Pin to the top'}</Label>
              </Dropdown.Item>
            ) : null}
            <Dropdown.Item id="hide" textValue="Hide">
              <HugeiconsIcon icon={ViewOffSlashIcon} size={16} className="shrink-0" />
              <Label>Hide</Label>
            </Dropdown.Item>
          </Dropdown.Section>
          {editing.onMoveToSection && otherSections.length > 0 ? (
            <Dropdown.Section>
              <Header>Move to section</Header>
              {otherSections.map((sec) => (
                <Dropdown.Item key={sec.id} id={`move:${sec.id}`} textValue={`Move to ${sec.title}`}>
                  <Label>{sec.title}</Label>
                </Dropdown.Item>
              ))}
            </Dropdown.Section>
          ) : null}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
