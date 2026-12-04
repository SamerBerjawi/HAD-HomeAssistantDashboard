import { lazy, useMemo } from 'react';
import { CheckListIcon } from '@hugeicons/core-free-icons';
import { useDomainEntities } from '../shared/entities';
import { defineWidget } from '../types';
import type { TodoModel } from './model';

function useTodoModel(): TodoModel {
  const lists = useDomainEntities('todo');
  return useMemo(() => ({ lists: lists.map((l) => ({ id: l.entity_id, name: l.name, state: l.state })) }), [lists]);
}

export const todoWidget = defineWidget<TodoModel>({
  id: 'todo',
  section: 'people',
  title: 'To-do',
  icon: CheckListIcon,
  sizes: ['w', 't', 'l'],
  defaultSize: 't',
  useModel: useTodoModel,
  designs: [{ id: 'checklist', name: 'Checklist', description: 'Open to-do items to tick off', Body: lazy(() => import('./TodoCard')) }],
  count: (m) => m.lists.reduce((n, l) => n + (Number(l.state) || 0), 0),
  subtitle: (m) => `${m.lists.reduce((n, l) => n + (Number(l.state) || 0), 0)} open`,
  fixture: { lists: [{ id: 'todo.shopping_list', name: 'Shopping list', state: '3' }] }
});
