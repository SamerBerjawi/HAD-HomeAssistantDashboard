/**
 * The pro Network page's data: the router, AdGuard Home and speed test read by `lib/network`,
 * their history from Home Assistant (who came and went from the router trackers' recorder history,
 * AdGuard and speed test through the classic statistics services, which read the recorder too),
 * and their controls. The router has no throughput sensor, so it has no bandwidth history.
 * No history is invented: an empty chart says so. AdGuard's service draws sample history in demo.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import type { AdGuardTimeseriesPoint, NetworkTimeRange, SpeedTestTimeseriesPoint } from '@/types/network';
import { fetchAdGuardStatistics } from '@/services/haAdGuardStatistics';
import { fetchSpeedTestStatistics } from '@/services/haSpeedTestStatistics';
import { haWebSocketService } from '@/services/haWebSocket';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { readAdGuard, readRouter, readSpeedTest, routerPresence, type Span } from '../lib/network/network';
import { useServiceCall } from '../widgets/shared/useServiceCall';

export type NetTab = 'router' | 'adguard' | 'speed';
export const RANGE_HOURS: Record<'1D' | '1W' | '1M' | '3M', number> = { '1D': 24, '1W': 168, '1M': 720, '3M': 2160 };
export type NetRange = keyof typeof RANGE_HOURS;
/** The recorder keeps 10 days by default, so who came and went looks back a week at most. */
const PRESENCE_HOURS = 168;

export function useNetworkHome() {
  const { states, connection, loading, registry, devices, callHAService } = useAutoLayoutStore(
    useShallow((s) => ({ states: s.rawStates, connection: s.connectionStatus, loading: s.isLoading, registry: s.rawEntityRegistry, devices: s.rawDevices, callHAService: s.callHAService }))
  );
  const router = useMemo(() => readRouter(states, registry, devices), [states, registry, devices]);
  const adguard = useMemo(() => readAdGuard(states), [states]);
  const speed = useMemo(() => readSpeedTest(states), [states]);
  const [range, setRange] = useState<NetRange>('1D');
  const [presence, setPresence] = useState<{ start: number; end: number; spans: Record<string, Span[]> } | null>(null);
  const [adguardHistory, setAdguardHistory] = useState<AdGuardTimeseriesPoint[]>([]);
  const [speedHistory, setSpeedHistory] = useState<SpeedTestTimeseriesPoint[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Every part's history (they're all on the page), and only when what it reads from changes.
  const routerIds = router ? router.clients.map((c) => c.entityId).join('|') : '';
  const agIds = adguard ? JSON.stringify(adguard.ids) : '';
  const hasSpeed = !!speed;
  const refresh = useCallback(async () => {
    setLoadingHistory(true);
    const end = Date.now();
    const start = end - RANGE_HOURS[range] * 3600_000;
    try {
      await Promise.all([(async () => {
        const from = end - Math.min(RANGE_HOURS[range], PRESENCE_HOURS) * 3600_000;
        const res =
          routerIds && !haWebSocketService.isDemo()
            ? await haWebSocketService
                .sendRequest<Record<string, { s?: string; lu?: number }[]>>('history/history_during_period', { start_time: new Date(from).toISOString(), entity_ids: routerIds.split('|'), minimal_response: true, no_attributes: true, significant_changes_only: false })
                .catch((e: unknown) => {
                  console.warn('[Network] Router history failed', e);
                  return null;
                })
            : null;
        setPresence(res ? { start: from, end, spans: routerPresence(res, from, end) } : null);
      })(), (async () => {
        if (!agIds) return;
        const pts = await fetchAdGuardStatistics(range as NetworkTimeRange, undefined, JSON.parse(agIds)).catch(() => []);
        // The service answers all zeros when the recorder has nothing.
        setAdguardHistory(pts.some((p) => p.totalQueries || p.blockedQueries) ? pts : []);
      })(), (async () => {
        if (hasSpeed) setSpeedHistory((await fetchSpeedTestStatistics(range as NetworkTimeRange).catch(() => null)) ?? []);
      })()]);
    } finally {
      setLoadingHistory(false);
    }
  }, [range, routerIds, agIds, hasSpeed]);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const { call, setOptimistic } = useServiceCall();
  const toggle = useCallback(
    (entityId: string, on: boolean) => {
      setOptimistic(entityId, on ? 'on' : 'off');
      void call('switch', on ? 'turn_on' : 'turn_off', {}, entityId);
    },
    [call, setOptimistic]
  );
  const press = useCallback((entityId: string) => void call('button', 'press', {}, entityId), [call]);
  /** The integration's own services take the router device and a MAC, with no entity target. */
  const routerService = useCallback(
    (service: 'block_device' | 'unblock_device' | 'add_reservation' | 'delete_reservation', data: Record<string, unknown>) => {
      if (!router?.deviceId) return;
      void callHAService('tplink_router', service, { device: router.deviceId, ...data }).catch(() => undefined);
    },
    [callHAService, router?.deviceId]
  );
  /** The router takes one admin login at a time, so stop polling, then open its page. The integration resumes by itself (20 min by default). */
  const pauseForAdmin = useCallback(() => {
    if (!router?.adminUrl) return;
    if (router.dataFetching?.on) toggle(router.dataFetching.entityId, false);
    window.open(router.adminUrl, '_blank', 'noopener,noreferrer');
  }, [router?.adminUrl, router?.dataFetching, toggle]);

  /** Starts a test the way the integration takes it; the line is busy for about half a minute. */
  const runTest = useCallback(() => {
    const run = speed?.run;
    if (!run) return;
    if (run.kind === 'button') press(run.entityId);
    else if (run.kind === 'ookla') void callHAService('ookla_speedtest', 'run_speedtest', {}).catch(() => undefined);
    else void callHAService('homeassistant', 'update_entity', { entity_id: run.entityId }).catch(() => undefined);
  }, [speed?.run, press, callHAService]);
  /** AdGuard's filter-list services take no entity target. */
  const adguardService = useCallback(
    (service: 'add_url' | 'remove_url' | 'enable_url' | 'disable_url' | 'refresh', data: Record<string, unknown>): Promise<unknown> => callHAService('adguard', service, data).catch(() => undefined),
    [callHAService]
  );

  const any = !!(router || adguard || speed);
  const offline = connection === 'disconnected';
  const waiting = !any && (loading || (!offline && !registry?.length));
  return { router, adguard, speed, range, setRange, presence, routerService, pauseForAdmin, runTest, adguardService, adguardHistory, speedHistory, loadingHistory, refresh, toggle, press, loading: waiting, notSetUp: !any && !waiting && !offline, offline };
}
export type NetworkHome = ReturnType<typeof useNetworkHome>;
