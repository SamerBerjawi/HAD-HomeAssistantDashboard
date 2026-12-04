# System & Network studio: the classic information, designed section by section

Status: **batch 1 (NAS storage) chosen and live, 2026-11-28: Sleds, Ring, Gauges. Batch 2 (NAS overview) chosen and live: status line with the NAS front, spec sheet, three charts, fan dials. Batch 3 (Home Assistant host) chosen and live: machine overview, gauges & loads, memory and disk trend, two network charts. Batch 4 (TP-Link router) chosen and live: the path, attention first, a card per network, the mesh tree, every client with who came and went. Batch 5 (AdGuard Home) chosen and live: the gauge, four charts, policy tiles, suggested lists. Batch 6 (speed test) chosen and live: the result line, two charts, the mixed latency card, plan dials.**

Owner, 2026-11-28: the first Pro port of the System and Network pages was too basic next to classic
("I want the exact same information in both"). The five tabs (Home Assistant host, UGreen NAS,
TP-Link router, AdGuard Home, Speed test) are redesigned in the studio. Owner's choices:
**section concepts** (three full-width designs per classic section, not Room-grid tiles) and **NAS first**.
The live pages stay on real data only; samples live in the studio.

Studio: dev builds only, `/?studio=system` (System & Network Studio, in the studio bar).
Code: `src/pro/pages/system/studio/` (`SystemStudio.tsx`, `systemCatalog.ts`, `nasSamples.ts`,
`storageKit.tsx`, `DiskConcepts.tsx`, `PoolConcepts.tsx`, `VolumeConcepts.tsx`).
Data: `src/pro/lib/system/nas.ts` (`readNas`), now with every classic field (owner, NAS type, bay count from
the model name, usable RAM, pool available size and label, volume label, cache and pool name, and per disk
slot, interface, power-on count and IOPS). Picks stay in the browser (`had.pro.systemStudio.picks`);
"Copy batch picks" copies them for the chat.

