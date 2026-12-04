/**
 * The System & Network studio's plan and batch 1 (docs/pro-ui/SYSTEM_NETWORK_STUDIO.md). Owner,
 * 2026-11-28: the same information as the classic pages, designed section by section, three
 * full-width concepts each (not Room-grid tiles); NAS first.
 */
import type { ComponentType } from 'react';
import type { NasStorageView } from './nasSamples';
import { DisksFocus, DisksMatrix, DisksSleds } from './DiskConcepts';
import { PoolBar, PoolMap, PoolRing } from './PoolConcepts';
import { VolumeChart, VolumeGauges, VolumeOverview } from './VolumeConcepts';
import { ComputeBars, ComputeDials, ComputeSheet, StatusLine, StatusNameplate, StatusStory } from './OverviewConcepts';
import { FansControls, FansDials, FansProfiles, ThroughputCards, ThroughputRows, ThroughputSwitcher } from './ActivityConcepts';
import type { HostView } from './hostSamples';
import type { RouterView } from './routerSamples';
import { ROUTER_PARTS } from './routerCatalog';
import { NET_PARTS } from './netCatalog';
import type { AdGuardView, SpeedView } from './netSamples';
import { CpuBars, CpuGauges, CpuSwitcher, OverviewFacts, OverviewMachine, OverviewStory } from './HostCpuConcepts';
import { NetCharts, NetInterface, NetSwitcher, SpaceBars, SpaceGauges, SpaceTrend } from './HostResourceConcepts';

export type ConceptId = 'A' | 'B' | 'C';
export interface Concept {
  id: ConceptId;
  name: string;
  idea: string;
  strengths: string[];
  tradeoffs: string[];
  /** NAS concepts read `v`, host `h`, router `r`, AdGuard `a`, speed test `s`; the studio passes them all. */
  Component: ComponentType<{ v: NasStorageView; h: HostView; r: RouterView; a: AdGuardView; s: SpeedView }>;
}
export interface Part {
  id: string;
  batch: number;
  /** What the samples are of: the NAS (default), the Home Assistant host or the router. */
  subject?: 'nas' | 'host' | 'router' | 'adguard' | 'speed';
  title: string;
  /** What classic shows there, all of which every concept carries. */
  reads: string;
  concepts: Concept[];
  recommended: ConceptId;
  why: string;
  chosen?: ConceptId | 'mix';
}

