/**
 * Batches 5 (AdGuard Home) and 6 (speed test) of the System & Network studio (owner, 2026-11-28:
 * "let's do AdGuard and Speedtest"). AdGuard: the core integration's eight sensors (rolling totals
 * over AdGuard's 24-hour statistics window), its six switches, its update entity where there is
 * one, and its filter-list services. Speed test: the Ookla Speedtest integration (HACS), read by
 * both its entity names and its README's, or the core Speedtest.net one.
 * Owner's picks, 2026-11-28: C, A, B, A for AdGuard; C, A, a mix of A, B and C (`BloatMix`), A for the speed test.
 */
import type { Part } from './systemCatalog';
import { OverviewGauge, OverviewLine as AdGuardLine, OverviewShield, TrafficCards, TrafficChart, TrafficShare } from './AdGuardTrafficConcepts';
import { ListsCompact, ListsForm, ListsSuggested, PoliciesLayers, PoliciesList, PoliciesTiles } from './AdGuardPolicyConcepts';
import { HistoryCharts, HistoryResults, HistorySwitcher, OverviewDials, OverviewLine as SpeedLine, OverviewReadouts } from './SpeedOverviewConcepts';
import { BloatBands, BloatGrade, BloatLadder, PlanBars, PlanGauges, PlanSentence } from './SpeedLatencyConcepts';

