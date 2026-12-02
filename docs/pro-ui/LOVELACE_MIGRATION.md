# HAD → native Lovelace migration plan

Goal: every HAD tile and page runs inside Home Assistant's own frontend as Lovelace cards and views, with no HAD server. The add-on (HAD SPA under Ingress) is a later, optional install path and not part of this plan.

## Where we are (29 Nov 2026)

- Source: `packages/lovelace-cards/` in this repo builds `src/pro` widgets into one ES module (`npm run build:cards` → `build/at-home-cards/at-home-cards.js`, about 3.5 MB). The `SamerBerjawi/at-home-cards` repo holds only that built file, README and `hacs.json`. It gets copied over by hand. (Snapshot from before Phase 0; 0.1 and 0.5 changed both.)
- 23 cards registered in `pro/cards.tsx`: 12 overview widgets, 11 entity tiles, plus the Room tile. The Room page opens as a full-screen dialog (`room-page.tsx`).
- How it works: each card is a custom element with its own shadow root and React root. `runtime.tsx` replaces HAD contexts (config, auth, service calls, images) with shims backed by the `hass` object. `request.ts` sends `callWS` through HA's own connection.
- The pro UI already reads history and statistics from HA (`history/history_during_period`, `recorder/statistics_during_period`). It does not use HAD's SQLite energy store. That means most pages need no server at all.
- Remaining HAD server dependencies: `/api/cameras` (go2rtc proxy, `useWebRtcCamera`), `/api/config*` and backups (settings, layouts), `/api/assets` and `/api/image-proxy` (room and vehicle photos), and `/api/adguard/stats`.
- Settings the user changes in a card are saved to `localStorage` for each HA user. They are lost on other devices and in the Companion app, and uploaded photos are saved as data URLs inside that storage.

## Principles

1. **One source, built by CI.** Widgets stay in `src/pro` and the SPA and cards share them. Nothing is copied by hand.
2. **Use HA's platform for everything it already does.** HA provides storage, images, cameras, history, more-info, navigation and theming. Write our own code only for HAD's look and composition.
3. **Pages are views, not dialogs.** A page is a Lovelace view, and a room is a subview with a real URL, so the back button and deep links work.
4. **Each piece ships as its own release.** Every phase can be installed and used on its own.

## Phase 0: Foundations (do before porting more cards)

Every later card builds on these. Fixing them later means touching every card again.

