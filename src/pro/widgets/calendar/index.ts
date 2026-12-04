import { lazy, useMemo } from 'react';
import { Calendar03Icon } from '@hugeicons/core-free-icons';
import { useDomainEntities } from '../shared/entities';
import { defineWidget } from '../types';
import type { CalendarModel } from './model';

function useCalendarModel(): CalendarModel {
  const calendars = useDomainEntities('calendar');
  return useMemo(() => ({ calendars: calendars.map((c) => ({ id: c.entity_id, name: c.name, state: c.state })) }), [calendars]);
}

export const calendarWidget = defineWidget<CalendarModel>({
  id: 'calendar',
  section: 'people',
  title: 'Calendar',
  icon: Calendar03Icon,
  sizes: ['w', 't', 'l'],
  defaultSize: 't',
  useModel: useCalendarModel,
  // Owner choice (DESIGN.md, 2026-12-03): Calendar and To-do are two cards.
  designs: [{ id: 'agenda', name: 'Agenda', description: 'The next week of events, by day', Body: lazy(() => import('./CalendarCard')) }],
  fixture: { calendars: [{ id: 'calendar.family', name: 'Family', state: 'off' }] }
});
