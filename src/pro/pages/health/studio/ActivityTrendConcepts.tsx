/**
 * Health studio batch 2 · Steps, distance & flights (docs/pro-ui/HEALTH.md): A range bars with day / week /
 * month / year (Apple Health), B the year as a calendar against the steps goal (bklit heatmap style),
 * C three small charts of the week with the change against last week (Google Fit).
 */
import { useState } from 'react';
import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUp01Icon, Calendar03Icon, ChartColumnIcon, CheckmarkCircle02Icon, FootprintsIcon, Route01Icon, Stairs01Icon, TrophyIcon } from '@hugeicons/core-free-icons';
import type { HealthToday } from '../../../lib/health/model';
import type { Period } from '../../../lib/energyHome';
import { allDays, averageOf, slotsOf, streakOf, totalOf, type ActivityMetric } from '../../../lib/health/periods';
import { Card } from '../../system/systemKit';
import { BarChart } from '../../../ui/bklit/BarChart';
import { PeriodPicker } from '../../energy/home/parts';
import { HEALTH_COLOR, Label, Missing, num } from '../healthKit';

type Metric = Extract<ActivityMetric, 'steps' | 'distance' | 'flights'>;
const METRICS: { id: Metric; label: string; unit: string; icon: IconSvgElement; color: string; digits: number }[] = [
  { id: 'steps', label: 'Steps', unit: 'steps', icon: FootprintsIcon, color: HEALTH_COLOR.steps, digits: 0 },
  { id: 'distance', label: 'Distance', unit: 'km', icon: Route01Icon, color: HEALTH_COLOR.exercise, digits: 1 },
  { id: 'flights', label: 'Flights', unit: 'flights', icon: Stairs01Icon, color: HEALTH_COLOR.move, digits: 0 }
];
const RANGE_WORD: Record<Period, string> = { day: 'per hour today', week: 'a day this week', month: 'a day, last 30 days', year: 'a day, last 12 months' };

