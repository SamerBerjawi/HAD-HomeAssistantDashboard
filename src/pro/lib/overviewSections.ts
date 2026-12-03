/**
 * Overview sections (docs/pro-ui/OVERVIEW_REBUILD.md): ids, default order and labels. Each
 * widget names its section; the page shows one tab per section. The old grouped grid's helpers
 * (bento spans, subset reorder, corner snapping) went with it at cutover (Phase 5, 2026-11-20).
 */
import type { OverviewTabId } from './overviewTabs';

/**
 * Five sections, each about one desktop row (owner, 2026-12-03; was 11): what you check first, then
 * what you tap daily, then household status. Ids are older tab ids kept so saved layouts still match;
 * the sections they absorbed are in RETIRED_OVERVIEW_SECTIONS.
 */
export type OverviewSectionId = 'people' | 'rooms' | 'climate' | 'security' | 'media';

/** The old tab id a section borrows its icon from (People: Security, Rooms: Climate). */
export function sectionTab(id: OverviewSectionId): Exclude<OverviewTabId, 'all'> {
  return id === 'people' ? 'security' : id === 'rooms' ? 'climate' : id;
}

export const DEFAULT_OVERVIEW_SECTION_ORDER: readonly OverviewSectionId[] = ['people', 'rooms', 'climate', 'security', 'media'];

export const OVERVIEW_SECTION_LABELS: Record<OverviewSectionId, string> = {
  people: 'At a glance',
  rooms: 'Rooms & lights',
  climate: 'Climate & energy',
  security: 'Security',
  media: 'Home & devices'
};

/** Section ids merged away on 2026-12-03 and where a saved layout's cards in them now go. */
export const RETIRED_OVERVIEW_SECTIONS: Readonly<Record<string, OverviewSectionId>> = {
  lights: 'rooms',
  energy: 'climate',
  cameras: 'security',
  openings: 'security',
  switches: 'media',
  vacuums: 'media'
};