| # | Work | Why |
|---|------|-----|
| 0.1 | **CI release pipeline.** A GitHub Action in this repo runs `build:cards` on a tag `cards-vX.Y.Z` and pushes `dist/` to at-home-cards, then creates a GitHub release there. HACS installs releases. | Removes manual copying. The installed version always matches a commit. |
| 0.2 | **Done: one graph per update.** Measured on a 30-card view with about 2,900 entities (harness, desktop Mac): a state change costs 4 to 5 ms median, 10 to 14 ms p90, and one card alone costs 3.8 ms, so re-rendering the other 29 adds only about 1 ms. Per-card selectors are not worth it. The real problem was a tap: for 5 s after it, each card merged the optimistic prediction into its own `states` copy, the shared graph cache in `pro/graph.ts` missed, and all 30 cards rebuilt the graph (106 ms per update). `optimistic.ts` now hands every card the same merged object (4.3 ms). The remaining cost is `resolveHAGraph` itself (about 3.7 ms, shared with the HAD app); speed it up only if a tablet test shows a need. | Tablets stay smooth while someone is tapping, which is exactly when lag shows. |
| 0.3 | **Done: settings in HA user data.** `pro/settings.ts` keeps one settings store per HA user, shared by every card on the page. It loads from `frontend/get_user_data` (key `at_home_cards`), saves with `frontend/set_user_data` 400 ms after the last change, and copies old `localStorage` settings over on first run. `localStorage` stays as a local copy: if HA rejects a save (offline, an old HA, or a message too large because of a photo data URL), the copy is marked unsynced and HA gets it on the next load. | Settings then follow the user to every device and to the Companion app. Changing a setting in one card now updates the others at once. |
| 0.4 | **Done: photos through `image_upload`.** Room and vehicle photos upload with `hass.fetchWithAuth('/api/image/upload')` and are saved as `/api/image/serve/<id>/512x512`, the size HA uses for its own area and person pictures. HA serves that path without a token, so the card shows it directly. The data-URL path is gone. Photos saved as data URLs before this change keep working, but stay inside user data until the user picks a new photo. | Photos load on every device, and settings stay small enough for `frontend/set_user_data`. |
| 0.5 | **Done: split bundle.** `inlineDynamicImports` is off, so sheets, the Room page, the presence map (Leaflet and MapLibre) and the demo data load only when opened; the release workflow publishes every chunk to `dist/`, where HACS installs all `.js` files. The cards have their own CSS entry (`packages/lovelace-cards/cards.css`) that scans only `src/pro`, the card package and `src/components/common` instead of all of `src/` (inline CSS 1,070 → 688 KB). What a dashboard parses at load went from 3.6 MB to 2.2 MB (583 → 377 KB Brotli). `npm run check:bundle:cards` guards it in CI (startup 420 KB, any chunk 90 KB). What is left at startup is React, react-aria, HeroUI and its styles, which every card needs. Next options, if a tablet test asks for it: lazy-load each card's widget code, and import only the HeroUI component styles we use (about 10 KB Brotli). | Every dashboard load parses less, including in the Companion app. |
| 0.6 | **Done: smoke test in a real HA.** `tests/ha/` holds a test HA config (`demo` integration plus one scene) and `compose.yaml` (`HA_VERSION=stable` or `beta`). `npm run test:ha` onboards the instance, registers the card module, saves an `at-home-test` dashboard with every card, and checks: the dashboard has every card the bundle registers, each card renders without errors, each sheet opens and closes on Escape, and *All off* on the Lighting card really switches the demo lights. `.github/workflows/atc-ha-smoke.yml` runs it on PRs that touch the cards and weekly, on stable and beta (a beta failure warns but does not fail the run). Verified locally on HA 2026.2.3 in a Python venv: 27 passed. Not covered yet: dark mode, the visual editors, and the Companion app. | The cards use private HA elements (`ha-camera-stream`, hui internals). The beta run catches HA changes before users hit them. |
| 0.7 | **Done: supported HA versions.** `packages/lovelace-cards/hacs.json` is the only copy; the release workflow publishes it to at-home-cards. Policy: the cards support the release named there (now 2026.11.0, the first with the Marketplace install the README describes) and every release after it, and CI smoke-tests that exact release next to stable and beta. Raise the minimum only when a card needs a newer HA feature, and never past the previous monthly release, so users always have one month to update. When it changes, update the install line in the at-home-cards README in the same release. | Users see the right minimum in HACS, and the version we claim is the version we test. |

## Phase 1: Finish the card catalog

These widgets in `src/pro/widgets` have no card yet: `car`, `sensors`, `controls`. The Energy batch (`energy-now`, `energy-today`, `energy-flow`) shipped on 30 Nov 2026: their bodies load on first use, so the charts stay out of the startup bundle, and the first Energy card on screen runs the single statistics fetch for all of them. The Security batch (`alarm`, `locks`, `motion`, `safety`) shipped on 29 Nov 2026; it also fixed Tailwind's `@property`-based utilities (translate, shadow, ring), which had silently failed inside every card's shadow root until the rules were registered on the document. Port them in batches the way the existing ones were done (an entry in `cards.tsx`, an editor, size presets, a README section). Order them by which page needs them next (Phase 2).

Each card must meet these rules (add them to the PR template):
- `setConfig` validates the config and rejects anything unknown. The visual editor and YAML stay equivalent.
- `getGridOptions` and `getCardSize` give the correct size in Sections and Masonry views.
- Dark and light mode follow `hass.themes.darkMode`. Neither mode is hard-coded.
- If the entity is missing or `unavailable`, the card shows that state instead of crashing (the error boundary is per card).
- When a device does not support a feature, the card hides the matching control.
- The card is keyboard accessible, and its sheet closes on Escape and on browser back.
- Wherever HAD has no extra detail to show, the card opens HA's own `hass-more-info` dialog instead of a HAD sheet.

## Phase 2: Pages as native views

**A dashboard strategy** (`strategy: {type: custom:at-home}`) generates the whole dashboard from the area, device and entity registries, the same way HA's default dashboard does. Register `ll-strategy-dashboard-at-home` and one `ll-strategy-view-at-home-<page>` per page. Each view strategy returns a normal Sections view made of At Home cards. Users can choose **Take control** to turn the generated dashboard into editable YAML, so there is no lock-in.

