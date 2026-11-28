/**
 * The Home Assistant host for the pro System page: the classic `useSystemMetrics` (System Monitor
 * sensors, recorder history), with `has` saying which sensors exist so the page leaves out what
 * is not there instead of showing the classic hook's stand-in numbers (owner, 2026-11-28: real
 * data only; invented history stays in demo mode).
 */
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useSystemMetrics } from '@/hooks/useSystemMetrics';

/** Sensor ids per metric, as `useSystemMetrics` reads them (first, then its fallback). */
export const HOST_SENSORS = {
  cpu: ['sensor.system_monitor_processor_use', 'sensor.processor_use'],
  temp: ['sensor.system_monitor_processor_temperature', 'sensor.processor_temperature'],
  load: ['sensor.system_monitor_load_1_min', 'sensor.system_monitor_load_1m'],
  memory: ['sensor.system_monitor_memory_usage', 'sensor.memory_usage'],
  disk: ['sensor.system_monitor_disk_usage', 'sensor.system_monitor_disk_usage_'],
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
  return { ...sys, has, loading: waiting, notSetUp: !any && !waiting && !offline, offline };
}
