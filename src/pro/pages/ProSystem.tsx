/**
 * Pro System page (owner, 2026-11-28: the classic page's layout as pro cards, real data only):
 * the classic tabs (Home Assistant host, UGreen NAS) as a Kokonut SmoothTab, the telemetry window
 * (1 h / 6 h / 24 h) beside it, Refresh in the header ⋮. Loading, not set up and "HA unreachable"
 * page states, as Mobility's and Vacuums'.
 */
import { useMemo, useRef, useState } from 'react';
import { Alert, Button, Skeleton, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Alert02Icon, CpuIcon, DatabaseIcon, Link04Icon, RefreshIcon, Refresh01Icon, ServerStack01Icon } from '@hugeicons/core-free-icons';
import type { HistoryTimeRange } from '@/hooks/useSystemMetrics';
import { haWebSocketService } from '@/services/haWebSocket';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useProPageHeader } from '../components/pageHeaderContext';
import { useSystemHost } from '../hooks/useSystemHost';
import { useNasHome } from '../hooks/useNasHome';
import { SmoothTab } from '../ui/kokonutui/SmoothTab';
import HostTab from './system/HostTab';
import NasTab from './system/NasTab';

const WINDOWS = ['1h', '6h', '24h'] as const;

export function PageLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-4">
      <Skeleton className="h-11 w-72 rounded-full" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[88px] rounded-[20px]" />
        ))}
      </div>
      <Skeleton className="h-[260px] rounded-[26px]" />
    </div>
  );
}

export function NotSetUp({ haUrl, title, body }: { haUrl?: string | null; title: string; body: string }) {
  return (
    <section aria-label={title} className="pro-surface flex flex-col items-center gap-4 rounded-[32px] px-6 py-14 text-center">
      <span className="pro-soft grid size-16 place-items-center rounded-[22px]">
        <HugeiconsIcon icon={ServerStack01Icon} size={30} />
      </span>
      <div className="max-w-md">
        <h2 className="text-[26px] font-light tracking-tight">{title}</h2>
        <p className="mt-2 text-[15px] text-muted">{body}</p>
      </div>
      {haUrl ? (
        <Button variant="secondary" className="gap-1.5 rounded-full" onPress={() => window.open(`${haUrl.replace(/\/$/, '')}/config/integrations/dashboard`, '_blank', 'noopener,noreferrer')}>
          <HugeiconsIcon icon={Link04Icon} size={16} />
          Add an integration in Home Assistant
        </Button>
      ) : null}
    </section>
  );
}

export function Unreachable({ children }: { children?: React.ReactNode }) {
  const retry = () => {
    const url = haWebSocketService.getCurrentUrl();
    const token = haWebSocketService.getCurrentToken();
    if (url && token) haWebSocketService.connect(url, token, true);
  };
  return (
    <div className="flex flex-col gap-4">
      <Alert status="danger" className="items-center rounded-[22px]">
        <Alert.Indicator>
          <HugeiconsIcon icon={Alert02Icon} size={18} />
        </Alert.Indicator>
        <Alert.Content>
          <Alert.Title>Can’t reach Home Assistant</Alert.Title>
          <Alert.Description>Showing what was last reported. The controls are paused until it’s back.</Alert.Description>
        </Alert.Content>
        <Button size="sm" variant="danger" className="shrink-0 gap-1.5 rounded-full" onPress={retry}>
          <HugeiconsIcon icon={Refresh01Icon} size={15} />
          Retry
        </Button>
      </Alert>
      {children ? (
        <div aria-disabled="true" inert className="pointer-events-none opacity-55 grayscale-[35%]">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** The telemetry window toggle, shared by the System and Network pages. */
export function WindowToggle({ value, onChange }: { value: HistoryTimeRange; onChange: (v: HistoryTimeRange) => void }) {
  return (
    <ToggleButtonGroup aria-label="Telemetry window" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([value])} onSelectionChange={(k) => onChange([...k][0] as HistoryTimeRange)}>
      {WINDOWS.map((w) => (
        <ToggleButton key={w} id={w} className="px-3 text-[13px]">
          {w.replace('h', ' h')}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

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
          <WindowToggle value={range} onChange={setRange} />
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
