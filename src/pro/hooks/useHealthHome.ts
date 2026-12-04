/**
 * The live Health model (docs/pro-ui/HEALTH.md): the iPhone's companion-app sensors (`lib/health/live`), today from
 * their states, the past year from the recorder's daily statistics, and today's step hours, heart readings and motion
 * plus a year of weigh-ins from history; refetched when the sensors change and every 15 minutes. In demo mode (no
 * phone in the demo states) it shows the studio's ordinary-evening sample.
 * Page states: `loading` (nothing from HA yet), `notSetUp` (no phone reports health), `offline` (HA unreachable).
 */
import { useEffect, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { haWebSocketService } from '@/services/haWebSocket';
import { fetchLiveEntityHistory } from '@/services/haHistoryService';
import { DAILY, healthSensors, midnight, todayOf, WEIGH_INS, type HealthHistory, type SensorKey, type StatRow } from '../lib/health/live';
import type { HealthToday } from '../lib/health/model';
import { healthSamples } from '../pages/health/studio/healthSamples';
import { useMinuteTick } from './useMinuteTick';

const EMPTY: HealthHistory = { daily: {}, hourlySteps: [], heart: [], activity: [], weighIns: {} };
const stats = (ids: string[], start: number, period: 'hour' | 'day') =>
  ids.length
    ? haWebSocketService
        .sendRequest<Record<string, StatRow[]>>('recorder/statistics_during_period', { start_time: new Date(start).toISOString(), end_time: new Date().toISOString(), statistic_ids: ids, period, types: ['mean', 'max', 'state', 'change'] })
        .catch(() => null)
    : Promise.resolve(null);
const history = (id: string | null | undefined, start: number) => (id ? fetchLiveEntityHistory(id, new Date(start).toISOString()).catch(() => []) : Promise.resolve([]));

export function useHealthHome() {
  const { states, rawStates, connection, loading } = useAutoLayoutStore(useShallow((s) => ({ states: s.states, rawStates: s.rawStates, connection: s.connectionStatus, loading: s.isLoading })));
  // The classic Health page reads the unfiltered states (health sensors are often hidden from the dashboard).
  const all = Object.keys(rawStates ?? {}).length ? rawStates : states;
  const sensors = useMemo(() => healthSensors(all ?? {}, localStorage.getItem('ha_health_selected_device')), [all]);
  const key = sensors ? JSON.stringify([sensors.ids, sensors.activity]) : '';

  const [hist, setHist] = useState<HealthHistory>(EMPTY);
  useEffect(() => {
    if (!sensors) return;
    let cancelled = false;
    const load = async () => {
      const today = midnight(Date.now());
      const yearAgo = new Date(today).setDate(new Date(today).getDate() - 366);
      const id = (k: SensorKey) => sensors.ids[k];
      const daily = DAILY.flatMap((k) => (id(k) ? [id(k) as string] : []));
      // shortcut: a weigh-in that repeats the last value isn't a state change, so it's missed; fine for a trend.
      const [day, hour, heart, activity, ...weighs] = await Promise.all([stats(daily, yearAgo, 'day'), stats(id('steps') ? [id('steps') as string] : [], today, 'hour'), history(id('heartRate'), today), history(sensors.activity, today), ...WEIGH_INS.map((k) => history(id(k), yearAgo))]);
      if (cancelled) return;
      setHist({
        daily: Object.fromEntries(DAILY.flatMap((k) => (id(k) && day?.[id(k) as string] ? [[k, day[id(k) as string]]] : []))),
        hourlySteps: (id('steps') && hour?.[id('steps') as string]) || [],
        heart,
        activity,
        weighIns: Object.fromEntries(WEIGH_INS.map((k, i) => [k, weighs[i]]))
      });
    };
    void load();
    const timer = setInterval(() => void load(), 15 * 60_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // `key` stands for `sensors`: refetch only when the sensor ids change, not on every state update.
  }, [key]);

  const tick = useMinuteTick(60_000);
  const now = useMemo(() => Date.now(), [tick, all]);
  const demo = haWebSocketService.isDemo() && !sensors;
  const [sample] = useState(() => healthSamples()[0].t);
  const t: HealthToday | null = useMemo(() => (demo ? sample : sensors ? todayOf(all ?? {}, sensors, hist, now) : null), [demo, sample, sensors, all, hist, now]);

  const offline = connection === 'disconnected';
  const waiting = !t && (loading || (!offline && !Object.keys(all ?? {}).length));
  return { t, deviceName: demo ? 'Sample iPhone' : (sensors?.name ?? null), loading: waiting, notSetUp: !t && !waiting && !offline, offline, demo };
}
