/**
 * The UGreen NAS for the pro System page: `readNas` over Home Assistant's states, the throughput
 * history from the recorder (none invented: an empty chart says so), and the NAS's own controls
 * (fan and power mode selects, the power buttons).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { HistoryTimeRange } from '@/hooks/useSystemMetrics';
import { haWebSocketService } from '@/services/haWebSocket';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { NAS_RATE_IDS, nasHistoryPoints, readNas, type NasRate } from '../lib/system/nas';
import { useServiceCall } from '../widgets/shared/useServiceCall';

export type NasPoint = { date: Date; values: Record<NasRate, number | null> };

export function useNasHome() {
  const states = useAutoLayoutStore((s) => s.rawStates);
  const model = useMemo(() => readNas(states), [states]);
  const present = model != null;
  const [timeRange, setTimeRange] = useState<HistoryTimeRange>('24h');
  const [history, setHistory] = useState<NasPoint[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const hours = timeRange === '1h' ? 1 : timeRange === '6h' ? 6 : 24;

  const refresh = useCallback(async () => {
    if (!present || haWebSocketService.isDemo()) return setHistory([]);
    setLoadingHistory(true);
    const end = Date.now();
    const start = end - hours * 3600_000;
    const res = await haWebSocketService
      .sendRequest<Record<string, { s?: string; lu?: number }[]>>('history/history_during_period', {
        start_time: new Date(start).toISOString(),
        entity_ids: Object.values(NAS_RATE_IDS).flat(),
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false
      })
      .catch(() => null);
    setHistory(res ? nasHistoryPoints(res, start, end, hours === 1 ? 30 : 48) : []);
    setLoadingHistory(false);
  }, [present, hours]);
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

  return { model: model ?? readNasEmpty, present, history, loadingHistory, timeRange, setTimeRange, refresh, press, choose };
}

/** Stands in for a missing NAS so callers need no null checks; `present` is false then. */
const readNasEmpty = readNas({ 'sensor.ugreen_nas_': { state: '' } })!;
export type NasHome = ReturnType<typeof useNasHome>;
