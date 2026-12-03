import { useEffect, useState } from 'react';
import { Button } from '@heroui/react';
import { Calendar03Icon } from '@hugeicons/core-free-icons';
import { haWebSocketService } from '@/services/haWebSocket';
import { ListCard, openMoreInfo } from '../shared/ListCard';
import type { DesignedWidgetProps } from '../shared/WidgetSurface';
import { groupEvents, type CalendarEvent, type CalendarModel } from './model';

const REFRESH_MS = 15 * 60_000;

/** The next 7 days from HA's `calendar.get_events`; reloads when a calendar turns on or off, and every 15 minutes. */
function useEvents(ids: readonly string[], states: string) {
  const [events, setEvents] = useState<Record<string, CalendarEvent[]> | null>(null);
  const key = ids.join(',');
  useEffect(() => {
    if (!key || haWebSocketService.isDemo()) return setEvents({});
    let live = true;
    const load = () =>
      haWebSocketService
        .sendRequest<{ response?: Record<string, { events?: CalendarEvent[] }> }>('call_service', { domain: 'calendar', service: 'get_events', target: { entity_id: key.split(',') }, service_data: { duration: { days: 7 } }, return_response: true })
        .then((res) => live && setEvents(Object.fromEntries(Object.entries(res?.response ?? {}).map(([id, r]) => [id, r?.events ?? []]))))
        .catch(() => live && setEvents({}));
    void load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, [key, states]);
  return events;
}

export default function CalendarCard({ model: m }: DesignedWidgetProps<CalendarModel>) {
  const events = useEvents(m.calendars.map((c) => c.id), m.calendars.map((c) => c.state).join());
  const days = events ? groupEvents(events, Object.fromEntries(m.calendars.map((c) => [c.id, c.name]))) : [];
  const many = m.calendars.length > 1;
  return (
    <ListCard title="Calendar" icon={Calendar03Icon} empty={m.calendars.length === 0 ? 'Add a calendar in Home Assistant' : events !== null && days.length === 0 && 'Nothing in the next 7 days'}>
      {days.map((d) => (
        <li key={d.label} className="flex flex-col">
          <h4 className="px-2 pb-0.5 pt-2 text-xs font-semibold text-muted">{d.label}</h4>
          {d.events.map((e) => (
            <Button key={e.key} variant="ghost" fullWidth onPress={(p) => openMoreInfo(p.target as Element, e.calendarId)} className="h-auto min-h-11 justify-start gap-3 rounded-xl px-2 py-1.5 text-left font-normal">
              <span className="w-16 shrink-0 text-xs tabular-nums text-muted">{e.time}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{e.summary}</span>
                {(many || e.location) && <span className="truncate text-xs text-muted">{[many && e.calendar, e.location].filter(Boolean).join(' · ')}</span>}
              </span>
            </Button>
          ))}
        </li>
      ))}
    </ListCard>
  );
}
