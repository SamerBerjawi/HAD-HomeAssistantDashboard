/**
 * The Overview's part of the Customize hub: Arrange on page, every widget as a picture with its eye (by section),
 * a picture per design where a widget has several, then sections & header (OverviewOptionsSheet, embedded).
 */
import { CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';
import type { OverviewLayoutApi } from '../../hooks/useOverviewLayout';
import { DEVICE_COLUMNS, hideWidget, sectionTitleOf, showWidget, withWidgetStyle, type AnyOverviewSectionId, type DeviceType } from '../../lib/overviewLayout';
import { WIDGET_LAYOUT_INFO, WIDGETS } from '../../widgets/registry';
import { resolveDesign } from '../../widgets/types';
import { OverviewOptionsSheet } from '../overviewNext/OverviewOptionsSheet';
import { ArrangeButton } from './HubButtons';
import { Schematic, THUMB_GRID, ThumbCard, type SchematicKind } from './Thumbs';

const DESIGN_PICTURES: SchematicKind[] = ['card', 'chart', 'list', 'grid'];

interface Props {
  api: OverviewLayoutApi;
  device: DeviceType;
  renameTargetId: AnyOverviewSectionId | null;
  onClearRenameTarget: () => void;
}

export function OverviewHubPanel({ api, device, renameTargetId, onClearRenameTarget }: Props) {
  const l = api.layout;
  const cols = DEVICE_COLUMNS[device];
  const info = new Map(WIDGET_LAYOUT_INFO.map((w) => [w.id, w]));
  const groups = l.sectionOrder
    .map((sec) => ({ sec, title: sectionTitleOf(l, sec), widgets: WIDGETS.filter((w) => (l.sectionOverrides?.[w.id] ?? w.section) === sec) }))
    .filter((g) => g.widgets.length > 0);
  const toggle = (id: string, on: boolean) => {
    const w = info.get(id);
    if (w) api.apply((x) => (on ? showWidget(x, w, cols) : hideWidget(x, w, cols)));
  };
  const styled = WIDGETS.filter((w) => (w.designs?.length ?? 0) > 1);

  return (
    <>
      {api.isEditing ? null : <ArrangeButton onArrange={api.begin} label="Arrange the Overview" />}
      <section aria-label="Widgets" className="flex flex-col gap-4">
        <p className="text-[13px] text-muted">Tap the eye to show or hide a widget on this {device}. Hidden widgets come back at the end of their section.</p>
        {groups.map((g) => (
          <div key={g.sec} className="flex flex-col gap-1.5">
            <h3 className="px-1 text-xs font-semibold text-muted">{g.title}</h3>
            <div className={THUMB_GRID}>
              {g.widgets.map((w) => (
                <ThumbCard key={w.id} title={w.title} thumb={<Schematic kind="card" icon={w.icon} page="overview" />} shown={!l.hidden.includes(w.id)} onToggle={(on) => toggle(w.id, on)} />
              ))}
            </div>
          </div>
        ))}
      </section>
      {styled.map((w) => {
        const current = resolveDesign(w, l.styles?.[w.id])?.id;
        return (
          <section key={w.id} aria-label={`${w.title} design`} className="flex flex-col gap-1.5">
            <h3 className="px-1 text-xs font-semibold text-muted">{w.title} design</h3>
            <div className={THUMB_GRID}>
              {w.designs!.map((d, i) => (
                <ThumbCard
                  key={d.id}
                  title={d.name}
                  sub={d.id === current ? 'In use' : d.description}
                  thumb={<Schematic kind={DESIGN_PICTURES[i % DESIGN_PICTURES.length]} icon={d.id === current ? CheckmarkCircle02Icon : w.icon} page="overview" />}
                  onPress={() => api.apply((x) => withWidgetStyle(x, w.id, d.id))}
                />
              ))}
            </div>
          </section>
        );
      })}
      <OverviewOptionsSheet
        isOpen
        onOpenChange={() => {}}
        layout={l}
        device={device}
        widgets={WIDGET_LAYOUT_INFO}
        renameTargetId={renameTargetId}
        onClearRenameTarget={onClearRenameTarget}
        onUpdateLayout={api.apply}
      />
    </>
  );
}
