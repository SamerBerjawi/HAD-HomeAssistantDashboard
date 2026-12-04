/**
 * A page made of cards the user can arrange, the Room page's editor for every other page (owner,
 * 2026-11-30): Customize page, then per card size (the room sizes it offers, or Full width), move,
 * hide, visibility rules and Move to section; sections move, rename and come and go like a room's.
 * One layout per device, saved like a room's under `proAreaLayouts['page:<id>']`.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Button, InputGroup, Modal, TextField } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { DashboardSquareEditIcon, PlusSignIcon } from '@hugeicons/core-free-icons';
import { useUserConfig } from '@/contexts/ConfigContext';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { cn } from '@/lib/utils';
import type { TileSize } from '../../areas/tileTypes';
import { useAreaLayout } from '../../areas/page/useAreaLayout';
import { RoomGrid } from '../../areas/page/RoomGrid';
import { HiddenTray } from '../../areas/page/RoomEditParts';
import { gridEditing, SectionHeading } from '../../areas/page/pageKit';
import {
  createRoomSection,
  deleteRoomSection,
  editableRoomSections,
  isCustomRoomSection,
  renameRoomSection,
  roomSectionTitle,
  toggleFull,
  visibleSections,
  type AreaDevice,
  type RoomItem,
  type SectionId
} from '../../areas/page/roomLayout';
import { ProEditBar } from '../../components/ProEditBar';
import { CardsHubPanel } from '../../components/customize/CardsHubPanel';
import { openCustomize } from '../../components/customize/hubStore';
import { HubPortal } from '../../components/customize/HubPortal';
import { VisibilityEditorSheet } from '../../components/VisibilityEditorSheet';
import { useDeviceType } from '../../hooks/useDeviceType';
import { useLayoutScope } from '../../hooks/useLayoutScope';
import { evaluateVisibility, withUpdatedRule } from '../../lib/visibilityRules';
import { useProEditChrome } from '../../store/useProEditChrome';
import { TileEditSheet } from '../room/TileEditSheet';

export interface PageCard {
  key: string;
  section: SectionId;
  name: string;
  /** The sizes its design supports, smallest first. */
  sizes: readonly TileSize[];
  size: { phone: TileSize; wide: TileSize };
  /** Starts across the whole width at its own height. */
  full?: boolean;
  /** Keeps its content's height at any size (charts, lists): the size sets only its width. */
  fit?: boolean;
  /** One entity's card: Edit tile… opens its name and options. */
  entityId?: string;
  render: (size: TileSize, full: boolean) => ReactNode;
}

export interface PageSection {
  id: SectionId;
  title: string;
  /** No heading outside edit mode (a hero). */
  bare?: boolean;
}

/** Wide, self-sized cards (a chart, a list) that start full width; the user can narrow them to two columns. */
export const wideCard = (key: string, section: SectionId, name: string, node: ReactNode): PageCard => ({ key, section, name, sizes: ['w'], size: { phone: 'w', wide: 'w' }, full: true, fit: true, render: () => node });

const DEVICE_MAX_WIDTH: Record<AreaDevice, number | undefined> = { phone: 430, tablet: 1024, desktop: undefined };
const same = <T,>(l: T) => l;

