import { useEffect, useState } from 'react';
import { Checkbox } from '@heroui/react';
import { CheckListIcon } from '@hugeicons/core-free-icons';
import { haWebSocketService } from '@/services/haWebSocket';
import { useServiceCall } from '../shared/useServiceCall';
import { ListCard } from '../shared/ListCard';
import type { DesignedWidgetProps } from '../shared/WidgetSurface';
import { openItems, type TodoItem, type TodoModel } from './model';

/** A list's items; HA's state is its open count, so a change there reloads them. */
function useItems(id: string, state: string) {
  const [items, setItems] = useState<TodoItem[]>([]);
  useEffect(() => {
    if (haWebSocketService.isDemo()) return;
    let live = true;
    haWebSocketService
      .sendRequest<{ items?: TodoItem[] }>('todo/item/list', { entity_id: id })
      .then((res) => live && setItems(res?.items ?? []))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [id, state]);
  return items;
}

function List({ id, name, state, titled }: { id: string; name: string; state: string; titled: boolean }) {
  const items = useItems(id, state);
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const { call } = useServiceCall();
  const open = openItems(items, done);
  return (
    <li className="flex flex-col">
      {titled && <h4 className="px-2 pb-0.5 pt-2 text-xs font-semibold text-muted">{name}</h4>}
      {open.length === 0 && <p className="px-2 py-1.5 text-sm text-muted">All done</p>}
      {open.map((i) => (
        <Checkbox
          key={i.uid}
          isSelected={false}
          onChange={() => {
            setDone((d) => new Set(d).add(i.uid));
            void call('todo', 'update_item', { item: i.uid, status: 'completed' }, id);
          }}
          aria-label={i.summary}
          className="w-full"
        >
          <Checkbox.Content className="flex min-h-11 w-full flex-row items-center gap-3 px-2">
            <Checkbox.Control className="border border-[color-mix(in_oklab,var(--foreground)_30%,transparent)]">
              <Checkbox.Indicator />
            </Checkbox.Control>
            <span className="flex min-w-0 flex-1 flex-col items-start text-left">
              <span className="truncate text-sm">{i.summary}</span>
              {i.due && <span className="text-xs text-muted">Due {new Date(i.due).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>}
            </span>
          </Checkbox.Content>
        </Checkbox>
      ))}
    </li>
  );
}

export default function TodoCard({ model: m }: DesignedWidgetProps<TodoModel>) {
  const titled = m.lists.length > 1;
  return (
    <ListCard title={titled ? 'To-do' : (m.lists[0]?.name ?? 'To-do')} icon={CheckListIcon} empty={m.lists.length === 0 && 'Add a to-do list in Home Assistant'}>
      {m.lists.map((l) => (
        <List key={l.id} {...l} titled={titled} />
      ))}
    </ListCard>
  );
}
