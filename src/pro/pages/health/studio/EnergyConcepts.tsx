/**
 * Health studio batch 2 · Energy & exercise (docs/pro-ui/HEALTH.md): A active and resting energy as paired
 * bars with exercise under them, B the month as small rings a day with streaks (Apple Fitness history),
 * C this week against last, row by row.
 */
import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUp01Icon, BedIcon, Calendar03Icon, CheckmarkCircle02Icon, FireIcon, Timer01Icon, TrophyIcon } from '@hugeicons/core-free-icons';
import type { HealthDayRow, HealthToday } from '../../../lib/health/model';
import type { Period } from '../../../lib/energyHome';
import { allDays, averageOf, slotsOf, streakOf } from '../../../lib/health/periods';
import { Card } from '../../system/systemKit';
import { BarChart } from '../../../ui/bklit/BarChart';
import { ActivityRings } from '../../../ui/kokonutui/ActivityRings';
import { PeriodPicker } from '../../energy/home/parts';
import { HEALTH_COLOR, Label, Missing, num } from '../healthKit';

const NO_WATCH = 'Energy and exercise need an Apple Watch.';
const hasWatch = (t: HealthToday) => t.activeEnergy != null || t.days.some((d) => d.activeEnergy != null);

/** A · active energy with resting energy beside it, then exercise minutes, over a chosen range. */
export function EnergyBars({ t }: { t: HealthToday }) {
  const [period, setPeriod] = useState<Exclude<Period, 'day'>>('week');
  if (!hasWatch(t)) return <Card title="Energy & exercise" icon={FireIcon}><Missing icon={FireIcon}>{NO_WATCH}</Missing></Card>;
  const active = slotsOf(t, 'activeEnergy', period);
  const resting = slotsOf(t, 'restingEnergy', period);
  const exercise = slotsOf(t, 'exercise', period);
  const exerciseGoalDays = period !== 'year' ? exercise.filter((s) => (s.value ?? 0) >= t.goals.exercise).length : null;
  return (
    <Card title="Energy & exercise" icon={FireIcon} aside={<PeriodPicker value={period} onChange={setPeriod} periods={['week', 'month', 'year'] as const} />}>
      <div className="grid grid-cols-3 gap-2">
        <Figure icon={FireIcon} color={HEALTH_COLOR.move} label="Active" value={averageOf(active)} unit="kcal" />
        <Figure icon={BedIcon} color="var(--muted)" label="Resting" value={averageOf(resting)} unit="kcal" />
        <Figure icon={Timer01Icon} color={HEALTH_COLOR.exercise} label="Exercise" value={averageOf(exercise)} unit="min" />
      </div>
      <BarChart
        data={active.map((s, i) => ({ label: s.label, value: s.value ?? 0, secondaryValue: resting[i]?.value ?? undefined, secondaryLabel: 'Resting' }))}
        height={170}
        accentColor={HEALTH_COLOR.move}
        secondaryColor="color-mix(in oklab, var(--foreground) 18%, transparent)"
        formatValue={(v) => `${num(v)} kcal`}
        ariaLabel="Active and resting energy"
      />
      <div className="flex items-center justify-between gap-2">
        <Label icon={Timer01Icon} color={HEALTH_COLOR.exercise}>
          Exercise
        </Label>
        {exerciseGoalDays != null ? <span className="text-[12px] text-muted">{exerciseGoalDays} of {exercise.length} days at {t.goals.exercise} min</span> : null}
      </div>
      <BarChart data={exercise.map((s) => ({ label: s.label, value: s.value ?? 0 }))} height={100} accentColor={HEALTH_COLOR.exercise} formatValue={(v) => `${num(v)} min`} ariaLabel="Exercise minutes" />
    </Card>
  );
}
function Figure({ icon, color, label, value, unit }: { icon: typeof FireIcon; color: string; label: string; value: number | null; unit: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <Label icon={icon} color={color} className="text-[12px]">
        {label}
      </Label>
      <span className="text-[22px] font-semibold leading-tight tabular-nums">
        {value != null ? num(value) : '–'} <span className="text-[12px] font-medium text-muted">{unit}</span>
      </span>
      <span className="text-[12px] text-muted">a day</span>
    </div>
  );
}

const ringsOf = (d: HealthDayRow, t: HealthToday) => [
  { label: 'Move', value: d.activeEnergy ?? 0, goal: t.goals.move, unit: 'kcal', color: HEALTH_COLOR.move },
  { label: 'Exercise', value: d.exercise ?? 0, goal: t.goals.exercise, unit: 'min', color: HEALTH_COLOR.exercise },
  { label: 'Steps', value: d.steps ?? 0, goal: t.goals.steps, unit: 'steps', color: HEALTH_COLOR.steps }
];

