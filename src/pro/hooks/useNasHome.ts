/**
 * The UGreen NAS for the pro System page: `readNas` over Home Assistant's states, the throughput
 * history from the recorder (none invented: an empty chart says so), and the NAS's own controls
 * (fan and power mode selects, the power buttons).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { HistoryTimeRange } from '@/hooks/useSystemMetrics';
import { haWebSocketService } from '@/services/haWebSocket';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { timeLabel } from '../pages/system/systemKit';
import { NAS_RATE_IDS, bucketHistory, nasGaugeIds, nasGaugeSpans, nasHistoryPoints, nasStorageIds, readNas, type NasRate, type NasStorageView } from '../lib/system/nas';
import { useServiceCall } from '../widgets/shared/useServiceCall';

export type NasPoint = { date: Date; values: Record<NasRate, number | null> };

export function useNasHome() {
  const states = useAutoLayoutStore((s) => s.rawStates);
  const model = useMemo(() => readNas(states), [states]);
  const present = model != null;
  const [timeRange, setTimeRange] = useState<HistoryTimeRange>('24h');
  const [history, setHistory] = useState<NasPoint[]>([]);
  const [storageHistory, setStorageHistory] = useState<ReturnType<typeof bucketHistory<string>>>([]);
  const [spans, setSpans] = useState<Record<string, [number, number] | null>>({});
  const [loadingHistory, setLoadingHistory] = useState(false);
  // Which bays exist (not their live values), so the history request doesn't re-run on every state change.
  const bayKey = (model?.disks ?? []).map((d) => d.bay).join(',');
  const hours = timeRange === '1h' ? 1 : timeRange === '6h' ? 6 : 24;

  const refresh = useCallback(async () => {
    if (!present || haWebSocketService.isDemo()) {
      setStorageHistory([]);
      setSpans({});
      return setHistory([]);
    }
    const bays = bayKey ? bayKey.split(',').map(Number) : [];
    const storageIds = nasStorageIds(bays);
    const gaugeIds = nasGaugeIds(bays);
    setLoadingHistory(true);
    const end = Date.now();
    const start = end - hours * 3600_000;
    const res = await haWebSocketService
      .sendRequest<Record<string, { s?: string; lu?: number }[]>>('history/history_during_period', {
        start_time: new Date(start).toISOString(),
        entity_ids: [...new Set([...Object.values(NAS_RATE_IDS).flat(), ...Object.values(storageIds).flat(), ...Object.values(gaugeIds).flat()])],
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false
      })
      .catch(() => null);
    const buckets = hours === 1 ? 30 : 48;
    setHistory(res ? nasHistoryPoints(res, start, end, buckets) : []);
    setStorageHistory(res ? bucketHistory(res, storageIds, start, end, buckets) : []);
    setSpans(res ? nasGaugeSpans(res, gaugeIds, start, end) : {});
    setLoadingHistory(false);
  }, [present, hours, bayKey]);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const { call, setOptimistic } = useServiceCall();
  const press = useCallback((entityId: string) => void call('button', 'press', {}, entityId), [call]);
  const choose = useCallback(
    (entityId: string, option: string) => {
      setOptimistic(entityId, option);
      void call('select', 'select_option', { option }, entityId);
    },
    [call, setOptimistic]
  );

  const storage = useMemo<NasStorageView>(() => {
    const nas = model ?? readNasEmpty;
    const at = (p: (typeof storageHistory)[number], keys: Record<string, string>) => ({ label: timeLabel(p.date), values: Object.fromEntries(Object.entries(keys).map(([to, from]) => [to, p.values[from] ?? null])) });
    const diskHistory = Object.fromEntries(nas.disks.map((d) => [d.bay, storageHistory.some((p) => p.values[`r${d.bay}`] != null || p.values[`w${d.bay}`] != null) ? storageHistory.map((p) => at(p, { read: `r${d.bay}`, write: `w${d.bay}` })) : []]));
    const volumeHistory = history.length
      ? history.map((p, i) => {
          const s = storageHistory[i];
          return { label: timeLabel(p.date), values: { read: p.values.volRead, write: p.values.volWrite, rIops: s?.values.rIops ?? null, wIops: s?.values.wIops ?? null } };
        })
      : [];
    const rateHistory = history.map((p) => ({ label: timeLabel(p.date), values: p.values }));
    return { nas, diskHistory, volumeHistory, rateHistory, spans };
  }, [model, history, storageHistory, spans]);

  return { model: model ?? readNasEmpty, present, history, storage, loadingHistory, timeRange, setTimeRange, refresh, press, choose };
}

/** Stands in for a missing NAS so callers need no null checks; `present` is false then. */
const readNasEmpty = readNas({ 'sensor.ugreen_nas_': { state: '' } })!;
export type NasHome = ReturnType<typeof useNasHome>;
