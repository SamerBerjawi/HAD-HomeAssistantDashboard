# Customize hub: audit and proposal

Status: BUILT (2026-12-03). Owner approved the proposal ("build it all"); element choices are in the DESIGN.md Decision log.

## 0. What was built

- `src/pro/components/customize/`: `CustomizeHub` (HeroUI Drawer, right on tablet/desktop, bottom on phones), `hubStore` (open, view, trail, the "This page" slot), `HubPortal` (a page renders its own options into the hub; `ProSheet` shows as a plain section there via `SheetEmbedded`), `Thumbs` (SVG schematics, `ThumbCard`, the eye `EyeToggle`), panels `PagesPanel`, `RoomsPanel` / `RoomDetail`, `EntitiesPanel` / `EntityDetail`, `OverviewHubPanel`, `CardsHubPanel`, and `hubAdapter` (HAD: menu pages, Look, Devices & sync).
- Doors: sidebar and phone More sheet "Customize"; each page's own "Customize" button (Overview toolbar, Rooms ⋮ and explorer, room page, every `CustomPage`, Media); Settings links to it. Arranging stays on the page ("Arrange …" in the hub starts edit mode).
- Outside edit mode the hub saves at once (`apply` on `useOverviewLayout` / `useAreaLayout`, `applyPrefs` on `useRoomsEditor`); while editing it changes the draft.
- Moved: Settings › General (appearance → Look, pages → Pages), Settings › Layouts and Backups → Devices & sync, Media settings modal → Media's "This page", Overview "Sections & header" and Rooms "Options" sheets → their "This page", room settings / entities sheets → Rooms › room and the room's "This page". Settings keeps Connection and Cameras.
- New: menu page order (`navigation.pageOrder`); entity "hide everywhere" (`entities.hiddenEntityIds`) now has a UI and works in AHC too (`withHidden` in `packages/lovelace-cards/pro/graph.ts`).
- AHC: `packages/lovelace-cards/pro/hub-adapter.tsx` replaces `hubAdapter` (vite alias): Pages edit the at-home strategy's `hide_views` / `view_order` (HA admins; others see why not), no Look (HA's theme), Devices & sync explains per-HA-user saving. The hub is lazy; one page card (the one last touched) draws it (`claimHubHost`, `takeHubHost`, `HubScope`).

Not done: Security's "Choose cameras" and the Mobility car picker stay where they are (in-place controls); widget design pictures are generic schematics (only Weather has several designs); keyboard reordering of pages is not verified.


## 1. What exists today (inventory)

### HAD (`src/pro/`)

| # | Entry point (where the user finds it) | File | What it changes | Saved in |
|---|---|---|---|---|
| 1 | Overview → Edit → floating edit bar | `components/ProEditBar.tsx`, `hooks/useOverviewLayout.ts` | Drag, resize, hide widgets; undo/redo; save/cancel; reset | `preferences.proOverviewLayout[device]` |
| 2 | Edit bar → "Sections & header" | `components/overviewNext/OverviewOptionsSheet.tsx`, `lib/overviewLayout.ts`, `lib/overviewSections.ts` | Add/rename/delete custom sections; section visibility (All + Tab / Tab only / Hidden); attention pills; section tabs; landing tab | same, per device |
| 3 | Edit bar → "Add" | `overviewNext/AddWidgetsSheetNext.tsx` | Show hidden widgets; pin entities, rooms, scenes, cameras | same |
| 4 | Edit bar → "Sync hidden to all devices" | `ProOverview.tsx` | Copies hidden widgets to phone/tablet/desktop | same |
| 5 | Card "⋯" menu (edit mode) | `overviewNext/WidgetCardMenu.tsx` | Size, **design** (text list, no preview), move, move to section, hide, visibility rules | same |
| 6 | Card "⋯" → Visibility | `components/VisibilityEditorSheet.tsx`, `lib/visibilityRules.ts` | Show only when active / on devices / admins / me / entity state | per item |
| 7 | Edit bar → device row (expand) | `components/LayoutScopeControls.tsx` (`DeviceSwitcherBar`) | Which device layout you edit; pin this screen; copy from device | `had.pro.*` localStorage + config |
| 8 | Edit bar → scope row (expand) | `LayoutScopeControls.tsx` (`LayoutScopeBar`), `hooks/useLayoutScope.ts`, `services/layoutScope.ts` | Auto vs Custom; admin "Share layout with all users"; Shared vs My layout; non-admin fork / revert | `layoutSharing`, `userLayouts[user]` |
| 9 | Rooms ⋮ → "Customize page" → "Options" | `pages/rooms/RoomsCustomizeSheet.tsx`, `hooks/useRoomsEditor.ts` | Rooms page density, tile toggles, quick actions, landing floor | `preferences` rooms prefs per device |
| 10 | Room tile → Settings | `pages/rooms/RoomSettingsSheet.tsx` | Room name, icon, colour, picture, main reading, temp/humidity sensor, quick actions | `rooms.areaOverrides[areaId]` |
| 11 | Room page → Customize → Entities | `pages/room/RoomEntitiesSheet.tsx` | Add/remove entities in a room | `areaOverrides[].extraEntityIds` |
| 12 | Room page → tile "⋯" → Edit | `pages/room/TileEditSheet.tsx` | Tile name, "display as" role, confirm before tap | `entities.customizations[id]` |
| 13 | Room page and 7 other pages → "Customize page" | `pages/layout/CustomPage.tsx`, `areas/page/useAreaLayout.ts` | Card size, move, hide, sections, visibility (Energy, Security, Health, System, Network, Vacuums, Vehicle) | `proAreaLayouts['page:<id>']` |
| 14 | Media header → "Media settings" | `pages/media/MediaSettingsModal.tsx` | YouTube API key, TV input → player links | `preferences.youtubeApiKey`, `mediaInputLinks` |
| 15 | Security cameras card → "Choose cameras" | `widgets/cameras/CameraPickerModal.tsx` | Which cameras show | preferences |
| 16 | Mobility car picker | `widgets/car/useCarModel.ts`, `lib/carModelSelector.ts` | Which car device | preferences |
| 17 | Settings → General | `pages/settings/GeneralTab.tsx` | Light/dark/system; pages in the menu | `theme.mode`, `navigation.hiddenPages` |
| 18 | Settings → Layouts | `pages/settings/LayoutsTab.tsx` | Same sharing as #8, pin screen, copy between devices, reset to Auto | as #7–8 |
| 19 | Settings → Cameras / Backups / Connection | `pages/settings/*` | go2rtc streams; export/import/snapshots; HA address | config / server |
| 20 | Sync (invisible) | `services/configSyncService.ts`, `configStorageService.ts` | Server config + SSE push to every screen, BroadcastChannel between tabs, offline cache + unsynced queue | `data/config/dashboard-config.json` |

