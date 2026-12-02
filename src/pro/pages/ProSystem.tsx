/**
 * Pro System page (owner, 2026-11-28: the classic page's layout as pro cards, real data only):
 * the classic tabs (Home Assistant host, UGreen NAS) as a Kokonut SmoothTab, the telemetry window
 * (1 h / 6 h / 24 h) beside it, Refresh in the header ⋮. Loading, not set up and "HA unreachable"
 * page states, as Mobility's and Vacuums'.
 * Since 2026-11-30 the tabs are sections of cards (each of their parts) the user arranges with Customize page.
 */
import { useMemo, useRef, useState } from 'react';
import { CpuIcon, DatabaseIcon, RefreshIcon } from '@hugeicons/core-free-icons';
import type { HistoryTimeRange } from '@/hooks/useSystemMetrics';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useProPageHeader } from '../components/pageHeaderContext';
import { useSystemHost } from '../hooks/useSystemHost';
import { useNasHome } from '../hooks/useNasHome';
import { SmoothTab } from '../ui/kokonutui/SmoothTab';
import { useHostParts } from './system/HostTab';
import { CustomPage, wideCard } from './layout/CustomPage';
import { NotSetUp, PageLoading, Unreachable, WindowToggle } from './system/pageStates';
import { useNasParts } from './system/NasTab';

const WINDOWS = [
  { id: '1h', label: '1 h' },
  { id: '6h', label: '6 h' },
  { id: '24h', label: '24 h' }
] as const;

export default function ProSystem() {
  const host = useSystemHost();
  const nas = useNasHome();
  const haUrl = useAutoLayoutStore((s) => s.serverUrl);
  const isLive = useAutoLayoutStore((s) => s.isLiveMode);
  const refreshRef = useRef(() => {});
  refreshRef.current = () => {
    host.refreshHistory();
    if (nas.present) nas.refresh();
  };
  const menu = useMemo(() => [{ id: 'refresh', label: 'Refresh history', icon: RefreshIcon, onAction: () => refreshRef.current() }], []);
  useProPageHeader({ menu });

  const setRange = (v: HistoryTimeRange) => {
    host.setTimeRange(v);
    nas.setTimeRange(v);
  };
  const hostParts = useHostParts({ m: host.metrics, history: host.historyData, has: host.has, loadingHistory: host.isLoadingHistory, live: isLive });
  const { parts: nasParts, dialog } = useNasParts({ nas });
  const items = [
    ...(host.notSetUp ? [] : [{ id: 'host', title: 'Home Assistant', icon: CpuIcon }]),
    ...(nas.present ? [{ id: 'nas', title: nas.model.name || 'NAS', icon: DatabaseIcon }] : [])
  ];
  const [picked, setPicked] = useState<'host' | 'nas'>('host');
  const tab = (items.some((i) => i.id === picked) ? picked : items[0]?.id ?? 'host') as 'host' | 'nas';
  const activeTitle = items.find((i) => i.id === tab)?.title ?? (tab === 'nas' ? 'NAS' : 'Home Assistant');
  const activeCards = (tab === 'nas' ? nasParts : hostParts).map((p) => wideCard(p.id, tab, p.title, p.node));
  const header = (
    <div className="flex flex-wrap items-center gap-2">
      {items.length > 1 ? <SmoothTab items={items} value={tab} onChange={(id) => setPicked(id as 'host' | 'nas')} label="System sections" mobileIconOnlyInactive className="min-w-0" /> : null}
      <div className="ml-auto">
        <WindowToggle options={WINDOWS} value={host.timeRange} onChange={(v) => setRange(v as HistoryTimeRange)} />
      </div>
    </div>
  );
  const page = (
    <>
      <CustomPage key={tab} id={`system:${tab}`} label={activeTitle} sections={[{ id: tab, title: activeTitle, bare: true }]} cards={activeCards} header={header} />
      {dialog}
    </>
  );

  const none = host.notSetUp && !nas.present;
  return (
    <div className="min-w-0">
      {host.loading && !nas.present ? (
        <PageLoading />
      ) : host.offline ? (
        <Unreachable>{none ? null : page}</Unreachable>
      ) : none ? (
        <NotSetUp haUrl={haUrl} title="Nothing to show yet" body="Add Home Assistant’s System Monitor integration to see its processor, memory, disk and network here. A UGreen NAS appears from its integration." />
      ) : (
        page
      )}
    </div>
  );
}
