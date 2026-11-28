/**
 * Pro System page (owner, 2026-11-28: the classic page's layout as pro cards, real data only):
 * the classic tabs (Home Assistant host, UGreen NAS) as a Kokonut SmoothTab, the telemetry window
 * (1 h / 6 h / 24 h) beside it, Refresh in the header ⋮. Loading, not set up and "HA unreachable"
 * page states, as Mobility's and Vacuums'.
 */
import { useMemo, useRef, useState } from 'react';
import { CpuIcon, DatabaseIcon, RefreshIcon } from '@hugeicons/core-free-icons';
import type { HistoryTimeRange } from '@/hooks/useSystemMetrics';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useProPageHeader } from '../components/pageHeaderContext';
import { useSystemHost } from '../hooks/useSystemHost';
import { useNasHome } from '../hooks/useNasHome';
import { SmoothTab } from '../ui/kokonutui/SmoothTab';
import HostTab from './system/HostTab';
import { NotSetUp, PageLoading, Unreachable, WindowToggle } from './system/pageStates';
import NasTab from './system/NasTab';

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
  const [picked, setPicked] = useState<'host' | 'nas'>('host');
  const tab = picked === 'nas' && !nas.present ? 'host' : picked;

  const refreshRef = useRef(() => {});
  refreshRef.current = () => (tab === 'nas' ? nas.refresh() : host.refreshHistory());
  const menu = useMemo(() => [{ id: 'refresh', label: 'Refresh history', icon: RefreshIcon, onAction: () => refreshRef.current() }], []);
  useProPageHeader({ menu });

  const range = tab === 'nas' ? nas.timeRange : host.timeRange;
  const setRange = (v: HistoryTimeRange) => {
    host.setTimeRange(v);
    nas.setTimeRange(v);
  };
  const items = [
    { id: 'host', title: 'Home Assistant host', icon: CpuIcon },
    ...(nas.present ? [{ id: 'nas', title: nas.model.name || 'NAS', icon: DatabaseIcon }] : [])
  ];
  const body =
    tab === 'nas' ? (
      <NasTab nas={nas} />
    ) : (
      <HostTab m={host.metrics} history={host.historyData} has={host.has} loadingHistory={host.isLoadingHistory} live={isLive} />
    );
  const page = (
    <div className="@container flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        {items.length > 1 ? <SmoothTab items={items} value={tab} onChange={(id) => setPicked(id as 'host' | 'nas')} label="System sections" mobileIconOnlyInactive className="min-w-0" /> : null}
        <div className="ml-auto">
          <WindowToggle options={WINDOWS} value={range} onChange={(v) => setRange(v as HistoryTimeRange)} />
        </div>
      </div>
      {body}
    </div>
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
