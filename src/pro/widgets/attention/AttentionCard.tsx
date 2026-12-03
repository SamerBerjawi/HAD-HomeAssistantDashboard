import { useEffect, useState } from 'react';
import { Button, Chip } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Alert02Icon, BatteryLowIcon, Download04Icon, WifiDisconnected01Icon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { haWebSocketService } from '@/services/haWebSocket';
import { ListCard, openHAPath, openMoreInfo } from '../shared/ListCard';
import type { DesignedWidgetProps } from '../shared/WidgetSurface';
import { repairItems, sortAttention, type AttentionItem, type AttentionModel, type RepairIssue } from './model';

const KIND = {
  repair: { label: 'Repair', icon: Wrench01Icon },
  battery: { label: 'Battery', icon: BatteryLowIcon },
  offline: { label: 'Offline', icon: WifiDisconnected01Icon },
  update: { label: 'Update', icon: Download04Icon }
} as const;
const REFRESH_MS = 10 * 60_000;

/** HA's open repairs; only admins may list them, so anyone else simply sees none. */
function useRepairs(): AttentionItem[] {
  const [items, setItems] = useState<AttentionItem[]>([]);
  useEffect(() => {
    if (haWebSocketService.isDemo()) return;
    let live = true;
    const load = () =>
      haWebSocketService
        .sendRequest<{ issues?: RepairIssue[] }>('repairs/list_issues', {})
        .then((res) => live && setItems(repairItems(res?.issues ?? [])))
        .catch(() => {});
    void load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, []);
  return items;
}

export default function AttentionCard({ model: m }: DesignedWidgetProps<AttentionModel>) {
  const repairs = useRepairs();
  const items = sortAttention([...repairs, ...m.items]);
  return (
    <ListCard
      title="Attention"
      icon={Alert02Icon}
      aside={items.length > 0 && <span className="text-sm font-semibold tabular-nums text-muted">{items.length}</span>}
      empty={items.length === 0 && 'Nothing needs you right now'}
    >
      {items.map((i) => (
        <li key={i.key}>
          <Button
            variant="ghost"
            fullWidth
            onPress={(p) => (i.entityId ? openMoreInfo(p.target as Element, i.entityId) : openHAPath('/config/repairs'))}
            className="h-auto min-h-11 justify-start gap-3 rounded-xl px-2 py-1.5 text-left font-normal"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">{i.title}</span>
              <span className="truncate text-xs text-muted">{i.detail}</span>
            </span>
            <Chip size="sm" variant="soft" color={i.tone} className="shrink-0">
              <HugeiconsIcon icon={KIND[i.kind].icon} size={12} />
              <Chip.Label>{KIND[i.kind].label}</Chip.Label>
            </Chip>
          </Button>
        </li>
      ))}
    </ListCard>
  );
}