Fixed alongside: a bay whose sensors are split between `sensor.dxp_pool_1_disk_N_*` and
`sensor.ugreen_nas_pool_1_disk_N_*` (the owner's bays 1 and 2: only utilization under `dxp_`) showed only
"Busy"; each field now reads both prefixes.

## Batches

| Batch | Tab | Parts |
|---|---|---|
| 1 | NAS · storage | Disks & bays, Storage pool, Volume |
| 2 | NAS · overview | Status & controls, Processor & memory, Throughput, Fans & power |
| 3 | Home Assistant host | Overview, Processor, Memory & disk, Network |
| 4 | TP-Link router | Overview, Clients, Wi-Fi, Mesh, Who came and went |
| 5 | AdGuard Home | Overview, DNS traffic, Policies, Filter lists |
| 6 | Speed test | Overview, History, Latency under load, Your plan |

## Batch 1 · NAS storage

Owner's picks, 2026-11-28: **A, B, B** (Sleds, Ring, Gauges), now on the live NAS tab with real history
(each bay's read / write and the volume's IOPS from the recorder; an empty bay's Adopt asks first).

| Part | A | B | C | Recommended |
|---|---|---|---|---|
| Disks & bays | **Sleds**: a card per bay, activity light, temperature and busy gauges, every fact, its own chart; empty bays dashed with Adopt | **Matrix**: a column per bay, rows Drive / Health / Now / Life, tinted bars; read and write per disk charts | **Focus**: a bay strip picks one disk; SMART with progress to the next test, age in years, gauges, large chart | A |
| Storage pool | **Capacity bar**: used big, thick bar, four facts, member chips | **Ring**: gauge beside six facts, failures it survives in words | **RAID map**: member disks as stripes (data / parity / copy), raw → protection → usable, used bar | C |
| Volume | **Overview**: chips, space bar, four facts, read / write chart | **Gauges**: space, busy with IOPS, set-up; chart with MB/s ‖ IOPS switch | **Chart first**: one-line header, large chart, live rates and IOPS beside | A |

Samples: like the owner's (DXP4800 Plus, three 4 TB IronWolfs in RAID 5, bay 4 empty), "Needs attention"
(SMART failure, a 54 °C disk, degraded pool, 93 % full volume, a sleeping SSD cache) and a two-bay mirror
whose integration reports less. "Yours" shows the NAS in this browser's Home Assistant, without history.

## Batch 2 · NAS overview

| Part | A | B | C | Recommended |
|---|---|---|---|---|
| Status & controls | **Nameplate**: the NAS front with a lit slot per disk, name and status, model · UGOS · bays, message; running for, temperature, serial, owner; power buttons | **Status line**: pulsing status light, name, message, uptime and temperature on one line; identity as rows; buttons | **Health story**: one sentence on how the NAS is, message and identity; power actions as tiles that say what each does | A |
| Processor & memory | **Three dials**: processor, temperature, memory dials, spec chips, used / cache / free bar | **Spec sheet**: a processor card (model, chips, use and temperature dials) and a memory card (dial, five numbers, composition bar) | **Bars**: three long bars with words, the memory bar, four spec facts | B |
| Throughput | **Three charts**: Network, Disks, Volume side by side | **Switcher**: three tiles with the six live rates pick one large chart | **Sparklines**: a row per flow, live rates and a short chart | B |
| Fans & power | **Controls**: fan status, speeds, mode switches | **Fan dials**: fans turning at their RPM (still with reduced motion), modes beside | **Profiles**: each mode as a card saying what it does, speeds as a footer | C |

Samples now also carry the throughput history, fan and power mode selects and the power buttons; "Needs attention" runs hot
(88 % processor, 71 °C, 93 % memory, fans on full speed) and the two-bay mirror reports less (no clock, cache, fan speeds or power mode).
Buttons and mode switches do nothing in the studio; on the live page they will ask first, as now.

Owner's picks, 2026-11-28: Status & controls **B with A's NAS front**, Processor & memory **B**, Throughput **A**,
Fans & power **B**. All on the live NAS tab; its buttons and mode switches ask first / act through Home Assistant.


## Batch 3 · Home Assistant host

Classic's host tab shows uptime and the IPv4 address on end0; processor use, temperature and the 1 / 5 / 15 minute
loads with their history (together or apart); memory and disk used, free, total and share; end0 in / out rate and packet
totals with history. The batch plan's version, updates, swap and disk I/O are not in classic (nor in `useSystemMetrics`),
so they are left out; memory and disk merge into one part as in classic.

| Part | A | B | C | Recommended |
|---|---|---|---|---|
| Overview | **Facts**: verdict chip, six tiles (up for, IPv4, processor, temperature, memory, disk) with words | **Machine**: the host as a box with a status light, verdict, uptime and address as rows; four small dials | **Story**: one sentence with the readings coloured, a chip each | B |
| Processor | **Gauges & loads**: use and temperature gauge cards (now / average / peak), load chart together or apart (today's live page) | **Switcher**: three tiles pick one large chart | **Bars**: use and temperature bars each with a short chart, loads as numbers with rising / steady / falling | A |
| Memory & disk | **Two gauges**: a dial card each (today's live page) | **Bars**: one card, thick bars with a mark where it gets high | **Trend**: dial and rows, plus the share used over the window | C |
| Network | **Two charts**: throughput and packets cards (today's live page) | **Switcher**: two tiles pick one large chart | **Interface**: end0 with its address, in and out large, the chart, packets as a footer | C |

Samples (`hostSamples.ts`): a calm host, a busy one (91 % processor at 78 °C, memory 92 %, disk 96 %) and one whose System
Monitor reports less (no temperature, load, packets or totals). "Yours" uses this Home Assistant's host with the recorder's history.

Owner's picks, 2026-11-28: **B, A, C, A** (Machine, Gauges & loads, Trend, Two charts), now the live host tab. The
concepts are the live components (`HostTab` renders them on the recorder history).

## Batch 4 · TP-Link router

Owner, 2026-11-28: "the 3 tiers". Tier 1 is HAD reading the `tplink_router` integration properly; tier 2 its own
controls; tier 3 who came and went, from the recorder (nothing new is stored).

Reading fixes in `lib/network/router.ts`: guest / IoT / wired come from each tracker's `connection` attribute, the
signal from `signal` (dBm), the band from `band` ('2G' / '5G' / '6G' / 'MLO'); `wan_status`, `model`, `uptime` and the
speed sensors are not integration entities, so they are gone (model and firmware come from the device registry, the
internet from `internet_status`, how long it has been up from `wan_uptime` when present); clients are the trackers of the
`tplink_router` platform only, mesh units (`is_main_router`) are kept apart; LTE sensors are not shown.

| Part | A | B | C | Recommended |
|---|---|---|---|---|
| Overview | **Gateway**: one card, facts as tiles, processor and memory dials | **Path**: internet → router → home with status lights and traffic on the line, addresses and load as rows | **Console**: status line with traffic and buttons, load as bars | B |
| Clients | **List**: share per network, filters, every device | **Attention first**: using the most, weak Wi-Fi, new and blocked, then every device | **By network**: a card per network, offline apart | B |
| Wi-Fi | **Grid**: networks × bands, a switch and device count per cell | **Networks**: a card per network, a switch per band | **Bands**: a tile per band with a pill per network | A |
| Mesh | **Tree**: main router on top, satellites on lines | **Cards**: a card per unit | **List**: a row per unit with a bar of its devices | A |
| Who came and went | **Timeline**: every change by day | **Lanes**: a lane per device, green while online | **Digest**: new / online / offline / restless tiles, new devices, eight latest | C |

Every client opens a sheet with its details, Block / Unblock (Access Control) and Reserve / Remove its address (DHCP
reservations). Safety: Home Assistant's own host can't be blocked; Access Control's whitelist mode is explained before
blocking; every block, reservation, restart and "Pause to open router page" asks first. `offline_timeout` (how long until
a device counts as gone) is an integration option, so the page only explains it.

Samples (`routerSamples.ts`): a busy home (mesh of three, Access Control, reservations, 12 clients), a small flat (no
speeds, no Access Control, one unit) and a bad day (internet down, processor 91 %, a blocked TV, whitelist mode, a new
device, a disconnected satellite). "Yours" reads this Home Assistant; the demo's trackers carry the integration's
attributes so it looks like a real router.

Owner's picks, 2026-11-28: **B, B, B, A** and "combine B and C" for who came and went (Path, Attention first, Networks,
Tree, and the digest whose lanes replace its latest-changes list), now the live Router tab. The concepts are the live
components (`RouterTab` renders them on `useNetworkHome`); on a phone the path's labels sit under it. The mesh section shows
only when the integration reports mesh units.

Later the same day, owner: "combine All clients with Who came and went". The attention cards stay; below them one card
(`ClientsActivity`) has the network spread, the digest's four tiles and every device, online first, with its lane across
the window, signal and network (on a phone the lane goes under the name). The separate "Who came and went" section and the
digest's first-seen / latest lists are gone from the live page; new devices carry a mark in the list and sit in "New and blocked".

## Batch 5 · AdGuard Home

Owner, 2026-11-28: "let's do AdGuard and Speedtest". What the core `adguard` integration gives: eight sensors (DNS
queries, blocked, blocked ratio, safe browsing blocked, safe searches enforced, parental control blocked, rules count,
average processing speed), all rolling totals over AdGuard's statistics window (24 hours unless changed), so a history
point is "the last day, as of then"; six switches (protection is the master: off bypasses every filter; turning the
query log off stops every sensor updating); an update entity on the HA OS app only; and the services `add_url` (needs a
`refresh` before it applies), `remove_url`, `enable_url`, `disable_url`, `refresh`. No entity lists your filter lists,
so HAD can't show them. Top domains and clients would need AdGuard's own API (`ADGUARD_URL`, not set here): left out.

Reading fixes in `lib/network/network.ts`: version and any update from `update.adguard*`.

| Part | A | B | C | Recommended |
|---|---|---|---|---|
| Overview | **Shield**: protected or not as the headline, the switch, four tiles, version | **Status line**: light, status, numbers inline, switch | **Gauge**: share blocked as the dial, switch, queries / allowed / blocked | A |
| DNS traffic | **Four charts**: classic | **One chart**: queries and blocked as two lines, threat counts as tiles | **Share**: today's split as a bar, the share blocked over time | B |
| Policies | **List**: switches with what each caught | **Tiles**: a tile per policy, its count as the number | **Layers**: protection on top, filters under it, the query log apart | C |
| Filter lists | **Suggested**: rules and answer time, four well-known lists with Add, Refresh | **By address**: address and name, Add / Turn on / Turn off / Remove, Refresh | **Compact**: rule count, Refresh, lists as pills | A |

Asked first: protection off, query log off (it freezes the page), adding, turning off, turning on and removing a list.
Adding then refreshes, as AdGuard needs. Samples (`netSamples.ts`): a busy home with an update waiting, a quiet flat
with two policies off and no history yet, and protection off with the query log off.

Owner's picks, 2026-11-28: **C, A, B, A** (Gauge, Four charts, Tiles, Suggested), now the live AdGuard Home tab
(`AdGuardTab` renders the concepts on `useNetworkHome`).

## Batch 6 · Speed test

What the Ookla Speedtest integration (HACS, `ookla_speedtest`) gives: download, upload, ping (with lowest and highest),
ping and jitter while downloading and uploading, jitter, the bufferbloat grade, download and upload as a share of your
plan, ISP, server, result link and last test. Its entity names differ from its README (`download_ping` vs
`ping_during_download`, `ping_min` vs `ping_low`, `download_plan_compliance` vs `download_percent`); the reader takes
both. The latency and plan sensors are disabled by default and the plan speeds are set in its options, so those parts
say how to turn them on. It has no button: a test runs through `ookla_speedtest.run_speedtest`. The core Speedtest.net
integration has download, upload and ping only and runs by updating its download sensor. The grade is the integration's:
the worse loaded ping less the idle ping, A+ ≤ 5, A ≤ 30, B ≤ 60, C ≤ 120, D ≤ 300, E ≤ 600 ms, F above.

| Part | A | B | C | Recommended |
|---|---|---|---|---|
| Overview | **Readouts**: classic's large numbers, facts as tiles | **Dials**: down and up on the plan's scale, the rest as one line | **Line**: the result as one line | B |
| History | **Two charts**: classic | **Switcher**: four tiles pick one large chart | **Results**: each change in the result with bars | B |
| Latency under load | **Grade**: the letter, then a table of pings and jitters | **Ladder**: idle / downloading / uploading ping as bars, highest as a line | **Bands**: the A+ to F scale with your mark | B |
| Your plan | **Gauges**: classic's dials | **Bars**: measured against a plan line | **Sentence**: "You get 95% of …" | B |

Run a test asks first (it fills the line for about half a minute). History is the recorder's hourly statistics, so an
hour without a test repeats the last result. Samples: fibre doing what it should, cable with lag under load and below
plan, and the core Speedtest.net integration. The demo's `last_test` is now a timestamp, as the integration's is.

Owner's picks, 2026-11-28: **C, A, a mix of A, B and C, A** (Line, Two charts, `BloatMix`, Gauges), now the live Speed
test tab. The mix: A's letter and what it means with C's A+ to F scale beside it, then B's ladder with A's jitters on
each row. A row without a loaded ping (the demo's, or Ookla's sensors still off) shows its jitter without a bar.