Not surfaced anywhere in the pro UI: `entities.hiddenEntityIds` (hide an entity everywhere), `rooms.hiddenAreas` / `hiddenFloors` outside the Rooms options sheet.

### AHC (`packages/lovelace-cards/`)

| # | Entry point | File | What it changes | Saved in |
|---|---|---|---|---|
| A1 | HA "Edit dashboard" → strategy form | `pro/strategy-editor.ts`, `pro/strategy.ts` | Pages shown and their order (`hide_views`, `view_order`), HA theme colour | the dashboard's Lovelace config (shared, admin only) |
| A2 | HA card editor (pencil on a card) | `widget-editor.ts` | Title, entity/entities/area, design (text list), confirm, display role, room navigation, car device, HA theme, Interactions (tap/hold/double), room toggles, camera streams | the card's YAML |
| A3 | Customize inside the Overview / Rooms / page cards | same React editors as HAD (#1–13) | as HAD | `frontend/set_user_data` key `at_home_cards` per HA user (+ localStorage fallback) |

### What makes it hard today

- About 15 separate doors: edit bar, three sheets, card menus, header menus, a modal per page, two Settings tabs.
- Sync is explained in four controls (Auto/Custom, Share, Shared/My layout, Pin screen) spread over the edit bar and Settings.
- Show/hide lives in five places: card menu, Overview sheet, Rooms sheet, Settings › General, AHC strategy form.
- No pictures: designs are a text list, pages and rooms are names only.

## 2. Proposal: one "Customize" hub

**One door.** A "Customize" item (paint-board icon) in the sidebar under Settings and in the phone's More menu. Every page's ⋮ menu gets the same "Customize" item, which opens the hub already on that page. The per-page buttons (#2, #9, #14, Settings › General pages, Settings › Layouts) go away and their content moves into the hub. Dragging and resizing stays on the page ("Arrange on page" button in the hub, which starts today's edit mode), because arranging is spatial.

**Inside the hub** (left list on desktop and tablet, stacked list with drill-in on phone):

1. **Pages**: a grid of page thumbnails, each with show/hide; drag to reorder. Tap a page to open its options:
   - Overview: sections (show / tab only / hide, rename, add), header (pills, tabs, landing tab), widgets per section with show/hide and a design picker with preview thumbnails.
   - Rooms: page options (today's sheet #9).
   - Media: YouTube key and TV inputs (today's modal #14). Security: cameras. Mobility: car.
   - Other pages: their cards with show/hide.
2. **Rooms**: room thumbnails (the room's picture, or its icon on its colour). Show/hide a room; tap for name, icon, colour, picture, readings, quick actions (#10) and which entities it shows (#11).
3. **Entities**: one searchable list; hide an entity everywhere (`hiddenEntityIds`), rename, "display as", confirm before tap (#12).
4. **Look**: light / dark / system, HA theme colour.
5. **Devices & sync**: one plain-language card with phone / tablet / desktop illustrations:
   "This screen uses the **Tablet** layout (automatic) · [Pin]".
   "Your changes are **shared with everyone** / **only for you**" with one switch (admin) or "Make my own copy / Go back to shared" (others).
   "Copy Phone → Tablet", "Back to automatic", Backups.
   Shows the live sync state (Synced · Saving · Offline, waiting to sync) from `configSyncService`.

**Show/hide works the same everywhere**: one control per thing (page, section, widget, room, entity), and a "Hidden (n)" filter in each list so hidden things are easy to bring back. Visibility rules (#6) stay as an "Advanced: only show when…" row on a widget.

**AHC**: the same hub, lazy-loaded so the cards' startup bundle stays under 420 KB, opened from the ⋮ / Customize button inside the Overview, Rooms and page cards. It saves per HA user as today, which already follows the user to every device. The Pages tab writes the strategy's `hide_views` / `view_order` for admins; non-admins see "Ask an admin". The HA card editor (#A2) keeps per-card YAML options and gains design thumbnails.

**Where pictures go**: page thumbnails, widget design previews, room thumbnails (photo or icon on colour), device illustrations in Devices & sync, empty states.

## 3. Choices (answered 2026-12-03, see the Decision log)

- Hub container (HeroUI Drawer / full page / Modal).
- Show/hide control (Switch / eye toggle on the thumbnail / Checkbox).
- Thumbnail style (drawn SVG schematics / live mini-renders / icon tiles).
- Build order.
