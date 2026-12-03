/** The Calendar card: the house's calendars, and their next week of events grouped by day. */
export interface CalendarModel {
  calendars: { id: string; name: string; state: string }[];
}
export interface CalendarEvent {
  start: string;
  end: string;
  summary?: string;
  location?: string;
}
export interface DayGroup {
  label: string;
  events: { key: string; calendarId: string; calendar: string; summary: string; time: string; location?: string }[];
}

const allDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
// An all-day date is local midnight, not UTC midnight.
const when = (s: string) => (allDay(s) ? new Date(`${s}T00:00:00`) : new Date(s));
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Events still to come (or running), by day: Today, Tomorrow, then the weekday. */
export function groupEvents(byCalendar: Record<string, CalendarEvent[]>, names: Record<string, string>, now = new Date()): DayGroup[] {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const events = Object.entries(byCalendar)
    .flatMap(([id, list]) => list.map((e) => ({ id, e, start: when(e.start), end: when(e.end) })))
    .filter((x) => x.end > now)
    .sort((a, b) => +a.start - +b.start);
  const days = new Map<string, DayGroup>();
  for (const { id, e, start } of events) {
    // An event that started earlier and is still on shows under today.
    const day = start < now ? now : start;
    const label = dayKey(day) === dayKey(now) ? 'Today' : dayKey(day) === dayKey(tomorrow) ? 'Tomorrow' : day.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
    const group = days.get(label) ?? days.set(label, { label, events: [] }).get(label)!;
    group.events.push({
      key: `${id}|${e.start}|${e.summary ?? ''}`,
      calendarId: id,
      calendar: names[id] ?? id,
      summary: e.summary || 'Busy',
      time: allDay(e.start) ? 'All day' : start.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
      location: e.location || undefined
    });
  }
  return [...days.values()];
}