/** A · one metric at a time over a chosen range, its average large and the goal days counted. */
export function TrendBars({ t }: { t: HealthToday }) {
  const [metric, setMetric] = useState<Metric>('steps');
  const [period, setPeriod] = useState<Period>('week');
  const m = METRICS.find((x) => x.id === metric)!;
  const shown = period === 'day' && metric !== 'steps' ? 'week' : period;
  const slots = slotsOf(t, metric, shown);
  const avg = averageOf(slots);
  const goalDays = metric === 'steps' && (shown === 'week' || shown === 'month') ? slots.filter((s) => (s.value ?? 0) >= t.goals.steps).length : null;
  return (
    <Card title="Steps, distance & flights" icon={ChartColumnIcon}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ToggleButtonGroup aria-label="Metric" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([metric])} onSelectionChange={(k) => setMetric([...k][0] as Metric)}>
          {METRICS.map((x) => (
            <ToggleButton key={x.id} id={x.id} className="gap-1.5 px-3">
              <HugeiconsIcon icon={x.icon} size={14} />
              {x.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <PeriodPicker value={shown} onChange={setPeriod} periods={metric === 'steps' ? (['day', 'week', 'month', 'year'] as const) : (['week', 'month', 'year'] as const)} />
      </div>
      {avg != null ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-[12px] font-medium text-muted">{shown === 'day' ? 'Average' : 'Daily average'}</span>
              <span className="text-[34px] font-semibold leading-none tabular-nums">
                {num(avg, m.digits)} <span className="text-[15px] font-medium text-muted">{m.unit}</span>
              </span>
              <span className="mt-1 text-[12px] text-muted">{RANGE_WORD[shown]}</span>
            </div>
            {goalDays != null ? (
              <Label icon={CheckmarkCircle02Icon} color="var(--success)">
                Goal met {goalDays} of {slots.length} days
              </Label>
            ) : null}
          </div>
          <BarChart data={slots.map((s) => ({ label: s.label, value: s.value ?? 0 }))} height={180} accentColor={m.color} formatValue={(v) => `${num(v, m.digits)} ${m.unit}`} ariaLabel={`${m.label} ${RANGE_WORD[shown]}`} />
        </>
      ) : (
        <Missing icon={m.icon}>No {m.label.toLowerCase()} recorded in this range.</Missing>
      )}
    </Card>
  );
}

/** B · the last year of steps as a calendar, a square a day shaded by its share of the goal. */
export function TrendCalendar({ t }: { t: HealthToday }) {
  const days = allDays(t).slice(-364);
  const goal = t.goals.steps;
  const met = (s: number | null) => s != null && s >= goal;
  const known = days.filter((d) => d.steps != null);
  if (!known.length) return <Card title="Your year of steps" icon={Calendar03Icon}><Missing icon={FootprintsIcon}>No steps recorded yet.</Missing></Card>;
  const best = known.reduce((a, b) => ((b.steps ?? 0) > (a.steps ?? 0) ? b : a));
  const metDays = known.filter((d) => met(d.steps)).length;
  // Leading blanks so each column starts on a Monday.
  const lead = (new Date(`${days[0].date}T12:00`).getDay() + 6) % 7;
  const cells = [...Array.from({ length: lead }, () => null), ...days];
  // Five steps, so a day under its goal reads apart from one over it.
  const STEPS = [18, 36, 56, 78, 100];
  const shade = (s: number | null) => (s == null ? 'color-mix(in oklab, var(--foreground) 5%, transparent)' : `color-mix(in oklab, ${HEALTH_COLOR.steps} ${STEPS[Math.min(4, Math.floor((s / goal) * 4))]}%, transparent)`);
  const weeks = Math.ceil(cells.length / 7);
  const date = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString([], { day: 'numeric', month: 'short' });
  return (
    <Card title="Your year of steps" icon={Calendar03Icon} aside={<span className="text-[13px] text-muted">Goal {num(goal)}</span>}>
      <div className="grid grid-cols-3 gap-2">
        <Stat icon={CheckmarkCircle02Icon} label="Streak" value={`${streakOf(allDays(t), (d) => met(d.steps))} days`} />
        <Stat icon={TrophyIcon} label="Best day" value={`${num(best.steps ?? 0)}`} sub={date(best.date)} />
        <Stat icon={Calendar03Icon} label="Goal met" value={`${metDays} days`} sub={`of ${known.length}`} />
      </div>
      <div className="overflow-x-auto pb-1">
        <div className="grid min-w-[640px] grid-flow-col grid-rows-7 gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
          {cells.map((d, i) =>
            d ? <span key={d.date} title={`${date(d.date)}: ${d.steps == null ? 'no data' : `${num(d.steps)} steps`}`} className="aspect-square rounded-[3px]" style={{ background: shade(d.steps) }} /> : <span key={`b${i}`} />
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5 text-[12px] text-muted">
        <span>Less</span>
        {[0.1, 0.3, 0.6, 0.85, 1].map((f) => (
          <span key={f} className="size-[11px] rounded-[3px]" style={{ background: shade(f * goal) }} />
        ))}
        <span>Goal</span>
      </div>
    </Card>
  );
}
function Stat({ icon, label, value, sub }: { icon: IconSvgElement; label: string; value: string; sub?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] px-3 py-2.5">
      <Label icon={icon} className="text-[12px]">
        {label}
      </Label>
      <span className="truncate text-[20px] font-semibold tabular-nums">{value}</span>
      {sub ? <span className="text-[12px] text-muted">{sub}</span> : null}
    </div>
  );
}

/** C · steps, distance and flights for the week side by side, each with its total and change against last week. */
export function TrendTrio({ t }: { t: HealthToday }) {
  const all = allDays(t);
  const week = all.slice(-7);
  const last = all.slice(-14, -7);
  const sum = (rows: typeof all, k: Metric) => rows.reduce((a, d) => a + (d[k] ?? 0), 0);
  const items = METRICS.filter((m) => week.some((d) => d[m.id] != null));
  if (!items.length) return <Card title="This week" icon={ChartColumnIcon}><Missing icon={FootprintsIcon}>Nothing recorded this week.</Missing></Card>;
  return (
    <div className="grid gap-3 @[900px]:grid-cols-3">
      {items.map((m) => {
        const now = sum(week, m.id);
        const before = sum(last, m.id);
        const change = before > 0 ? Math.round(((now - before) / before) * 100) : null;
        return (
          <Card key={m.id} title={m.label} icon={m.icon} aside={<span className="text-[13px] text-muted">This week</span>}>
            <div className="flex items-end justify-between gap-2">
              <div className="flex flex-col">
                <span className="text-[28px] font-semibold leading-none tabular-nums">
                  {num(now, m.digits)} <span className="text-[14px] font-medium text-muted">{m.unit}</span>
                </span>
                <span className="mt-1 text-[12px] text-muted">
                  {num(now / week.length, m.digits)} {m.unit} a day
                </span>
              </div>
              {change != null ? (
                <Label icon={change >= 0 ? ArrowUp01Icon : ArrowDown01Icon} color={change >= 0 ? 'var(--success)' : 'var(--warning)'} className="text-[12px]">
                  {change >= 0 ? '+' : ''}
                  {change}% on last week
                </Label>
              ) : null}
            </div>
            <BarChart data={slotsOf(t, m.id, 'week').map((s) => ({ label: s.label, value: s.value ?? 0 }))} height={110} accentColor={m.color} formatValue={(v) => `${num(v, m.digits)} ${m.unit}`} ariaLabel={`${m.label} this week`} />
          </Card>
        );
      })}
    </div>
  );
}
