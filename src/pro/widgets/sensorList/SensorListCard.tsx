import { useEffect, useState } from 'react';
import { Button } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { ChartLineData01Icon, DashboardSpeed01Icon, DropletIcon, FastWindIcon, FlashIcon, Leaf01Icon, Sun01Icon, ThermometerIcon } from '@hugeicons/core-free-icons';
import { haWebSocketService } from '@/services/haWebSocket';
import { Sparkline } from '../../ui/Sparkline';
import { ListCard, openMoreInfo } from '../shared/ListCard';
import type { DesignedWidgetProps } from '../shared/WidgetSurface';
import { sparkValues, type SensorListModel } from './model';

const ICONS: Record<string, IconSvgElement> = {
  temperature: ThermometerIcon,
  humidity: DropletIcon,
  illuminance: Sun01Icon,
  power: FlashIcon,
  pressure: DashboardSpeed01Icon,
  carbon_dioxide: FastWindIcon,
  pm25: FastWindIcon,
  aqi: Leaf01Icon,
  volatile_organic_compounds: Leaf01Icon
};
const REFRESH_MS = 10 * 60_000;

/** The last day of each sensor, refreshed every 10 minutes. */
function useSparks(ids: readonly string[]): Record<string, number[]> {
  const [sparks, setSparks] = useState<Record<string, number[]>>({});
  const key = ids.join(',');
  useEffect(() => {
    if (!key || haWebSocketService.isDemo()) return;
    let live = true;
    const load = () =>
      haWebSocketService
        .sendRequest<Record<string, { s?: string }[]>>('history/history_during_period', { start_time: new Date(Date.now() - 86_400_000).toISOString(), entity_ids: key.split(','), minimal_response: true, no_attributes: true, significant_changes_only: false })
        .then((res) => live && setSparks(Object.fromEntries(key.split(',').map((id) => [id, sparkValues(res?.[id])]))))
        .catch(() => {});
    void load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, [key]);
  return sparks;
}

export default function SensorListCard({ model: m }: DesignedWidgetProps<SensorListModel>) {
  const sparks = useSparks(m.rows.map((r) => r.id));
  return (
    <ListCard title="Sensors" icon={ChartLineData01Icon} empty={m.rows.length === 0 && 'Choose sensors in the card settings'}>
      {m.rows.map((r) => (
        <li key={r.id}>
          <Button variant="ghost" fullWidth onPress={(e) => openMoreInfo(e.target as Element, r.id)} className="h-auto min-h-11 justify-start gap-3 rounded-xl px-2 py-1.5 text-left font-normal">
            <HugeiconsIcon icon={ICONS[r.deviceClass ?? ''] ?? ChartLineData01Icon} size={18} className="shrink-0 text-muted" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-xs text-muted">{r.name}</span>
              <span className="truncate text-sm font-semibold tabular-nums">{r.value}</span>
            </span>
            <Sparkline values={sparks[r.id] ?? []} color="var(--accent)" height={28} className="w-20 shrink-0" />
          </Button>
        </li>
      ))}
    </ListCard>
  );
}
