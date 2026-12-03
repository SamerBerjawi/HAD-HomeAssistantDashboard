/**
 * Customize › Pages: every page as a picture with its eye, dragged by its handle to reorder within its group.
 */
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { HugeiconsIcon } from '@hugeicons/react';
import { DragDropVerticalIcon } from '@hugeicons/core-free-icons';
import type { SidebarNavItem } from '../../ui/untitledui/SidebarSectionDividers';
import { usePagesSetting } from './hubAdapter';
import { PAGE_SCHEMATIC, Schematic, THUMB_GRID, ThumbCard } from './Thumbs';

function PageThumb({ item, shown, locked, onToggle, onOpen }: { item: SidebarNavItem; shown: boolean; locked: boolean; onToggle: (on: boolean) => void; onOpen?: () => void }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: item.id, disabled: locked });
  const style = { transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, transition, zIndex: isDragging ? 2 : undefined };
  return (
    <div ref={setNodeRef} style={style}>
      <ThumbCard
        title={item.label}
        sub={item.id === 'overview' || item.id === 'home' ? 'Always first' : undefined}
        thumb={<Schematic kind={PAGE_SCHEMATIC[item.id] ?? 'grid'} page={item.id} />}
        shown={shown}
        onToggle={locked ? undefined : onToggle}
        onPress={onOpen}
        corner={
          locked ? null : (
            <span {...attributes} {...listeners} aria-label={`Move ${item.label}`} className="grid size-8 cursor-grab touch-none place-items-center rounded-full bg-[var(--surface)]/90 text-muted shadow-sm">
              <HugeiconsIcon icon={DragDropVerticalIcon} size={16} />
            </span>
          )
        }
      />
    </div>
  );
}

export function PagesPanel({ onOpenPage }: { onOpenPage?: (id: string) => void }) {
  const pages = usePagesSetting();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id || pages.locked.has(String(over.id))) return;
    pages.setOrder(
      pages.groups.flatMap((g) => {
        const ids = g.items.map((i) => i.id);
        const from = ids.indexOf(String(active.id));
        const to = ids.indexOf(String(over.id));
        return from >= 0 && to >= 0 ? arrayMove(ids, from, to) : ids;
      })
    );
  };
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[13px] text-muted">
        {pages.note ?? 'Tap the eye to take a page out of the menu; nothing on it is deleted. Drag the handle to reorder. Tap a page for its own options.'}
      </p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        {pages.groups.map((g) => (
          <section key={g.label} aria-label={g.label} className="flex flex-col gap-1.5">
            <h3 className="px-1 text-xs font-semibold text-muted">{g.label}</h3>
            <SortableContext items={g.items.map((i) => i.id)} strategy={rectSortingStrategy}>
              <div className={THUMB_GRID}>
                {g.items.map((item) => (
                  <PageThumb
                    key={item.id}
                    item={item}
                    shown={!pages.hidden.has(item.id)}
                    locked={pages.locked.has(item.id)}
                    onToggle={(on) => pages.setShown(item.id, on)}
                    onOpen={onOpenPage ? () => onOpenPage(item.id) : undefined}
                  />
                ))}
              </div>
            </SortableContext>
          </section>
        ))}
      </DndContext>
    </div>
  );
}
