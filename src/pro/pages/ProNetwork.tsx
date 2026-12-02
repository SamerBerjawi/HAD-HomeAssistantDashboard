/**
 * Pro Network page (owner, 2026-11-28: the classic page's layout as pro cards, real data only):
 * the classic tabs (TP-Link router, AdGuard Home, speed test), each shown when Home Assistant has
 * it, as a Kokonut SmoothTab beside the history window (day, week, month, 3 months); Refresh in
 * the header ⋮. Loading, not set up and "HA unreachable" page states, as the System page's.
 * Since 2026-11-30 the tabs are sections of cards (each of their parts) the user arranges with Customize page.
 */
import { useMemo, useRef, useState } from 'react';
import { DashboardSpeed01Icon, RefreshIcon, Router01Icon, Shield01Icon } from '@hugeicons/core-free-icons';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useProPageHeader } from '../components/pageHeaderContext';
import { useNetworkHome, type NetRange, type NetTab } from '../hooks/useNetworkHome';
import { SmoothTab } from '../ui/kokonutui/SmoothTab';
import { useAdGuardParts } from './network/AdGuardTab';
import { useRouterParts } from './network/RouterTab';
import { useSpeedTestParts } from './network/SpeedTestTab';
import { CustomPage, wideCard } from './layout/CustomPage';
import { NotSetUp, PageLoading, Unreachable, WindowToggle } from './system/pageStates';

const WINDOWS = [
  { id: '1D', label: 'Day' },
  { id: '1W', label: 'Week' },
  { id: '1M', label: 'Month' },
  { id: '3M', label: '3 months' }
] as const;
const TABS: { id: NetTab; title: string; icon: typeof Router01Icon }[] = [
  { id: 'router', title: 'Router', icon: Router01Icon },
  { id: 'adguard', title: 'AdGuard Home', icon: Shield01Icon },
  { id: 'speed', title: 'SpeedTest', icon: DashboardSpeed01Icon }
];

export default function ProNetwork() {
  const haUrl = useAutoLayoutStore((s) => s.serverUrl);
  const net = useNetworkHome();

  const refreshRef = useRef(net.refresh);
  refreshRef.current = net.refresh;
  const menu = useMemo(() => [{ id: 'refresh', label: 'Refresh history', icon: RefreshIcon, onAction: () => void refreshRef.current() }], []);
  useProPageHeader({ menu });

  const parts = { router: useRouterParts({ net }), adguard: useAdGuardParts({ net }), speed: useSpeedTestParts({ net }) };
  const items = TABS.filter((t) => parts[t.id].length > 0);
  const [picked, setPicked] = useState<NetTab>('router');
  const tab = items.some((i) => i.id === picked) ? picked : (items[0]?.id ?? 'router');
  const activeTitle = items.find((i) => i.id === tab)?.title ?? 'Network';
  const activeCards = parts[tab].map((p) => wideCard(p.id, tab, p.title, p.node));
  const header = (
    <div className="flex flex-wrap items-center gap-2">
      {items.length > 1 ? <SmoothTab items={items} value={tab} onChange={(id) => setPicked(id as NetTab)} label="Network sections" mobileIconOnlyInactive className="min-w-0" /> : null}
      <div className="ml-auto">
        <WindowToggle options={WINDOWS} value={net.range} onChange={(v) => net.setRange(v as NetRange)} />
      </div>
    </div>
  );
  const page = <CustomPage key={tab} id={`network:${tab}`} label={activeTitle} sections={[{ id: tab, title: activeTitle, bare: true }]} cards={activeCards} header={header} />;

  return (
    <div className="min-w-0">
      {net.loading ? (
        <PageLoading />
      ) : net.offline ? (
        <Unreachable>{items.length ? page : null}</Unreachable>
      ) : net.notSetUp ? (
        <NotSetUp haUrl={haUrl} icon={Router01Icon} title="Nothing to show yet" body="Add your TP-Link router, AdGuard Home or the Ookla speed test integration in Home Assistant to see them here." />
      ) : (
        page
      )}
    </div>
  );
}
