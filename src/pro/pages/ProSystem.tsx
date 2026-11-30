/**
 * Pro System page (owner, 2026-11-28: the classic page's layout as pro cards, real data only):
 * the classic tabs (Home Assistant host, UGreen NAS) as a Kokonut SmoothTab, the telemetry window
 * (1 h / 6 h / 24 h) beside it, Refresh in the header ⋮. Loading, not set up and "HA unreachable"
 * page states, as Mobility's and Vacuums'.
 * Since 2026-11-30 the tabs are sections of cards (each of their parts) the user arranges with Customize page.
 */
import { useMemo, useRef } from 'react';
import { RefreshIcon } from '@hugeicons/core-free-icons';
import type { HistoryTimeRange } from '@/hooks/useSystemMetrics';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useProPageHeader } from '../components/pageHeaderContext';
import { useSystemHost } from '../hooks/useSystemHost';
import { useNasHome } from '../hooks/useNasHome';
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
  // Bare: each part's card already says what it is; the headings show while customizing.
  const sections = [{ id: 'host', title: 'Home Assistant host', bare: true }, ...(nas.present ? [{ id: 'nas', title: nas.model.name || 'NAS', bare: true }] : [])];
  const cards = [...(host.notSetUp ? [] : hostParts.map((p) => wideCard(p.id, 'host', p.title, p.node))), ...(nas.present ? nasParts.map((p) => wideCard(p.id, 'nas', p.title, p.node)) : [])];
  const page = (
    <>
      <CustomPage id="system" label="System" sections={sections} cards={cards} header={<WindowToggle options={WINDOWS} value={host.timeRange} onChange={(v) => setRange(v as HistoryTimeRange)} />} />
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