export const NET_PARTS: Part[] = [
  {
    id: 'adguardOverview',
    chosen: 'C',
    batch: 5,
    subject: 'adguard',
    title: 'AdGuard · overview',
    reads: 'protection (the master switch, asked first when turning it off), queries and blocked over the last 24 hours with their share, filter rules, answer time, and the version with any update Home Assistant knows of',
    recommended: 'A',
    why: 'The shield says first whether you are protected, the thing that matters most, with the numbers as tiles under it. B is the shortest; C leads with the share blocked, as classic’s Query activity did.',
    concepts: [
      { id: 'A', name: 'Shield', Component: OverviewShield, idea: 'A large shield in green or red with “Protecting” or “Protection off”, the switch, then queries, blocked, rules and answer time as tiles and the version.', strengths: ['Protected or not at a glance', 'Every number'], tradeoffs: ['Taller'] },
      { id: 'B', name: 'Status line', Component: AdGuardLine, idea: 'One line: a light, the status, the numbers inline and the switch at the end; the version under it.', strengths: ['Shortest', 'Matches the NAS status line'], tradeoffs: ['Numbers small', 'Wraps on a phone'] },
      { id: 'C', name: 'Gauge', Component: OverviewGauge, idea: 'The share blocked as the standard dial; the switch, queries, allowed and blocked beside it, then rules and answer time.', strengths: ['Same dial as the other pages', 'Allowed and blocked side by side'], tradeoffs: ['A high share isn’t good or bad, yet a dial suggests it'] }
    ]
  },
  {
    id: 'adguardTraffic',
    chosen: 'A',
    batch: 5,
    subject: 'adguard',
    title: 'AdGuard · DNS traffic',
    reads: 'the recorder’s history of queries, blocked, malware and phishing, and adult sites, each as AdGuard’s rolling 24-hour count; safe searches enforced',
    recommended: 'B',
    why: 'One chart shows how queries and blocks move together, which four small charts hide, and the threat counts stay as tiles. A is classic; C is for watching the share (a drop means a list or protection went off).',
    concepts: [
      { id: 'A', name: 'Four charts', Component: TrafficCards, idea: 'Classic’s four cards, each with its number now and a small chart.', strengths: ['Closest to classic', 'Each count on its own'], tradeoffs: ['Four small charts', 'Threats rarely move, so two charts are flat'] },
      { id: 'B', name: 'One chart', Component: TrafficChart, idea: 'Queries and blocked as two lines on one chart, malware, adult sites and safe searches as tiles under it.', strengths: ['A large chart', 'Shows how they move together'], tradeoffs: ['Blocked line is low next to queries'] },
      { id: 'C', name: 'Share', Component: TrafficShare, idea: 'Today’s split as one bar (allowed, blocked), then the share blocked over time as a line fitted to the data.', strengths: ['A change in filtering shows at once', 'Short'], tradeoffs: ['Raw counts only in the legend'] }
    ]
  },
  {
    id: 'adguardPolicies',
    chosen: 'B',
    batch: 5,
    subject: 'adguard',
    title: 'AdGuard · policies',
    reads: 'filtering, safe browsing, parental control, safe search and query log, each with its switch and what it caught over the last 24 hours; paused while protection is off; turning the query log off asks first (it stops every AdGuard sensor)',
    recommended: 'C',
    why: 'Layers draws what AdGuard does: protection is the master and the filters only apply under it, and the query log sits apart because it feeds every number on the page. A is the plain list; B gives each policy its count as the headline.',
    concepts: [
      { id: 'A', name: 'List', Component: PoliciesList, idea: 'One card of switches in two columns, each with what it caught in 24 hours.', strengths: ['Closest to today', 'Compact'], tradeoffs: ['Doesn’t show that protection rules them all'] },
      { id: 'B', name: 'Tiles', Component: PoliciesTiles, idea: 'A tile per policy with its count as the number and the switch in the corner.', strengths: ['What each policy does, as a number', 'Five across on a desktop'], tradeoffs: ['Small switches', 'Five tiles on a phone'] },
      { id: 'C', name: 'Layers', Component: PoliciesLayers, idea: 'Protection on top, the four filters hanging under it on a line (dashed red when protection is off), the query log apart with its warning.', strengths: ['Shows how the switches relate', 'Query log warning in place'], tradeoffs: ['Repeats the protection switch from the overview'] }
    ]
  },
  {
    id: 'adguardLists',
    chosen: 'A',
    batch: 5,
    subject: 'adguard',
    title: 'AdGuard · filter lists',
    reads: 'rules across your lists and answer time; add a list (then refresh, as AdGuard needs), turn one on or off, remove it, refresh them all; every change asks first. Home Assistant has no entity listing your lists, so they can’t be shown',
    recommended: 'A',
    why: 'Suggested makes the common thing (adding a well-known list) one tap and an ask. B covers every service for lists you know the address of; C is the shortest.',
    concepts: [
      { id: 'A', name: 'Suggested', Component: ListsSuggested, idea: 'Rules and answer time, then four well-known lists (AdGuard DNS filter, AdAway, OISD Big, Steven Black) with Add, and Refresh.', strengths: ['One tap to add a good list', 'Says what each list blocks'], tradeoffs: ['Can’t tell which you already have'] },
      { id: 'B', name: 'By address', Component: ListsForm, idea: 'An address and a name, then Add, Turn on, Turn off and Remove, and Refresh.', strengths: ['Every list service', 'Any list'], tradeoffs: ['Needs the list’s address'] },
      { id: 'C', name: 'Compact', Component: ListsCompact, idea: 'The rule count with Refresh, the well-known lists as pills.', strengths: ['Shortest'], tradeoffs: ['No descriptions', 'No turning off or removing'] }
    ]
  },
  {
    id: 'speedOverview',
    chosen: 'C',
    batch: 6,
    subject: 'speed',
    title: 'Speed test · overview',
    reads: 'download, upload, ping and jitter from the last test, provider, test server, when it ran, the result on speedtest.net, and Run a test (asked first: it fills the line for about half a minute)',
    recommended: 'B',
    why: 'The dials put each speed on your plan’s scale, so “is this good” answers itself, with the rest as one line. A is classic’s two large numbers; C is a one-line result.',
    concepts: [
      { id: 'A', name: 'Readouts', Component: OverviewReadouts, idea: 'Download and upload as two large numbers, ping, jitter, provider and server as tiles, the buttons on top.', strengths: ['Closest to classic', 'Large numbers'], tradeoffs: ['Doesn’t say if it’s good'] },
      { id: 'B', name: 'Dials', Component: OverviewDials, idea: 'Download and upload as the standard dials on your plan’s scale (the plan’s top fifth in green), then ping, jitter, the grade under load, provider, server and when.', strengths: ['Good or not at a glance', 'Same dials as the other pages'], tradeoffs: ['Without a plan the dial’s scale is just round numbers'] },
      { id: 'C', name: 'Line', Component: SpeedLine, idea: 'Down, up and ping as one line of large numbers with the grade and Run; the details small under it.', strengths: ['Shortest', 'Reads like a speed test result'], tradeoffs: ['Wraps on a phone'] }
    ]
  },
  {
    id: 'speedHistory',
    chosen: 'A',
    batch: 6,
    subject: 'speed',
    title: 'Speed test · history',
    reads: 'the recorder’s hourly statistics of download, upload, ping and jitter (an hour without a test repeats the last result)',
    recommended: 'B',
    why: 'A large chart of the one you care about reads better than two crowded ones, and the tiles keep the latest values. A is classic; C lists the results as tests rather than as a line.',
    concepts: [
      { id: 'A', name: 'Two charts', Component: HistoryCharts, idea: 'Bandwidth and latency as two cards side by side.', strengths: ['Closest to classic', 'Everything at once'], tradeoffs: ['Upload is flat next to fibre’s download'] },
      { id: 'B', name: 'Switcher', Component: HistorySwitcher, idea: 'Four tiles (download, upload, ping, jitter) with the latest value pick one large chart.', strengths: ['A large chart', 'Each line on its own scale'], tradeoffs: ['One at a time'] },
      { id: 'C', name: 'Results', Component: HistoryResults, idea: 'Each change in the result, newest first: when, download and upload as bars, ping.', strengths: ['Reads as tests, not averages', 'Short'], tradeoffs: ['Eight latest only', 'Two tests in one hour show as one'] }
    ]
  },
  {
    id: 'speedBloat',
    chosen: 'mix',
    batch: 6,
    subject: 'speed',
    title: 'Speed test · latency under load',
    reads: 'the bufferbloat grade and what it means, how much ping rises under load, ping (average and highest) and jitter idle, while downloading and while uploading; how to turn the sensors on when they are off',
    recommended: 'B',
    why: 'The ladder shows what bufferbloat is, ping climbing while the line is busy, so the grade explains itself. A gives every number in a table; C places you on the integration’s own scale.',
    concepts: [
      { id: 'A', name: 'Grade', Component: BloatGrade, idea: 'The letter large with what it means and the rise in ms, then a table: idle, downloading, uploading by ping, highest and jitter.', strengths: ['Every number', 'The grade first'], tradeoffs: ['A table'] },
      { id: 'B', name: 'Ladder', Component: BloatLadder, idea: 'Idle, downloading and uploading ping as bars on one scale, the highest as a line, the rise over idle coloured by its band.', strengths: ['Shows what bufferbloat is', 'Which direction lags'], tradeoffs: ['Jitter left out'] },
      { id: 'C', name: 'Bands', Component: BloatBands, idea: 'The scale A+ to F with each band’s limit, a mark where your line sits, then the loaded pings and jitters.', strengths: ['Shows how far from the next grade', 'Short'], tradeoffs: ['Bands are the integration’s, not a standard'] }
    ]
  },
  {
    id: 'speedPlan',
    chosen: 'A',
    batch: 6,
    subject: 'speed',
    title: 'Speed test · your plan',
    reads: 'download and upload as a share of the plan speeds set in the integration’s options, the measured and plan speeds; how to set the plan when it isn’t',
    recommended: 'B',
    why: 'Bars against a plan line show both directions and a result above plan in one short card. A is classic’s dials; C says it in a sentence.',
    concepts: [
      { id: 'A', name: 'Gauges', Component: PlanGauges, idea: 'Classic’s dial per direction: the share of the plan, measured and plan speeds.', strengths: ['Closest to classic', 'Same dials'], tradeoffs: ['Two cards for two numbers', 'Above plan caps at 100%'] },
      { id: 'B', name: 'Bars', Component: PlanBars, idea: 'One card: a bar per direction against a line at the plan, the speeds and share beside it.', strengths: ['Short', 'Above plan still shows'], tradeoffs: ['Plainer'] },
      { id: 'C', name: 'Sentence', Component: PlanSentence, idea: '“You get 94% of the 1,000 Mbit/s download you pay for and …”, with one chip.', strengths: ['Reads at once', 'Shortest'], tradeoffs: ['No picture'] }
    ]
  }
];