The room page becomes a **subview** per area (`path: room-<area_id>`, `subview: true`, `back_path`). Room tiles call `navigate` to open it instead of `RoomPageDialog`. You get real URLs, the back button, and links you can share.

Pages that are one large composition (the Energy flow, System and Network charts) become **page cards** (`at-home-energy-page-card`, and so on). Their view uses `type: panel` or a single full-width section. This reuses the page component as it is, and the strategy still generates the view.

**Rooms pilot (done 29 Nov 2026).** `pro/strategy.ts` registers `ll-strategy-dashboard-at-home`. It generates a Rooms view (sections view, one section per floor by level, then "Other areas") of room tiles, plus one `type: panel` subview per area (`path: room-<area_id>`) holding the new `at-home-room-page-card`. Cards with `room_navigation: subview` navigate to `room-<area_id>` on the current dashboard instead of opening `RoomPageDialog`; the default stays the dialog, so existing hand-built dashboards keep working. The HA smoke test covers it (`at-home-rooms` dashboard: open a tile, land on the subview, go back). Not done yet: per-page view strategies (`ll-strategy-view-at-home-<page>`), `back_path`, strategy options (hide areas, order), and hiding areas with no devices. The room page's own "All rooms" button uses `history.back()`, which leaves HA if the subview was opened from a pasted link.

**Overview (done 29 Nov 2026).** The strategy's first view (`path: home`) is a sections view in HAD's section order and labels (`DEFAULT_OVERVIEW_SECTION_ORDER`). It adds a card only when the house has a visible, non-diagnostic entity it can show: the domain for most cards, the device class for Motion, Safety and Doors & windows. Rooms holds the Areas card with `room_navigation: subview`, so a room opens its subview. Empty sections are dropped. **Replaced (30 Nov 2026)** by HAD's own Overview: the view is now a panel holding `custom:at-home-overview-page-card` (`room_navigation: subview`), with HAD's Overview editor (Customize) for sections, cards and sizes, saved per HA user. The strategy options `hide_sections`, `section_order`, `hide_cards` and `card_sizes` are gone and now ignored.

**Media, Vacuums and Security (done 30 Nov 2026).** These pages are one composition each, so they are page cards (`at-home-security-page-card`, `at-home-media-page-card`, `at-home-vacuums-page-card`) that load the HAD page lazily. The strategy adds a `type: panel` view for each, in HAD's nav order (`path: security`, `media`, `vacuums`), only when the house has a visible, non-diagnostic entity for it: an alarm panel, lock, camera, siren or a motion, safety or opening sensor for Security; a media player; a vacuum. The card store now also passes the raw entity registry, the devices, and a connection status (always connected, because HA owns the connection). Vacuums without a registry entry (no unique_id: YAML, template, the demo) now show as plain robots, in HAD as well. Not done yet: the "HA unreachable" page states never show in cards, and HA's own reconnect banner covers that case.

**Energy (done 30 Nov 2026).** The strategy calls `energy/get_prefs` once. When HA's Energy has a source or a device, it adds the Overview's Energy section (Energy now, Energy today) and an Energy panel view (`at-home-energy-page-card`) before Security. The statistics come straight from HA's recorder over the dashboard's connection, so HAD's server is not involved. Porting it fixed the card aliases for older code that imports `haWebSocket`, `useAutoLayoutStore` and `haImageService` by relative path: those had silently loaded HAD's own, never-connected client and store inside the cards. The cards' store now also has `getState()`, for async code. The HA smoke setup saves a grid source from the demo's energy sensor, so CI covers it.

