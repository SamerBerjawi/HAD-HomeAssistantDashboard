/**
 * An At Home widget card shrunk in HA's Layout tab: one row (any width) or 3 columns by 2 rows.
 * A tile like HA's own: the widget's icon, its title when there is room, and its headline; a tap
 * opens the widget's details sheet. Larger boxes keep the widget's own design.
 */
import { Button } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Glass } from '../../../src/pro/areas/tiles/ambient/ambientKit';
import type { WidgetDefinition } from '../../../src/pro/widgets/types';
import { cn } from '@/lib/utils';

/**
 * HA rows are 56 px with 8 px gaps; widget designs need 3 rows and ~4 of 12 columns. Smaller: a row
 * when one row high, else a stacked tile. Under ~120 px wide (3 columns) a row is the icon alone, as HA's tile card does.
 */
export const tileShape = (width: number, height: number) => (height < 100 ? 'row' : height < 170 || width < 150 ? 'stacked' : null);

export function WidgetTile<M>({ widget, model, width, height, onOpen }: { widget: WidgetDefinition<M>; model: M; width: number; height: number; onOpen: () => void }) {
  const shape = tileShape(width, height);
  const attention = widget.attention?.(model);
  const value = attention?.label ?? widget.value?.(model) ?? widget.subtitle?.(model) ?? '';
  const named = shape === 'stacked' || width >= 150;
  const iconOnly = shape === 'row' && width < 120;
  return (
    <Glass label={widget.title}>
      <Button
        variant="ghost"
        aria-label={`Open ${widget.title} details: ${value}`}
        onPress={onOpen}
        className={cn('h-full w-full min-w-0 justify-start rounded-[inherit] p-0 text-inherit', iconOnly ? 'justify-center' : shape === 'row' ? 'flex-row items-center gap-2.5 px-3' : 'flex-col items-start gap-1 p-3')}
      >
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', attention ? (attention.tone === 'danger' ? 'bg-danger/15 text-danger' : 'bg-warning/15 text-warning') : 'bg-accent/15 text-accent')}>
          <HugeiconsIcon icon={widget.icon} size={20} strokeWidth={2} />
        </span>
        {!iconOnly && <span className={cn('flex min-w-0 flex-col text-left', shape === 'stacked' && 'mt-auto w-full')}>
          {named && <span className="truncate text-[14px] font-semibold leading-tight">{widget.title}</span>}
          <span className={cn('truncate tabular-nums leading-tight', named ? 'text-[12px] opacity-65' : 'text-[14px] font-semibold', attention && (attention.tone === 'danger' ? 'text-danger opacity-100' : 'text-warning opacity-100'))}>{value}</span>
        </span>}
      </Button>
    </Glass>
  );
}
