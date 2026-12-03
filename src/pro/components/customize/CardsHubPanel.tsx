/**
 * A room's tiles or a page's cards in the Customize hub: Arrange on page, then each card as a picture with its eye,
 * by section. Shared by RoomPage and CustomPage (both keep their layout in `useAreaLayout`).
 */
import type { AreaLayoutEditor } from '../../areas/page/useAreaLayout';
import { hide, show, type SectionId } from '../../areas/page/roomLayout';
import { ArrangeButton } from './HubButtons';
import { Schematic, THUMB_GRID, ThumbCard } from './Thumbs';

interface Props {
  editor: AreaLayoutEditor;
  page: string;
  name: (key: string) => string;
  titleOf: (section: SectionId) => string;
  /** Only keys the page can draw. */
  has?: (key: string) => boolean;
  arrangeLabel: string;
  noun: string;
}

export function CardsHubPanel({ editor, page, name, titleOf, has = () => true, arrangeLabel, noun }: Props) {
  const l = editor.layout;
  const groups = l.sectionOrder.map((id) => ({ id, keys: (l.order[id] ?? []).filter(has) })).filter((g) => g.keys.length > 0);
  return (
    <>
      {editor.editing ? null : <ArrangeButton onArrange={editor.begin} label={arrangeLabel} />}
      {groups.length ? (
        <section aria-label={noun} className="flex flex-col gap-4">
          <p className="text-[13px] text-muted">Tap the eye to show or hide a {noun.toLowerCase().replace(/s$/, '')} on this screen size. Arrange to move and resize them.</p>
          {groups.map((g) => (
            <div key={g.id} className="flex flex-col gap-1.5">
              <h3 className="px-1 text-xs font-semibold text-muted">{titleOf(g.id)}</h3>
              <div className={THUMB_GRID}>
                {g.keys.map((k) => (
                  <ThumbCard key={k} title={name(k)} thumb={<Schematic kind="card" page={page} />} shown={!l.hidden.includes(k)} onToggle={(on) => editor.apply((x) => (on ? show(x, k) : hide(x, k)))} />
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : null}
    </>
  );
}