**Health and Mobility (done 30 Nov 2026).** Page cards `at-home-health-page-card` and `at-home-mobility-page-card`, with panel views between Media and Vacuums (HAD's nav order). The strategy's `generate` imports HAD's own finders (`healthSensors`, `buildMobilityHome`) lazily, so they stay out of the startup bundle, and adds a view only when they find a phone with health sensors or a vehicle. The card store now also passes `rawStates`, because health sensors are often hidden. Checked in the test HA with fake iPhone health sensors; Mobility is not checked against a real vehicle, because the demo has none and REST-posted states have no registry entry. The car and bike photos upload to HA's `image_upload`, like room photos.

**Car card (done 30 Nov 2026).** `at-home-car-card` wraps HAD's Car widget. It finds the car's sensors itself (`deriveCarMetrics`), so its editor has no entity picker. The strategy runs the same finder in `generate` and puts the card in the Overview's People section, after People, only when it finds a car. Checked in the test HA with a fake battery, range and tracker. The finder matches sensor names, such as `battery_level`, so a house whose only match is some other device's battery may get a Car card it doesn't need; HAD's own Overview behaves the same way.

**System and Network (done 30 Nov 2026).** Page cards `at-home-system-page-card` and `at-home-network-page-card`, with panel views after Vacuums (HAD's nav order). Both pages read only HA entities and the recorder: System Monitor and the UGreen NAS for System; the TP-Link router, AdGuard Home and speed test integrations for Network. So `/api/adguard/stats` is not needed in the cards. The strategy adds each view only when HAD's own finders (`hostParts`, `readNas`, `readRouter`, `readAdGuard`, `readSpeedTest`) find something. Checked in the test HA with fake System Monitor and speed test sensors.

Port in this order, cheapest and most used first:

| Order | Page | Needs | Notes |
|---|---|---|---|
| 1 | Rooms + Room subview | **Done (pilot)** | See "Rooms pilot" below. |
| 2 | Overview | **Done** | See "Overview" below. |
| 3 | Media, Vacuums | **Done** | See "Media and Vacuums" below. |
| 4 | Security | **Done** | See "Media and Vacuums" below: the same page-card model. Cameras: see the server-dependencies table. |
| 5 | Energy | **Done** | Reads HA's energy preferences (`energy/get_prefs`) so it uses the user's existing Energy setup with no new config. |
| 6 | Health | **Done** | See "Health and Mobility" above. |
| 7 | Mobility | **Done** (page and `car` card) | OpenFreeMap tiles load directly in the browser, which is fine. |
| 8 | Network, System | **Done** | See the server-dependencies table. |
| 9 | Settings | **Done** | See "What happens to Settings" below. |

### Where each HAD server feature goes

| HAD server feature | Native replacement |
|---|---|
| `/api/config`, SSE, backups | Layout: the dashboard's own Lovelace config, which HA saves and syncs across screens. Per-user preferences: `frontend/*_user_data`. Backups: HA's own backups already include dashboards. |
| `/api/assets`, `/api/image-proxy` | `image_upload` (0.4) and HA's signed image and camera proxy URLs (`auth/sign_path`, `camera_proxy`). |
| `/api/cameras` (go2rtc) | HA's built-in go2rtc through `camera/webrtc/offer`, or the WebRTC Camera card when it is installed. The cards already prefer these. Drop `useWebRtcCamera`'s HAD path in the card build. |
| `/api/adguard/stats` | Sensors and switches from HA's AdGuard integration. If the integration lacks a stat HAD shows, drop that stat or move it to Phase 3. |
| `/api/statistics/*` SQLite | Not needed: the pro UI already reads the recorder. |
| HAD auth and token handling | Not needed: cards run in the HA session the user is already signed into. |

### What happens to Settings

- Connection and Auth: removed (handled by HA).
- Layouts: handled by the dashboard and the strategy options.
- Per-card appearance: the card editors.
- Cameras: per-card `webrtc` options (already done). The camera card editors show a stream field per camera when the WebRTC Camera card is installed (30 Nov 2026); other WebRTC Camera options stay YAML.
- Rooms: "Open rooms" (pop-up or the room's own view, `room_navigation`) in the Areas, Room and Room page editors (30 Nov 2026). After "Take control" of the at-home dashboard every card opens in its UI editor.
- General · Appearance (light, dark, system): handled by HA. The cards follow the user's HA theme mode.
- General · Pages in the menu: **done (30 Nov 2026)**, as the strategy option `hide_views`, a list of view paths (`rooms`, `energy`, `security`, `media`, `mobility`, `health`, `vacuums`, `system`, `network`). The Overview always stays, and room subviews stay too, because the Overview's Rooms card opens them. Set it in HA's dashboard editor (Edit dashboard), which shows a form instead of YAML: pages as HA's reorderable chips (stored as `hide_views`/`view_order`), Room tiles and the theme colour switch.
- Customising without Take control: **done (30 Nov 2026)**. **Room tiles** sets every Rooms-view tile (`room_size`, `room_options` with the Room card editor's fields) and which rooms show in what order (`hide_rooms`/`room_order`, area ids; also limits the Overview's Rooms card). Entities inside a room are customised on the room's own view with HAD's room editor (**Customize room**, now in the top row beside All rooms), saved per HA user. Every other page except Media (Overview, Energy, Security, Mobility, Health, Vacuums, System, Network) has the same editor, **Customize page**: show, hide, move and resize each card (room sizes plus full width), saved per page and per HA user. Media went back to its fixed layout (2 Dec 2026). The old **Card sizes** panel was removed.
- Backups: HA's own backups include dashboards and the per-user card settings (`frontend/set_user_data`).
- Theme colours: **done (30 Nov 2026), opt-in** (owner's choice). HAD's page accents stay the default. A card with `ha_theme: true` ("Use my Home Assistant theme colour" in every card editor) takes the HA theme's `--primary-color` and `--text-primary-color` as its accent, in the card and its sheets. The strategy option `ha_theme: true` sets it on every card it makes. Colours that carry meaning (a light's colour, a room tile's hue) stay as they are.
- Card sizes: **done (30 Nov 2026)**. Every card can shrink to 3 columns × 1 row in HA's Layout tab. Below a widget's own design (3 rows, ~4 columns) it draws a tile like HA's: icon, title and headline in one row, stacked at 2 rows or 3 columns, the icon alone at 3 × 1; a tap opens its sheet. Entity cards and the room tile use HAD's own `xs` tile.
- Settings that apply to the whole household rather than one user: config at the strategy level. If HA can't store a setting, it waits for Phase 3.

## Phase 3: Optional `at_home` integration (Python, HACS)

Build this only once Phase 2 shows a real gap. It would cover:
- Settings shared across the household (HA's `Store`) with an admin-only WebSocket API.
- Loading the card module itself (`add_extra_js_url`), so there is one install with no manual resource step.
- Creating the At Home dashboard on setup.
- Data HA doesn't provide, for example AdGuard query breakdowns, exposed as sensors or WebSocket commands.

## Phase 4: Add-on (later)

Package the current HAD SPA plus server as an Ingress add-on for people who want the standalone app. It shares `src/pro` with the cards, so it costs almost nothing extra once the cards exist.

## What stays the same during the migration

- The standalone HAD app keeps working and keeps sharing `src/pro`. Every widget change has to work in both places, so each card PR runs `npm run lint && npm test && npm run build:cards`.
- `runtime.tsx` aliases are the seam between the two hosts. Add new host differences there instead of adding `if (isLovelace)` branches inside widgets.

## Risks

- **Private HA frontend APIs** (`ha-camera-stream`, more-info internals, Lit context forwarding in `cards.tsx`) can break on any HA release. The beta run from 0.6 is the safety net.
- **React inside many shadow roots.** Portals, focus traps and react-aria overlays already need the portal layer workaround. Every new overlay type needs testing inside the Companion app, not just desktop Chrome.
- **Performance on wall tablets.** 0.2 and 0.5 address this. Budget: a view with 30 cards renders smoothly on an older Fire tablet or iPad.
- **Two hosts, one widget set.** Keep host-specific code in `packages/lovelace-cards`. Watch for widgets that start calling the HAD server directly.

## Next three concrete steps

Phase 0 is done (29 Nov 2026).

The release pipeline ran (`cards-v0.3.0`), and the Rooms pilot is done. We ran the Rooms pilot before Phase 1 on purpose: it proves the strategy and subview model on cards that already exist, so the Security cards can be built for that model from the start.

1. Install `cards-v0.3.0` (or the next tag) through HACS on a test HA. A chunked HACS install has not been checked yet.
2. Release the Phase 2 cards (a new `cards-v` tag) and try them on a real home: a real car, router and NAS. Dark mode and phone width (390 px) were checked in the test HA on 30 Nov 2026: no view scrolls sideways.
3. Push the rewritten at-home-cards README (drafted 30 Nov 2026: the At Home dashboard and its editor, every card, small sizes, rooms and camera streams). The At Home dashboard now also registers in `window.customStrategies`, so HA lists it under Add dashboard.
