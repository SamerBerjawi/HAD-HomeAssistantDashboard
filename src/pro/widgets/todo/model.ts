/** The To-do card: HA's to-do lists; their open items come from `todo/item/list`. */
export interface TodoModel {
  lists: { id: string; name: string; state: string }[];
}
export interface TodoItem {
  uid: string;
  summary: string;
  status: 'needs_action' | 'completed';
  due?: string;
}

/** Open items, those with a due date first (soonest first), then the list's own order. */
export function openItems(items: readonly TodoItem[], done: ReadonlySet<string>): TodoItem[] {
  return items
    .filter((i) => i.status === 'needs_action' && !done.has(i.uid))
    .map((item, order) => ({ item, order }))
    .sort((a, b) => (a.item.due && b.item.due ? a.item.due.localeCompare(b.item.due) : a.item.due ? -1 : b.item.due ? 1 : a.order - b.order))
    .map((x) => x.item);
}