export const SYSTEM_PARTS: Part[] = [
  {
    id: 'disks',
    batch: 1,
    title: 'Disks & bays',
    reads: 'bay, brand, model, status, capacity and type, serial and slot, interface, SMART with last and next test, powered-on hours and starts, sleep, temperature, busy, read / write with IOPS, used for, throughput history, empty bays',
    recommended: 'A',
    chosen: 'A',
    why: 'Sleds keeps classic’s one-card-per-bay reading that you liked, with every field, and still compares bays side by side on a desktop. The Matrix wins if you mostly compare; Focus if you mostly look at one disk.',
    concepts: [
      {
        id: 'A',
        name: 'Sleds',
        Component: DisksSleds,
        idea: 'Each bay as a drive sled, as in the NAS: its light blinks while the disk works, temperature and busy as two gauges, the facts as quiet rows, then its own read / write chart. Empty bays are dashed, with Adopt a disk.',
        strengths: ['Closest to classic: one complete card per bay', 'Gauges show heat and load at a glance', 'Four across on a desktop, one per row on a phone'],
        tradeoffs: ['Long: four tall cards on a phone', 'Comparing one field across bays means scanning cards']
      },
      {
        id: 'B',
        name: 'Matrix',
        Component: DisksMatrix,
        idea: 'One table: a column per bay, rows grouped as Drive, Health, Now and Life, temperature and busy as tinted bars. Below, read and write per disk as two charts with a line per bay.',
        strengths: ['Best for comparing disks: the hot or failing one stands out on its row', 'Densest: every field in one screen on a desktop', 'Per-disk lines show which disk does the work'],
        tradeoffs: ['A table, less pictorial', 'Scrolls sideways on a phone (the labels stay put)']
      },
      {
        id: 'C',
        name: 'Focus',
        Component: DisksFocus,
        idea: 'A strip of bays (temperature, light, a health bar) picks one disk; below it the disk in full: identity, SMART with progress to the next test, its age in years, gauges, read / write with IOPS and a large chart. Opens on the disk that needs you.',
        strengths: ['Calm: one disk at a time, big and readable', 'SMART and age told as a story, not just numbers', 'Short on a phone'],
        tradeoffs: ['One tap to see each other disk', 'No side-by-side comparison beyond the strip']
      }
    ]
  },
  {
    id: 'pool',
    batch: 1,
    title: 'Storage pool',
    reads: 'name and label, RAID level, status, disk count, used, free, available, total and share used',
    recommended: 'C',
    chosen: 'B',
    why: 'The RAID map answers what classic left implicit: which disks make the pool, what protection costs (raw → protection → usable) and how many disks you can lose. A and B are the plainer reads of the same numbers.',
    concepts: [
      {
        id: 'A',
        name: 'Capacity bar',
        Component: PoolBar,
        idea: 'The used space big, a thick bar in the status colour, Used / Free / Available / Total, and the member disks as chips.',
        strengths: ['Fastest read: how full', 'Compact', 'Calm'],
        tradeoffs: ['RAID only as a chip', 'Says nothing about protection']
      },
      {
        id: 'B',
        name: 'Ring',
        Component: PoolRing,
        idea: 'A gauge for the share used beside six facts; the RAID fact says in words how many disks can fail.',
        strengths: ['Matches the gauges on the rest of the page', 'Every field as an equal fact'],
        tradeoffs: ['The most like a generic dashboard', 'Gauges and facts compete for attention']
      },
      {
        id: 'C',
        name: 'RAID map',
        Component: PoolMap,
        idea: 'The member disks drawn as columns of stripes (data, parity or copy, per the RAID level), then raw → protection → usable, and the used / free bar.',
        strengths: ['Explains the pool, not just its numbers', 'Shows the space the RAID keeps back', 'Survives-a-failure in plain words'],
        tradeoffs: ['Stripes are illustrative, not the real layout', 'Taller than A']
      }
    ]
  },
  {
    id: 'volume',
    batch: 1,
    title: 'Volume',
    reads: 'name and label, health, mount status, file system, assigned pool, SSD cache, used, available, total, busy, read / write IOPS, read / write rate and history',
    recommended: 'A',
    chosen: 'B',
    why: 'Overview keeps the volume in one card like the pool beside it: space, set-up and activity, then the chart. B is closer to classic’s gauges and keeps its chart switch; C suits you if the activity matters more than the space.',
    concepts: [
      {
        id: 'A',
        name: 'Overview',
        Component: VolumeOverview,
        idea: 'Health and mount chips, the space bar, four facts (file system, pool, cache, busy with IOPS) and the read / write chart.',
        strengths: ['One card, everything in reading order', 'Pairs with the pool card above it'],
        tradeoffs: ['IOPS only as numbers, not charted']
      },
      {
        id: 'B',
        name: 'Gauges',
        Component: VolumeGauges,
        idea: 'Three cards: space used, busy with IOPS, set-up. Then the throughput chart with a MB/s | IOPS switch, as classic’s chart switch.',
        strengths: ['Charts IOPS too', 'Closest to classic'],
        tradeoffs: ['Four cards for one volume', 'Gauges repeat the pool’s']
      },
      {
        id: 'C',
        name: 'Chart first',
        Component: VolumeChart,
        idea: 'A one-line header (chips, file system, pool, cache, busy) with a slim space bar; the read / write chart large, the live rates and IOPS beside it.',
        strengths: ['Activity is the hero', 'Shortest for all it shows'],
        tradeoffs: ['Space is secondary', 'Set-up only as words']
      }
    ]
  },
  {
    id: 'status',
    batch: 2,
    title: 'Status & controls',
    reads: 'name, model, UGOS version, bays, serial, owner and type, server status and message, temperature and its message, running time, last boot, wake, adopt disks, restart, shut down',
    recommended: 'A',
    chosen: 'mix',
    why: 'The nameplate reads like the NAS itself: its front with the bays lit, then the four facts you check and the power buttons. B is the calmest; C suits you if you mostly come here to restart or wake it.',
    concepts: [
      {
        id: 'A',
        name: 'Nameplate',
        Component: StatusNameplate,
        idea: 'The NAS front drawn with a slot per bay (a light per disk), the name big with its status, model · UGOS · bays and the system message; four facts (running for, temperature, serial, owner) and the power buttons.',
        strengths: ['Recognisable at a glance', 'Every field, nothing hidden', 'Bays tie this section to the disks below'],
        tradeoffs: ['Taller than a status line', 'The drawing repeats what the disks section shows']
      },
      {
        id: 'B',
        name: 'Status line',
        Component: StatusLine,
        idea: 'One line: a pulsing status light, the name and status, the message; uptime and temperature on the right. Below, the identity as quiet rows, then the buttons.',
        strengths: ['Calm and short', 'Status first, details second', 'Rows match the disk sleds'],
        tradeoffs: ['Less visual', 'Temperature only as words here (the dials are in Processor & memory)']
      },
      {
        id: 'C',
        name: 'Health story',
        Component: StatusStory,
        idea: 'One sentence says how the NAS is (“The NAS is normal and has run for 41 days… It is 44 °C, normal.”), then the message and identity; beside it, the power actions as large tiles that say what each does.',
        strengths: ['Reads as an answer, not a table', 'Power actions are clear about their effect'],
        tradeoffs: ['Big buttons for rare actions', 'The sentence gets long on a phone']
      }
    ]
  },
  {
    id: 'compute',
    batch: 2,
    title: 'Processor & memory',
    reads: 'processor model, cores, threads, clock, use and temperature; memory use, used, cache, free, usable and total',
    recommended: 'B',
    chosen: 'B',
    why: 'The spec sheet gives processor and memory a card each, so the memory breakdown classic showed (used, cache, free, usable) has room. A is the most compact; C is the best for spotting what is high.',
    concepts: [
      {
        id: 'A',
        name: 'Three dials',
        Component: ComputeDials,
        idea: 'Processor, temperature and memory as three Live load dials in one card, the processor model and specs as chips, memory as a used / cache / free bar.',
        strengths: ['Closest to classic', 'Compact'],
        tradeoffs: ['Memory details are small', 'Three dials compete']
      },
      {
        id: 'B',
        name: 'Spec sheet',
        Component: ComputeSheet,
        idea: 'Two cards. Processor: the model as title, cores / threads / clock chips, use and temperature dials. Memory: a dial, the five numbers as rows, the composition bar.',
        strengths: ['Every memory number readable', 'Status chip per card says if anything is high'],
        tradeoffs: ['Two cards for one section', 'Taller on a phone']
      },
      {
        id: 'C',
        name: 'Bars',
        Component: ComputeBars,
        idea: 'Three long bars (processor, temperature, memory) with value and word, the memory composition bar, then the specs as four facts.',
        strengths: ['Easiest to compare', 'Shortest for all it shows'],
        tradeoffs: ['No dials (the rest of the page has them)', 'Plainer']
      }
    ]
  },
  {
    id: 'throughput',
    batch: 2,
    title: 'Throughput',
    reads: 'LAN download and upload, physical disk read and write, volume read and write, live and over the window',
    recommended: 'B',
    chosen: 'A',
    why: 'The switcher keeps all six live rates in view as three tiles and gives the chart you pick the full width. A shows all three charts at once but small; C is the most compact.',
    concepts: [
      {
        id: 'A',
        name: 'Three charts',
        Component: ThroughputCards,
        idea: 'Network, Disks and Volume as three cards side by side, each with its live rates and its chart.',
        strengths: ['Everything at once', 'Matches the live page today'],
        tradeoffs: ['Small charts on a desktop', 'Three tall cards on a phone']
      },
      {
        id: 'B',
        name: 'Switcher',
        Component: ThroughputSwitcher,
        idea: 'Three tiles show the live rates and pick the chart; the chosen one draws large below.',
        strengths: ['Large, readable chart', 'Six live numbers always visible'],
        tradeoffs: ['One chart at a time', 'A tap to compare']
      },
      {
        id: 'C',
        name: 'Sparklines',
        Component: ThroughputRows,
        idea: 'One card, a row per flow: the live rates on the left, a short chart on the right.',
        strengths: ['Most compact', 'All three shapes at once'],
        tradeoffs: ['Charts too short to read values', 'Busy on a phone']
      }
    ]
  },
  {
    id: 'fans',
    batch: 2,
    title: 'Fans & power',
    reads: 'fan status, processor and case fan speeds, fan mode and power mode (changeable)',
    recommended: 'C',
    chosen: 'B',
    why: 'Profiles say what each mode does before you pick it, which classic didn’t. A is the shortest; B makes the fans themselves visible.',
    concepts: [
      {
        id: 'A',
        name: 'Controls',
        Component: FansControls,
        idea: 'Fan status chip, the two speeds as a legend, fan and power modes as segmented switches.',
        strengths: ['Short', 'Same controls as classic'],
        tradeoffs: ['Doesn’t say what a mode does']
      },
      {
        id: 'B',
        name: 'Fan dials',
        Component: FansDials,
        idea: 'Each fan turning at a pace set by its speed, the RPM big; the modes in a card beside.',
        strengths: ['Lively: you see the fans work', 'Speeds easy to read'],
        tradeoffs: ['Motion on the page (still when reduced motion is on)', 'Two cards']
      },
      {
        id: 'C',
        name: 'Profiles',
        Component: FansProfiles,
        idea: 'Each mode as a card with what it does (“Quiet: slowest fans; the disks run warmer”), the current one filled; the speeds as a footer.',
        strengths: ['Explains the choice', 'Large touch targets'],
        tradeoffs: ['Taller', 'Mode notes are general, not from UGreen']
      }
    ]
  },
  {
    id: 'hostOverview',
    batch: 3,
    subject: 'host',
    title: 'Host · overview',
    reads: 'uptime (since when and for how long), the IPv4 address on end0, and how processor, temperature, memory and disk are',
    recommended: 'B',
    chosen: 'B',
    why: 'The machine card says at once whether the host is fine and shows the four readings as the standard dials, with uptime and address as rows. A is today’s live page with words added; C reads best but is the slowest to scan.',
    concepts: [
      {
        id: 'A',
        name: 'Facts',
        Component: OverviewFacts,
        idea: 'One card, a verdict chip (“All normal” or what is high), then six tiles: up for, IPv4, processor, temperature, memory, disk, each with its word.',
        strengths: ['Densest', 'Closest to the live page today'],
        tradeoffs: ['Six equal tiles: nothing stands out', 'Repeats numbers the sections below show']
      },
      {
        id: 'B',
        name: 'Machine',
        Component: OverviewMachine,
        idea: 'The host drawn as a box with a status light, the verdict, uptime and address as rows; four small dials (processor, temperature, memory, disk) beside.',
        strengths: ['Health at a glance', 'Same dials as the rest of the app', 'Matches the NAS status line'],
        tradeoffs: ['Dials repeat the sections below', 'Taller on a phone']
      },
      {
        id: 'C',
        name: 'Story',
        Component: OverviewStory,
        idea: 'One sentence (“Home Assistant has been up for 26 days at 192.168.1.20. Processor at 9 %, … : all normal.”) and a chip per reading.',
        strengths: ['Reads as an answer', 'Short'],
        tradeoffs: ['Slower to scan for a number', 'The sentence gets long on a phone']
      }
    ]
  },
  {
    id: 'hostCpu',
    batch: 3,
    subject: 'host',
    title: 'Host · processor',
    reads: 'processor use and temperature with now / average / peak, the 1, 5 and 15 minute load averages, and their history (together or apart)',
    recommended: 'A',
    chosen: 'A',
    why: 'Gauges & loads is the live page today, already on the standard dials, with the classic Together / Apart switch. B gives one large chart; C is the most compact and adds whether the load is rising.',
    concepts: [
      {
        id: 'A',
        name: 'Gauges & loads',
        Component: CpuGauges,
        idea: 'Use and temperature as two gauge cards with now / average / peak; the load averages card beside with its chart, together or apart.',
        strengths: ['Closest to classic', 'Now / average / peak in words'],
        tradeoffs: ['Three cards', 'Use and temperature have no chart']
      },
      {
        id: 'B',
        name: 'Switcher',
        Component: CpuSwitcher,
        idea: 'Three tiles (use, temperature, load) show the live values and pick one large chart below.',
        strengths: ['Every reading charted, large', 'Calm: one chart at a time'],
        tradeoffs: ['A tap to see another chart', 'No apart view for the loads']
      },
      {
        id: 'C',
        name: 'Bars',
        Component: CpuBars,
        idea: 'Use and temperature as long bars with a short chart under each; the three loads as numbers with rising / steady / falling, and their chart.',
        strengths: ['Everything charted at once', 'Says if the load is rising'],
        tradeoffs: ['Short charts', 'No dials']
      }
    ]
  },
  {
    id: 'hostSpace',
    batch: 3,
    subject: 'host',
    title: 'Host · memory & disk',
    reads: 'memory and disk: share used, used, free and total',
    recommended: 'C',
    chosen: 'C',
    why: 'Trend keeps classic’s numbers and adds the history the recorder already keeps, so a disk slowly filling or memory creeping up shows. A is the live page today; B is the most compact.',
    concepts: [
      {
        id: 'A',
        name: 'Two gauges',
        Component: SpaceGauges,
        idea: 'A card each: the dial with “of total”, then used and free with their share.',
        strengths: ['Closest to classic and the live page', 'Matches the NAS volume gauges'],
        tradeoffs: ['No history']
      },
      {
        id: 'B',
        name: 'Bars',
        Component: SpaceBars,
        idea: 'One card, a thick bar each with a mark where it starts to be high, then used, free and total.',
        strengths: ['Shortest', 'Easy to compare memory and disk'],
        tradeoffs: ['No dials', 'No history']
      },
      {
        id: 'C',
        name: 'Trend',
        Component: SpaceTrend,
        idea: 'A card each: the dial with used / free / total as rows, and the share used over the window as a chart.',
        strengths: ['Shows filling up over time', 'Every number as a row'],
        tradeoffs: ['Taller', 'Adds a chart classic didn’t have']
      }
    ]
  },
  {
    id: 'hostNet',
    batch: 3,
    subject: 'host',
    title: 'Host · network',
    reads: 'the end0 interface: in and out rate, packets in and out since start, and the history of both',
    recommended: 'C',
    chosen: 'A',
    why: 'The interface card puts the address, the two directions and their chart in one place, with packets as a quiet footer. A is the live page today; B gives the chart you pick the full width.',
    concepts: [
      {
        id: 'A',
        name: 'Two charts',
        Component: NetCharts,
        idea: 'Throughput and packets as two cards side by side, each with its live values and chart.',
        strengths: ['Closest to classic', 'Both charts at once'],
        tradeoffs: ['Packets get as much room as throughput']
      },
      {
        id: 'B',
        name: 'Switcher',
        Component: NetSwitcher,
        idea: 'Two tiles (throughput now, packets since start) pick one large chart; the address in the header.',
        strengths: ['Large chart', 'Compact'],
        tradeoffs: ['One chart at a time']
      },
      {
        id: 'C',
        name: 'Interface',
        Component: NetInterface,
        idea: 'The end0 interface with its address, coming in and going out as two large readings, the throughput chart, and packets with a short chart as a footer.',
        strengths: ['Reads like the port it is', 'Throughput first, packets second'],
        tradeoffs: ['Packets chart is short']
      }
    ]
  },
  ...ROUTER_PARTS,
  ...NET_PARTS
];

