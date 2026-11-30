/**
 * Pro Network page (owner, 2026-11-28: the classic page's layout as pro cards, real data only):
 * the classic tabs (TP-Link router, AdGuard Home, speed test), each shown when Home Assistant has
 * it, as a Kokonut SmoothTab beside the history window (day, week, month, 3 months); Refresh in
 * the header ⋮. Loading, not set up and "HA unreachable" page states, as the System page's.
 * Since 2026-11-30 the tabs are sections of cards (each of their parts) the user arranges with Customize page.
 */
import { useMemo, useRef } from 'react';
import { RefreshIcon, Router01Icon } from '@hugeicons/core-free-icons';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useProPageHeader } from '../components/pageHeaderContext';
import { useNetworkHome, type NetRange } from '../hooks/useNetworkHome';
import { useAdGuardParts } from './network/AdGuardTab';
import { useRouterParts } from './network/RouterTab';
import { useSpeedTestParts } from './network/SpeedTestTab';
import { CustomPage, wideCard, type PageSection } from './layout/CustomPage';
import { NotSetUp, PageLoading, Unreachable, WindowToggle } from './system/pageStates';

const WINDOWS = [
  { id: '1D', label: 'Day' },
  { id: '1W', label: 'Week' },
  { id: '1M', label: 'Month' },
  { id: '3M', label: '3 months' }
] as const;
const SECTIONS: PageSection[] = [
  { id: 'router', title: 'Router', bare: true },
  { id: 'adguard', title: 'AdGuard Home', bare: true },
  { id: 'speed', title: 'Speed test', bare: true }
];

export default function ProNetwork() {
  const haUrl = useAutoLayoutStore((s) => s.serverUrl);
  const net = useNetworkHome();

  const refreshRef = useRef(net.refresh);
  refreshRef.current = net.refresh;
  const menu = useMemo(() => [{ id: 'refresh', label: 'Refresh history', icon: RefreshIcon, onAction: () => void refreshRef.current() }], []);
  useProPageHeader({ menu });

  const parts = { router: useRouterParts({ net }), adguard: useAdGuardParts({ net }), speed: useSpeedTestParts({ net }) };
  const cards = SECTIONS.flatMap((sec) => parts[sec.id as keyof typeof parts].map((p) => wideCard(p.id, sec.id, p.title, p.node)));
  const page = <CustomPage id="network" label="Network" sections={SECTIONS} cards={cards} header={<WindowToggle options={WINDOWS} value={net.range} onChange={(v) => net.setRange(v as NetRange)} />} />;

  return (
    <div className="min-w-0">
      {net.loading ? (
        <PageLoading />
      ) : net.offline ? (
        <Unreachable>{cards.length ? page : null}</Unreachable>
      ) : net.notSetUp ? (
        <NotSetUp haUrl={haUrl} icon={Router01Icon} title="Nothing to show yet" body="Add your TP-Link router, AdGuard Home or the Ookla speed test integration in Home Assistant to see them here." />
      ) : (
        page
      )}
    </div>
  );
}