export function CustomPage({ id, label, sections, cards, header }: { id: string; label: string; sections: readonly PageSection[]; cards: readonly PageCard[]; header?: ReactNode }) {
  const { device: viewDevice, detected, pinned, setPinned } = useDeviceType();
  const [editingDevice, setEditingDevice] = useState<AreaDevice | null>(null);
  const device: AreaDevice = editingDevice ?? viewDevice;
  const { scope, setAdminTarget, toggleShareEnabled, forkToPersonal, revertToShared } = useLayoutScope();
  const { currentUser } = useUserConfig();
  const entities = useAutoLayoutStore((s) => s.resolvedEntities);

  const sectionIds = useMemo(() => sections.map((s) => s.id), [sections.map((s) => s.id).join()]);
  const itemsKey = cards.map((c) => `${c.key}:${c.section}:${c.size.phone}${c.size.wide}:${c.full ? 1 : 0}`).join('|');
  const items = useMemo<RoomItem[]>(() => cards.map(({ key, section, size, full }) => ({ key, section, size, full })), [itemsKey]);
  const byKey = useMemo(() => new Map(cards.map((c) => [c.key, c])), [cards]);
  const editor = useAreaLayout('page:' + id, items, device, same, sectionIds);
  const l = editor.layout;

  const setEditingPage = useProEditChrome((s) => s.setEditingPage);
  useEffect(() => setEditingPage(editor.editing ? 'page' : null), [editor.editing, setEditingPage]);
  useEffect(() => () => setEditingPage(null), [setEditingPage]);
  useEffect(() => {
    if (!editor.editing) setEditingDevice(null);
  }, [editor.editing]);

  const [editTile, setEditTile] = useState<string | null>(null);
  const [ruleTarget, setRuleTarget] = useState<{ scope: 'section' | 'card'; id: string; label: string } | null>(null);
  const [sectionDialog, setSectionDialog] = useState<{ mode: 'create' } | { mode: 'rename'; id: SectionId } | null>(null);
  const [sectionName, setSectionName] = useState('');

  const name = (k: string) => byKey.get(k)?.name ?? k;
  const titleOf = (sid: SectionId) => (isCustomRoomSection(l, sid) ? roomSectionTitle(l, sid) : sections.find((s) => s.id === sid)?.title ?? sid);
  const ctx = { entities, device, user: currentUser ? { id: currentUser.id, isAdmin: currentUser.isAdmin } : null, isActive: false };
  const shown = (editor.editing ? editableRoomSections(l) : visibleSections(l))
    .map((s) => ({ ...s, keys: s.keys.filter((k) => byKey.has(k) && (editor.editing || evaluateVisibility(l.cardRules?.[k], ctx))) }))
    .filter((s) => (editor.editing ? s.keys.length > 0 || isCustomRoomSection(l, s.id) : s.keys.length > 0 && evaluateVisibility(l.sectionRules?.[s.id], ctx)));
  const choices = shown.map((s) => ({ id: s.id, title: titleOf(s.id) }));
  const sizeOf = (k: string): TileSize => {
    const card = byKey.get(k);
    const size = l.sizes[k];
    return card && !card.sizes.includes(size) ? card.sizes[card.sizes.length - 1] : size;
  };
  const isFull = (k: string) => Boolean(l.full?.includes(k));

  const submitSection = () => {
    const clean = sectionName.trim();
    if (!clean || !sectionDialog) return;
    editor.update((x) => (sectionDialog.mode === 'create' ? createRoomSection(x, clean).layout : renameRoomSection(x, sectionDialog.id, clean)));
    setSectionDialog(null);
  };

  return (
    <div className={cn('mx-auto w-full @container', editor.editing && 'pb-24')} style={{ maxWidth: editor.editing ? DEVICE_MAX_WIDTH[device] : undefined }}>
      <div className="mb-4 flex min-h-9 items-center gap-2">
        <div className="min-w-0 flex-1">{header}</div>
        {editor.editing ? (
          <Button size="sm" variant="secondary" onPress={() => { setSectionName(''); setSectionDialog({ mode: 'create' }); }} className="h-8 gap-1.5 rounded-full px-3 text-xs">
            <HugeiconsIcon icon={PlusSignIcon} size={14} />
            New section
          </Button>
        ) : (
          <Button size="sm" variant="tertiary" onPress={() => openCustomize('here')} aria-label="Customize this page">
            <HugeiconsIcon icon={DashboardSquareEditIcon} size={16} />
            Customize
          </Button>
        )}
      </div>
      <HiddenTray editor={editor} name={name} />
      <HubPortal>
        <CardsHubPanel editor={editor} page={id} name={name} titleOf={titleOf} has={(k) => byKey.has(k)} arrangeLabel={`Arrange ${label}`} noun="Cards" />
      </HubPortal>
      {shown.map((s, i) => {
        const sec = sections.find((x) => x.id === s.id);
        const custom = isCustomRoomSection(l, s.id);
        return (
          <section key={s.id} id={`page-section-${s.id}`} aria-label={titleOf(s.id)} className="mb-6 scroll-mt-32">
            {editor.editing || !sec?.bare ? (
              <SectionHeading
                id={s.id}
                title={titleOf(s.id)}
                editor={editor}
                index={i}
                count={shown.length}
                isCustom={custom}
                hasVisibilityRules={Boolean(l.sectionRules?.[s.id]?.length)}
                onEditVisibility={() => setRuleTarget({ scope: 'section', id: s.id, label: `${titleOf(s.id)} section` })}
                onRename={custom ? () => { setSectionName(titleOf(s.id)); setSectionDialog({ mode: 'rename', id: s.id }); } : undefined}
                onDelete={custom ? () => editor.update((x) => deleteRoomSection(x, s.id, items)) : undefined}
              />
            ) : null}
            {s.keys.length === 0 ? (
              <div className="flex min-h-20 items-center justify-center rounded-2xl border border-dashed border-[color-mix(in_srgb,currentColor_18%,transparent)] p-4 text-center text-xs text-muted">
                Empty section: open any card’s “⋯” menu and choose Move to section.
              </div>
            ) : (
              <RoomGrid
                keys={s.keys}
                sizeOf={sizeOf}
                isFull={isFull}
                isFit={(k) => Boolean(byKey.get(k)?.fit)}
                renderTile={(k, size) => byKey.get(k)!.render(size, isFull(k))}
                editing={
                  editor.editing
                    ? {
                        ...gridEditing(editor, name, false, {
                          items,
                          sections: choices,
                          currentSection: s.id,
                          onEditTile: setEditTile,
                          hasVisibilityRules: (k) => Boolean(l.cardRules?.[k]?.length),
                          onEditVisibility: (k) => setRuleTarget({ scope: 'card', id: k, label: name(k) })
                        }),
                        sizes: (k) => byKey.get(k)?.sizes ?? [],
                        canEditTile: (k) => Boolean(byKey.get(k)?.entityId),
                        onFull: (k) => editor.update((x) => toggleFull(x, k))
                      }
                    : undefined
                }
              />
            )}
          </section>
        );
      })}

      {editor.editing ? (
        <ProEditBar
          pageLabel={label}
          editingDevice={device}
          detectedDevice={detected}
          pinnedDevice={pinned}
          scope={scope}
          mode={editor.mode}
          isDirty={editor.dirty}
          canUndo={editor.canUndo}
          canRedo={editor.canRedo}
          onUndo={editor.undo}
          onRedo={editor.redo}
          onCancel={editor.cancel}
          onSave={editor.save}
          onReset={editor.reset}
          onSelectEditingDevice={setEditingDevice}
          onSetPinnedDevice={setPinned}
          onCopyFrom={editor.copyFromDevice}
          onAdminTargetChange={(target) => {
            editor.cancel();
            setAdminTarget(target);
          }}
          onToggleShare={(enabled) => void toggleShareEnabled(enabled)}
          onForkToPersonal={() => {
            editor.cancel();
            void forkToPersonal();
          }}
          onRevertToShared={() => {
            editor.cancel();
            void revertToShared();
          }}
          onResetToAuto={() => void editor.resetToAuto()}
        />
      ) : null}

      <TileEditSheet entityId={editTile ? byKey.get(editTile)?.entityId ?? null : null} isOpen={Boolean(editTile)} onOpenChange={(open) => !open && setEditTile(null)} />
      <VisibilityEditorSheet
        isOpen={Boolean(ruleTarget)}
        onOpenChange={(open) => !open && setRuleTarget(null)}
        page="rooms"
        allowActiveOnly={false}
        targetLabel={ruleTarget?.label ?? ''}
        rules={(ruleTarget?.scope === 'section' ? l.sectionRules : l.cardRules)?.[ruleTarget?.id ?? ''] ?? []}
        onSave={(next) => {
          if (!ruleTarget) return;
          editor.update((x) => (ruleTarget.scope === 'section' ? { ...x, sectionRules: withUpdatedRule(x.sectionRules, ruleTarget.id, next) } : { ...x, cardRules: withUpdatedRule(x.cardRules, ruleTarget.id, next) }));
        }}
      />
      <Modal.Backdrop isOpen={Boolean(sectionDialog)} onOpenChange={(open) => !open && setSectionDialog(null)}>
        <Modal.Container size="sm">
          <Modal.Dialog aria-label={sectionDialog?.mode === 'rename' ? 'Rename section' : 'New section'} className="pro">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{sectionDialog?.mode === 'rename' ? 'Rename section' : 'New section'}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-3 pb-4">
              <TextField aria-label="Section title" value={sectionName} onChange={setSectionName} autoFocus>
                <InputGroup fullWidth variant="secondary">
                  <InputGroup.Input placeholder="e.g. Front of the house" onKeyDown={(e) => e.key === 'Enter' && submitSection()} />
                </InputGroup>
              </TextField>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="ghost" onPress={() => setSectionDialog(null)}>
                Cancel
              </Button>
              <Button variant="primary" onPress={submitSection} isDisabled={!sectionName.trim()}>
                {sectionDialog?.mode === 'rename' ? 'Rename' : 'Add'}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