export interface Batch {
  id: number;
  title: string;
  status: 'review' | 'next' | 'later' | 'chosen';
  parts: { name: string; note: string }[];
}

export const SYSTEM_BATCHES: Batch[] = [
  { id: 1, title: 'NAS · storage', status: 'chosen', parts: [{ name: 'Disks & bays', note: 'Sleds, Matrix, Focus' }, { name: 'Storage pool', note: 'Capacity bar, Ring, RAID map' }, { name: 'Volume', note: 'Overview, Gauges, Chart first' }] },
  { id: 2, title: 'NAS · overview', status: 'chosen', parts: [{ name: 'Status & controls', note: 'identity, server and temperature status, runtime, last boot, reboot / shutdown / wake' }, { name: 'Processor & memory', note: 'CPU model, cores, clock, usage, temperature; RAM used, free, usable, cache' }, { name: 'Throughput', note: 'LAN, disk and volume rates with history' }, { name: 'Fans & power', note: 'fan status and speeds, fan and power modes' }] },
  { id: 3, title: 'Home Assistant host', status: 'chosen', parts: [{ name: 'Overview', note: 'uptime, address, how it is' }, { name: 'Processor', note: 'use, temperature, load averages, history' }, { name: 'Memory & disk', note: 'used, free, total' }, { name: 'Network', note: 'end0 rates and packets, history' }] },
  { id: 4, title: 'TP-Link router', status: 'chosen', parts: [{ name: 'Overview', note: 'internet, addresses, load, restart, router page' }, { name: 'Clients', note: 'networks, bands, signal, speeds, top users, weak Wi-Fi, block, reserve' }, { name: 'Wi-Fi', note: 'home, guest, IoT and MLO by band' }, { name: 'Mesh', note: 'units, links, devices' }, { name: 'Who came and went', note: 'online / offline and new devices from the recorder' }] },
  { id: 5, title: 'AdGuard Home', status: 'chosen', parts: [{ name: 'Overview', note: 'protection, queries, blocked, rules, answer time, version' }, { name: 'DNS traffic', note: 'rolling 24 h counts over time' }, { name: 'Policies', note: 'five switches with what each caught' }, { name: 'Filter lists', note: 'add, turn on / off, remove, refresh' }] },
  { id: 6, title: 'Speed test', status: 'chosen', parts: [{ name: 'Overview', note: 'down, up, ping, jitter, server, run a test' }, { name: 'History', note: 'bandwidth and latency' }, { name: 'Bufferbloat', note: 'grade and jitter under load' }, { name: 'Plan', note: 'measured against what you pay for' }] }
];
