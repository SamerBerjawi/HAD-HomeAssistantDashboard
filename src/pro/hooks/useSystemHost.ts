/**
 * The Home Assistant host for the pro System page: the classic `useSystemMetrics` (System Monitor
 * sensors, recorder history), with `has` saying which sensors exist so the page leaves out what
 * is not there instead of showing the classic hook's stand-in numbers (owner, 2026-11-28: real
 * data only; invented history stays in demo mode).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useSystemMetrics } from '@/hooks/useSystemMetrics';
import { haWebSocketService } from '@/services/haWebSocket';
import { HOST_HISTORY_IDS, hostHistory, type HostHistory } from '../lib/system/host';

/** Sensor ids per metric, as `useSystemMetrics` reads them (first, then its fallback). */
export const HOST_SENSORS = {
  cpu: ['sensor.system_monitor_processor_use', 'sensor.processor_use'],
  temp: ['sensor.system_monitor_processor_temperature', 'sensor.processor_temperature'],
  load: ['sensor.system_monitor_load_1_min', 'sensor.system_monitor_load_1m'],
  memory: ['sensor.system_monitor_memory_usage', 'sensor.memory_usage'],
  disk: ['sensor.system_monitor_disk_usage', 'sensor.system_monitor_disk_usage_'],
  // The sizes behind the percentages; the classic hook fills missing ones with sample numbers.
  memoryUsed: ['sensor.system_monitor_memory_use', 'sensor.memory_use'],
  memoryFree: ['sensor.system_monitor_memory_free', 'sensor.memory_free'],
  diskUsed: ['sensor.system_monitor_disk_use', 'sensor.system_monitor_disk_use_'],
  diskFree: ['sensor.system_monitor_disk_free', 'sensor.system_monitor_disk_free_'],
  ip: ['sensor.system_monitor_ipv4_address_end0', 'sensor.system_monitor_ipv4_address'],
  network: ['sensor.system_monitor_network_in_end0', 'sensor.system_monitor_network_in'],
  packets: ['sensor.system_monitor_packets_in_end0', 'sensor.system_monitor_packets_in'],
  uptime: ['sensor.system_monitor_uptime', 'sensor.uptime']
} as const;
export type HostPart = keyof typeof HOST_SENSORS;

const usable = (s?: { state?: string }) => !!s && s.state !== 'unavailable' && s.state !== 'unknown' && s.state !== '';

export function hostParts(states: Record<string, { state?: string } | undefined>): Record<HostPart, boolean> {
  return Object.fromEntries(Object.entries(HOST_SENSORS).map(([k, ids]) => [k, ids.some((id) => usable(states[id]))])) as Record<HostPart, boolean>;
}

export function useSystemHost() {
  const sys = useSystemMetrics();
  const { states, connection, loading, registry } = useAutoLayoutStore(
    useShallow((s) => ({ states: s.rawStates, connection: s.connectionStatus, loading: s.isLoading, registry: s.rawEntityRegistry }))
  );
  const has = useMemo(() => hostParts(states), [states]);
  const any = Object.values(has).some(Boolean);
  const offline = connection === 'disconnected';
  const waiting = !any && (loading || (!offline && !registry?.length));

  // Live history read here (the classic reader misses the compact states; see lib/system/host.ts).
  const hours = sys.timeRange === '1h' ? 1 : sys.timeRange === '6h' ? 6 : 24;
  const live = sys.isLiveMode && any;
  const netUnit = sys.metrics.networkInUnit;
  // Only ids that exist: one invalid id (the classic list's `disk_usage_`) makes Home Assistant reject the whole request.
  const idKey = Object.values(HOST_HISTORY_IDS)
    .flat()
    .filter((id) => states[id])
    .join(',');
  const [hist, setHist] = useState<HostHistory>({ points: [], net: null });
  const [busy, setBusy] = useState(false);
  const refreshHistory = useCallback(async () => {
    if (!live || !idKey) return;
    setBusy(true);
    const end = Date.now();
    const start = end - hours * 3600_000;
    const res = await haWebSocketService
      .sendRequest<Record<string, { s?: string; lu?: number }[]>>('history/history_during_period', {
        start_time: new Date(start).toISOString(),
        entity_ids: idKey.split(','),
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false
      })
      .catch((e: unknown) => {
        console.warn('[System] Host history failed', e);
        return null;
      });
    setHist(res ? hostHistory(res, start, end, hours * 12, { net: netUnit }) : { points: [], net: null });
    setBusy(false);
  }, [live, idKey, hours, netUnit]);
  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  const metrics = useMemo(
    () => (live && hist.net ? { ...sys.metrics, networkInRate: hist.net.inNow ?? 0, networkOutRate: hist.net.outNow ?? 0, networkInUnit: hist.net.unit, networkOutUnit: hist.net.unit } : sys.metrics),
    [live, hist.net, sys.metrics]
  );
  const history = live ? { historyData: hist.points, isLoadingHistory: busy, refreshHistory } : {};
  return { ...sys, metrics, ...history, has, loading: waiting, notSetUp: !any && !waiting && !offline, offline };
}
