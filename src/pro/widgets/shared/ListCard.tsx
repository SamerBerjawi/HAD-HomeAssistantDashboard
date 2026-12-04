/**
 * The frame of the AHC list cards (Sensors, Controls, Calendar, To-do, Attention): icon and title on top,
 * rows that scroll under a fade, and a line of its own when there is nothing to list.
 */
import type { ReactNode } from 'react';
import { ScrollShadow } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { WidgetSurface } from './WidgetSurface';

export function ListCard({ title, icon, aside, empty, children }: { title: string; icon: IconSvgElement; aside?: ReactNode; empty?: string | false; children?: ReactNode }) {
  return (
    <WidgetSurface label={title} className="bg-[var(--surface)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
      <div className="flex h-full min-h-0 flex-col gap-1 p-3">
        <header className="flex min-w-0 items-center gap-2 px-1">
          <HugeiconsIcon icon={icon} size={18} className="shrink-0 text-muted" />
          <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h3>
          {aside}
        </header>
        {empty ? (
          <p className="mt-auto px-1 text-sm text-muted">{empty}</p>
        ) : (
          <ScrollShadow hideScrollBar className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
            <ul className="flex flex-col">{children}</ul>
          </ScrollShadow>
        )}
      </div>
    </WidgetSurface>
  );
}

/** Opens HA's more-info dialog for an entity (At Home cards; HAD has no listener and ignores it). */
export function openMoreInfo(from: Element | null | undefined, entityId: string) {
  from?.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId } }));
}

/** Goes to a Home Assistant page the way HA's own navigate() does. */
export function openHAPath(path: string) {
  history.pushState(null, '', path);
  window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
}
