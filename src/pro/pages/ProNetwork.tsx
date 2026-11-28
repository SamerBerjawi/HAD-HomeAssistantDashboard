/**
 * Pro Network page (owner, 2026-11-28: the classic page's layout as pro cards, real data only):
 * the classic tabs (TP-Link router, AdGuard Home, speed test), each shown when Home Assistant has
 * it, as a Kokonut SmoothTab beside the history window (day, week, month, 3 months); Refresh in
 * the header ⋮. Loading, not set up and "HA unreachable" page states, as the System page's.
 */
import { useMemo, useRef, useState } from 'react';
import { DashboardSpeed01Icon, RefreshIcon, Router01Icon, Shield01Icon } from '@hugeicons/core-free-icons';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useProPageHeader } from '../components/pageHeaderContext';
import { useNetworkHome, type NetRange, type NetTab } from '../hooks/useNetworkHome';
import { readAdGuard, readRouter, readSpeedTest } from '../lib/network/network';
import { SmoothTab } from '../ui/kokonutui/SmoothTab';
import AdGuardTab from './network/AdGuardTab';
import RouterTab from './network/RouterTab';
import SpeedTestTab from './network/SpeedTestTab';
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
  { id: 'speed', title: 'Speed test', icon: DashboardSpeed01Icon }
];

export default function ProNetwork() {
  const states = useAutoLayoutStore((s) => s.rawStates);
  const haUrl = useAutoLayoutStore((s) => s.serverUrl);
  // Which tabs exist decides the open one before the hook loads that tab's history.
  const present = useMemo(() => ({ router: !!readRouter(states), adguard: !!readAdGuard(states), speed: !!readSpeedTest(states) }), [states]);
  const items = TABS.filter((t) => present[t.id]);
  const [picked, setPicked] = useState<NetTab>('router');
  const tab = present[picked] ? picked : (items[0]?.id ?? 'router');
  const net = useNetworkHome(tab);

  const refreshRef = useRef(net.refresh);
  refreshRef.current = net.refresh;
  const menu = useMemo(() => [{ id: 'refresh', label: 'Refresh history', icon: RefreshIcon, onAction: () => void refreshRef.current() }], []);
  useProPageHeader({ menu });

  const page = (
    <div className="@container flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        {items.length > 1 ? <SmoothTab items={items} value={tab} onChange={(id) => setPicked(id as NetTab)} label="Network sections" mobileIconOnlyInactive className="min-w-0" /> : null}
        <div className="ml-auto">
          <WindowToggle options={WINDOWS} value={net.range} onChange={(v) => net.setRange(v as NetRange)} />
        </div>
      </div>
      {tab === 'router' && net.router ? <RouterTab net={net} /> : tab === 'adguard' && net.adguard ? <AdGuardTab net={net} /> : tab === 'speed' && net.speed ? <SpeedTestTab net={net} /> : null}
    </div>
  );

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
