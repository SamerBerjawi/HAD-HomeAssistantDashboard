/**
 * Batch 4 of the System & Network studio: the TP-Link router (owner, 2026-11-28: "the 3 tiers").
 * Tier 1 is HAD reading the integration properly (networks, bands, signal, speeds, mesh, admin
 * page); tier 2 the integration's own controls (block, Access Control, reservations); tier 3 who
 * came and went, from the recorder.
 * Owner's picks, 2026-11-28: B, B, B, A and "combine B and C", then "combine All clients with Who
 * came and went": the live Router tab shows every client with its lane and the digest tiles
 * (`ClientsActivity`) under the attention cards.
 */
import type { Part } from './systemCatalog';
import { OverviewConsole, OverviewGateway, OverviewPath, WifiBands, WifiGrid, WifiNetworks } from './RouterOverviewConcepts';
import { ClientsAttention, ClientsByNetwork, ClientsList } from './RouterClientConcepts';
import { ActivityDigest, ActivityLanes, ActivityTimeline, MeshCards, MeshList, MeshTree } from './RouterMeshConcepts';

export const ROUTER_PARTS: Part[] = [
  {
    id: 'routerOverview',
    batch: 4,
    subject: 'router',
    title: 'Router · overview',
    reads: 'internet status, connection type, WAN IPv4 / IPv6, router address, public IP, model and firmware, how long the internet has been up, processor and memory, devices and live traffic, restart, and the router page (pausing Home Assistant’s polling first)',
    chosen: 'B',
    recommended: 'B',
    why: 'The path says at once where a problem is: the internet, the router or your home, with every address as a row. A is the densest; C is a one-line status for when you rarely look.',
    concepts: [
      { id: 'A', name: 'Gateway', Component: OverviewGateway, idea: 'One card: the router’s name, model and firmware, the internet chip and the buttons; the facts as tiles and processor and memory as the standard dials.', strengths: ['Everything in one card', 'Same dials as the System page'], tradeoffs: ['Many equal tiles', 'Doesn’t say where a problem is'] },
      { id: 'B', name: 'Path', Component: OverviewPath, idea: 'Internet → router → home drawn as three stops with status lights and the live traffic on the line; the addresses, firmware and load below as rows.', strengths: ['Shows where it breaks', 'Live traffic on the path', 'Rows read easily'], tradeoffs: ['Load as words, not dials', 'Taller on a phone'] },
      { id: 'C', name: 'Console', Component: OverviewConsole, idea: 'A status line (pulsing light, internet and how long it’s been up, name, addresses, devices) with traffic and buttons, then processor and memory as bars.', strengths: ['Shortest', 'Matches the NAS status line'], tradeoffs: ['Addresses in one long line', 'IPv6 and firmware left out'] }
    ]
  },
  {
    id: 'routerClients',
    batch: 4,
    subject: 'router',
    title: 'Router · clients',
    reads: 'every device with its network (home Wi-Fi, guest, IoT, wired), band, signal, address and live speed; offline ones with when they left; who uses the most, weak Wi-Fi, new and blocked devices; each opens its sheet (details, block, reserve its IP)',
    chosen: 'B',
    recommended: 'B',
    why: 'Attention first answers the questions you open the page for (who is eating the bandwidth, who has bad Wi-Fi, who is new) before the full list. A is the classic list with filters; C sorts by network, useful with guest and IoT networks in use.',
    concepts: [
      { id: 'A', name: 'List', Component: ClientsList, idea: 'One card: the share per network as a bar, filters (all, each network, offline), then every device with its speed and signal.', strengths: ['Closest to classic', 'One place for every device'], tradeoffs: ['Problems hide in the list'] },
      { id: 'B', name: 'Attention first', Component: ClientsAttention, idea: 'Three cards (using the most now, weak Wi-Fi, new and blocked), then every device in two columns.', strengths: ['Answers the usual questions first', 'Weak Wi-Fi and new devices stand out'], tradeoffs: ['Longer page', 'A device can appear twice'] },
      { id: 'C', name: 'By network', Component: ClientsByNetwork, idea: 'A card per network (home Wi-Fi, guest, IoT, wired) with its devices, band and signal; offline ones in a card of their own.', strengths: ['Shows what is on guest and IoT', 'Each network’s traffic'], tradeoffs: ['No “top users”', 'Small networks get a whole card'] }
    ]
  },
  {
    id: 'routerWifi',
    batch: 4,
    subject: 'router',
    title: 'Router · Wi-Fi',
    reads: 'every network (home, guest, IoT, MLO) on 2.4, 5 and 6 GHz with its switch and the devices on it, and Home Assistant’s polling switch',
    chosen: 'B',
    recommended: 'A',
    why: 'The grid shows every network and band at once with its count, in the space of one card. B is today’s page with counts; C suits turning a whole band off.',
    concepts: [
      { id: 'A', name: 'Grid', Component: WifiGrid, idea: 'Networks as rows, bands as columns: a switch in each cell with the devices on it, the network’s total at the end.', strengths: ['Everything at once', 'Compact'], tradeoffs: ['Small switches on a phone', 'Scrolls sideways on a narrow phone'] },
      { id: 'B', name: 'Networks', Component: WifiNetworks, idea: 'A card per network with a switch per band and how many devices use it.', strengths: ['Closest to today', 'Large switches'], tradeoffs: ['Four cards for one subject'] },
      { id: 'C', name: 'Bands', Component: WifiBands, idea: 'A tile per band with its device count and a pill per network that turns it on or off.', strengths: ['Thinks in bands (6 GHz, 2.4 GHz)', 'Short'], tradeoffs: ['Pills are less obvious than switches', 'Counts per network only in A and B'] }
    ]
  },
  {
    id: 'routerMesh',
    batch: 4,
    subject: 'router',
    title: 'Router · mesh',
    reads: 'every unit (main router and satellites), model, how it links to the main router (wired, or wireless with its strength), connected or not, and how many devices use it',
    chosen: 'A',
    recommended: 'A',
    why: 'The tree is the mesh as it is: satellites hang off the main router and a weak or broken link shows on its line. B gives every field a row; C is the shortest.',
    concepts: [
      { id: 'A', name: 'Tree', Component: MeshTree, idea: 'The main router on top, satellites below on lines (dashed red when disconnected), each with its model, devices and link.', strengths: ['Shows the shape', 'Broken links obvious'], tradeoffs: ['Wide with many satellites'] },
      { id: 'B', name: 'Cards', Component: MeshCards, idea: 'A card per unit with a status chip and model, devices, link and address as rows.', strengths: ['Every field', 'Easy on a phone'], tradeoffs: ['Doesn’t show which hangs off which'] },
      { id: 'C', name: 'List', Component: MeshList, idea: 'A row per unit with a bar of the devices it carries and its link.', strengths: ['Shortest', 'Compares load across units'], tradeoffs: ['Plain'] }
    ]
  },
  {
    id: 'routerActivity',
    batch: 4,
    subject: 'router',
    title: 'Router · who came and went',
    reads: 'each device coming online and going offline and the first time it was seen, from Home Assistant’s recorder, over the page’s window (a week at most); each opens its sheet',
    chosen: 'mix',
    recommended: 'C',
    why: 'The digest leads with what you’d look for (anything new, anything restless) and keeps the latest changes short. A is the full log; B shows the whole day at a glance but no first sightings.',
    concepts: [
      { id: 'A', name: 'Timeline', Component: ActivityTimeline, idea: 'Every change newest first, grouped by day, with “Show all” past thirty.', strengths: ['Complete', 'Reads like a log'], tradeoffs: ['Long on a busy day'] },
      { id: 'B', name: 'Lanes', Component: ActivityLanes, idea: 'A lane per device across the window, green while it was online.', strengths: ['The whole day at a glance', 'Patterns (who sleeps when) show'], tradeoffs: ['No first sightings', 'Tall with many devices'] },
      { id: 'C', name: 'Digest', Component: ActivityDigest, idea: 'Four tiles (new devices, came online, went offline, most restless), the new devices, then the eight latest changes.', strengths: ['New devices first', 'Short'], tradeoffs: ['Older changes left out'] }
    ]
  }
];