/** B · the last four weeks as small rings, a day each, with the streaks of closed rings. */
export function EnergyRingCalendar({ t }: { t: HealthToday }) {
  if (!hasWatch(t)) return <Card title="Your rings" icon={Calendar03Icon}><Missing icon={FireIcon}>{NO_WATCH}</Missing></Card>;
  const all = allDays(t);
  const days = all.slice(-28);
  const lead = (new Date(`${days[0].date}T12:00`).getDay() + 6) % 7;
  const closed = (d: HealthDayRow) => (d.activeEnergy ?? 0) >= t.goals.move && (d.exercise ?? 0) >= t.goals.exercise && (d.steps ?? 0) >= t.goals.steps;
  const move = (d: HealthDayRow) => (d.activeEnergy ?? 0) >= t.goals.move;
  const allClosed = days.filter(closed).length;
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2026, 10, 23 + i).toLocaleDateString([], { weekday: 'narrow' }));
  return (
    <Card title="Your rings" icon={Calendar03Icon} aside={<span className="text-[13px] text-muted">Last 4 weeks</span>}>
      <div className="grid grid-cols-3 gap-2">
        <Streak icon={FireIcon} color={HEALTH_COLOR.move} label="Move streak" value={streakOf(all, move)} />
        <Streak icon={CheckmarkCircle02Icon} color="var(--success)" label="All rings streak" value={streakOf(all, closed)} />
        <Streak icon={TrophyIcon} color={HEALTH_COLOR.steps} label="All closed" value={allClosed} sub={`of ${days.length} days`} />
      </div>
      <div className="mx-auto grid w-full max-w-md grid-cols-7 gap-x-1 gap-y-2">
        {weekdays.map((w, i) => (
          <span key={i} className="text-center text-[11px] font-medium text-muted">
            {w}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {days.map((d) => (
          <div key={d.date} className="flex flex-col items-center gap-0.5">
            <ActivityRings rings={ringsOf(d, t)} size={40} stroke={4} gap={1} />
            <span className="text-[10px] tabular-nums text-muted">{+d.date.slice(8)}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
function Streak({ icon, color, label, value, sub = 'days in a row' }: { icon: typeof FireIcon; color: string; label: string; value: number; sub?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] px-3 py-2.5">
      <Label icon={icon} color={color} className="text-[12px]">
        {label}
      </Label>
      <span className="text-[22px] font-semibold tabular-nums">{value}</span>
      <span className="truncate text-[12px] text-muted">{sub}</span>
    </div>
  );
}

/** C · this week against last for each measure, with the difference in words. */
export function EnergyCompare({ t }: { t: HealthToday }) {
  if (!hasWatch(t)) return <Card title="This week vs last" icon={Calendar03Icon}><Missing icon={FireIcon}>{NO_WATCH}</Missing></Card>;
  const all = allDays(t);
  const week = all.slice(-7);
  const last = all.slice(-14, -7);
  const avg = (rows: HealthDayRow[], k: 'activeEnergy' | 'restingEnergy' | 'exercise') => averageOf(rows.map((d) => ({ label: '', key: d.date, value: d[k] })));
  const rows = [
    { key: 'activeEnergy' as const, label: 'Active energy', unit: 'kcal', icon: FireIcon, color: HEALTH_COLOR.move },
    { key: 'exercise' as const, label: 'Exercise', unit: 'min', icon: Timer01Icon, color: HEALTH_COLOR.exercise },
    { key: 'restingEnergy' as const, label: 'Resting energy', unit: 'kcal', icon: BedIcon, color: 'var(--muted)' }
  ];
  return (
    <Card title="This week vs last" icon={Calendar03Icon} aside={<span className="text-[13px] text-muted">Daily averages</span>}>
      <ul className="flex flex-col gap-4">
        {rows.map((r) => {
          const a = avg(week, r.key);
          const b = avg(last, r.key);
          if (a == null) return null;
          const max = Math.max(a, b ?? 0) || 1;
          const change = b ? Math.round(((a - b) / b) * 100) : null;
          return (
            <li key={r.key} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label icon={r.icon} color={r.color}>
                  {r.label}
                </Label>
                {change != null ? (
                  <span className="flex items-center gap-1 text-[12px] font-medium" style={{ color: Math.abs(change) < 3 ? 'var(--muted)' : change > 0 ? 'var(--success)' : 'var(--warning)' }}>
                    <HugeiconsIcon icon={change >= 0 ? ArrowUp01Icon : ArrowDown01Icon} size={13} />
                    {Math.abs(change) < 3 ? 'About the same' : `${change > 0 ? '+' : ''}${change}%`}
                  </span>
                ) : null}
              </div>
              <Bar label="This week" value={a} max={max} unit={r.unit} color={r.color} />
              {b != null ? <Bar label="Last week" value={b} max={max} unit={r.unit} color={`color-mix(in oklab, ${r.color} 35%, transparent)`} /> : null}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
function Bar({ label, value, max, unit, color }: { label: string; value: number; max: number; unit: string; color: string }) {
  return (
    <div className="grid grid-cols-[72px_1fr_auto] items-center gap-2 text-[12px]">
      <span className="text-muted">{label}</span>
      <span className="h-2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)]">
        <span className="block h-full rounded-full" style={{ width: `${(value / max) * 100}%`, background: color }} />
      </span>
      <span className="w-[70px] text-right font-semibold tabular-nums">
        {num(value)} <span className="font-normal text-muted">{unit}</span>
      </span>
    </div>
  );
}
