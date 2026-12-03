/**
 * The Customize hub (docs/pro-ui/CUSTOMIZE.md, Decision log 2026-12-03): every customization in one HeroUI
 * Drawer, from the right on tablet and desktop, from the bottom on phones. "This page" is filled by the open
 * page through HubPortal; the other views are the shared panels.
 */
import type { ReactNode } from 'react';
import { Button, Drawer } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, Cancel01Icon, PaintBoardIcon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { openTab } from '../../widgets/shared/navigate';
import { EntitiesPanel, EntityDetail } from './EntitiesPanel';
import { HAS_LOOK, LookPanel, SyncPanel } from './hubAdapter';
import { useHub, type HubView } from './hubStore';
import { PagesPanel } from './PagesPanel';
import { RoomDetail, RoomsPanel } from './RoomsPanel';
import { HubRow, PAGE_SCHEMATIC, Schematic } from './Thumbs';

interface Props {
  /** The page on screen, for "This page" and the accent. */
  page: string;
  pageLabel: string;
  darkMode?: boolean;
}

function useTitle(view: HubView, pageLabel: string) {
  const id = view.includes(':') ? view.slice(view.indexOf(':') + 1) : '';
  const room = useAutoLayoutStore((s) => (view.startsWith('room:') ? s.resolvedAreas.find((a) => a.area_id === id)?.name : undefined));
  const entity = useAutoLayoutStore((s) => (view.startsWith('entity:') ? s.resolvedEntities[id]?.name : undefined));
  if (view.startsWith('room:')) return room ?? 'Room';
  if (view.startsWith('entity:')) return entity ?? id;
  return { home: 'Customize', here: pageLabel, pages: 'Pages', rooms: 'Rooms', entities: 'Entities', look: 'Look', sync: 'Devices & sync' }[view as 'home'] ?? 'Customize';
}

function Home({ page, pageLabel }: { page: string; pageLabel: string }) {
  const go = useHub((s) => s.go);
  const rows: { view: HubView; title: string; sub: string; thumb: ReactNode }[] = [
    { view: 'here', title: `This page: ${pageLabel}`, sub: 'Its sections, cards and settings; arrange it on screen', thumb: <Schematic kind={PAGE_SCHEMATIC[page] ?? 'grid'} page={page} /> },
    { view: 'pages', title: 'Pages', sub: 'Which pages are in the menu, and their order', thumb: <Schematic kind="puzzle" page="overview" /> },
    { view: 'rooms', title: 'Rooms', sub: 'Show or hide rooms; names, pictures, readings and entities', thumb: <Schematic kind="rooms" page="rooms" /> },
    { view: 'entities', title: 'Entities', sub: 'Hide an entity everywhere, rename it, change its tile', thumb: <Schematic kind="list" page="energy" /> },
    ...(HAS_LOOK ? [{ view: 'look' as const, title: 'Look', sub: 'Light, dark or follow the system', thumb: <Schematic kind="look" page="media" /> }] : []),
    { view: 'sync', title: 'Devices & sync', sub: 'Phone, tablet and desktop layouts; shared or only yours', thumb: <Schematic kind="devices" page="security" /> }
  ];
  return (
    <div className="flex flex-col gap-1">
      {rows.map((r) => (
        <HubRow key={r.view} title={r.title} sub={r.sub} thumb={r.thumb} onPress={() => go(r.view)} />
      ))}
    </div>
  );
}

function Here() {
  const setSlot = useHub((s) => s.setSlot);
  return (
    <>
      <div ref={setSlot} className="peer flex flex-col gap-6" />
      <p className="hidden text-sm text-muted peer-empty:block">This page has nothing to customize yet. Its look follows your Home Assistant entities.</p>
    </>
  );
}

function View({ view, page, pageLabel }: { view: HubView; page: string; pageLabel: string }) {
  const go = useHub((s) => s.go);
  if (view === 'home') return <Home page={page} pageLabel={pageLabel} />;
  if (view === 'here') return <Here />;
  if (view === 'pages')
    return (
      <PagesPanel
        onOpenPage={(id) => {
          if (id !== page) openTab(id);
          go('here');
        }}
      />
    );
  if (view === 'rooms') return <RoomsPanel />;
  if (view === 'entities') return <EntitiesPanel />;
  if (view === 'look') return <LookPanel />;
  if (view === 'sync') return <SyncPanel />;
  if (view.startsWith('room:')) return <RoomDetail key={view} areaId={view.slice(5)} />;
  if (view.startsWith('entity:')) return <EntityDetail key={view} entityId={view.slice(7)} />;
  return null;
}

export function CustomizeHub({ page, pageLabel, darkMode }: Props) {
  const { open, view, trail, back, close } = useHub();
  const desktop = useMediaQuery('(min-width: 768px)');
  const title = useTitle(view, pageLabel);
  return (
    <Drawer.Backdrop isOpen={open} onOpenChange={(o) => !o && close()}>
      <Drawer.Content placement={desktop ? 'right' : 'bottom'}>
        <Drawer.Dialog
          aria-label="Customize"
          data-page={page}
          className={cn('pro @container flex flex-col', desktop ? 'h-dvh w-[min(34rem,100vw)] max-w-none' : 'max-h-[92dvh] pb-[max(16px,env(safe-area-inset-bottom))]', darkMode && 'dark')}
        >
          {desktop ? null : <Drawer.Handle />}
          <Drawer.Header className="flex flex-row items-center gap-2 px-4 pt-3">
            {trail.length ? (
              <Button isIconOnly size="sm" variant="ghost" aria-label="Back" onPress={back}>
                <HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
              </Button>
            ) : (
              <span className="pro-soft grid size-8 shrink-0 place-items-center rounded-xl">
                <HugeiconsIcon icon={PaintBoardIcon} size={18} />
              </span>
            )}
            <Drawer.Heading className="min-w-0 flex-1 truncate text-lg font-semibold">{title}</Drawer.Heading>
            <Button isIconOnly size="sm" variant="ghost" aria-label="Close" onPress={close}>
              <HugeiconsIcon icon={Cancel01Icon} size={18} />
            </Button>
          </Drawer.Header>
          <Drawer.Body className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-2">
            <View key={view} view={view} page={page} pageLabel={pageLabel} />
          </Drawer.Body>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
}
