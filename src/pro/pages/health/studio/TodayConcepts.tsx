/**
 * Health studio batch 1 · Today's activity (docs/pro-ui/HEALTH.md). Owner, 2026-11-29: see all four hero ideas:
 * A rings (Kokonut activity rings), B goal bars (Samsung / Google Fit), C a 24-hour clock (bklit radial chart),
 * D a big number over the day's hours (Oura). Each carries Move, Exercise and Steps against their goals, and
 * distance, flights and resting energy; a part the iPhone doesn't report is left out, not drawn as zero.
 */
import { HugeiconsIcon } from '@hugeicons/react';
import { Activity01Icon, BedIcon, Clock01Icon, FireIcon, Route01Icon, Stairs01Icon, Target01Icon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import type { HealthToday } from '../../../lib/health/model';
import { Card } from '../../system/systemKit';
import { ActivityRings, type Ring } from '../../../ui/kokonutui/ActivityRings';
import { DayClock } from '../../../ui/bklit/DayClock';
import { BarChart } from '../../../ui/bklit/BarChart';
import { clockOf, GOAL_ICON, HEALTH_COLOR, hourOf, Label, Missing, num, pct } from '../healthKit';

type GoalKey = keyof typeof GOAL_ICON;
interface Goal extends Ring {
  key: GoalKey;
}
/** Today's goals the iPhone reports, outermost ring first. */
function goalsOf(t: HealthToday): Goal[] {
  const all: (Goal | null)[] = [
    t.activeEnergy != null ? { key: 'move', label: 'Move', value: t.activeEnergy, goal: t.goals.move, unit: 'kcal', color: HEALTH_COLOR.move } : null,
    t.exercise != null ? { key: 'exercise', label: 'Exercise', value: t.exercise, goal: t.goals.exercise, unit: 'min', color: HEALTH_COLOR.exercise } : null,
    t.steps != null ? { key: 'steps', label: 'Steps', value: t.steps, goal: t.goals.steps, unit: 'steps', color: HEALTH_COLOR.steps } : null
  ];
  return all.filter((g): g is Goal => g != null);
}

/** Distance, flights and resting energy, those reported. */
function Extras({ t, className }: { t: HealthToday; className?: string }) {
  const items = [
    t.distance != null ? { icon: Route01Icon, label: 'Distance', value: `${num(t.distance, 1)} km` } : null,
    t.flights != null ? { icon: Stairs01Icon, label: 'Flights', value: num(t.flights) } : null,
    t.restingEnergy != null ? { icon: BedIcon, label: 'Resting energy', value: `${num(t.restingEnergy)} kcal` } : null
  ].filter((x) => x != null);
  if (!items.length) return null;
  return (
    <div className={cn('grid grid-cols-3 gap-2', className)}>
      {items.map((x) => (
        <div key={x.label} className="flex min-w-0 flex-col gap-0.5 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] px-3 py-2.5">
          <Label icon={x.icon} className="text-[12px]">
            {x.label}
          </Label>
          <span className="truncate text-[17px] font-semibold tabular-nums">{x.value}</span>
        </div>
      ))}
    </div>
  );
}

const TimeNow = ({ t }: { t: HealthToday }) => (
  <span className="inline-flex items-center gap-1 text-[13px] text-muted">
    <HugeiconsIcon icon={Clock01Icon} size={13} />
    {clockOf(t)}
  </span>
);
const NoGoals = () => <Missing icon={Target01Icon}>No activity from the iPhone yet today.</Missing>;

/** A goal's number as "386 / 500 kcal" with the share beside it. */
function GoalValue({ g, big }: { g: Goal; big?: boolean }) {
  return (
    <span className="flex min-w-0 items-baseline gap-1.5 tabular-nums">
      <span className={cn('font-semibold', big ? 'text-[26px]' : 'text-[20px]')}>{num(g.value)}</span>
      <span className="truncate text-[13px] text-muted">
        / {num(g.goal)} {g.unit}
      </span>
      <span className="ml-auto pl-2 text-[13px] font-semibold" style={{ color: g.color }}>
        {pct(g.value, g.goal)}%
      </span>
    </span>
  );
}

/** A · the rings, a legend of the three goals beside them, the other numbers under. */
export function TodayRings({ t }: { t: HealthToday }) {
  const gs = goalsOf(t);
  return (
    <Card title="Today" icon={Activity01Icon} aside={<TimeNow t={t} />}>
      {gs.length ? (
        <div className="flex flex-col items-center gap-6 @[560px]:flex-row @[560px]:gap-10 @[560px]:px-4">
          <ActivityRings rings={gs} size={196} />
          <ul className="flex w-full min-w-0 max-w-sm flex-1 flex-col gap-4">
            {gs.map((g) => (
              <li key={g.key} className="flex flex-col gap-0.5">
                <Label icon={GOAL_ICON[g.key]} color={g.color}>
                  {g.label}
                </Label>
                <GoalValue g={g} big />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <NoGoals />
      )}
      <Extras t={t} />
    </Card>
  );
}

/** B · a thick bar per goal, past the goal a darker second lap with how far over. */
export function TodayBars({ t }: { t: HealthToday }) {
  const gs = goalsOf(t);
  return (
    <Card title="Today" icon={Activity01Icon} aside={<TimeNow t={t} />}>
      {gs.length ? (
        <ul className="flex flex-col gap-5">
          {gs.map((g) => {
            const p = g.goal > 0 ? g.value / g.goal : 0;
            const over = Math.min(1, Math.max(0, p - 1));
            return (
              <li key={g.key} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <Label icon={GOAL_ICON[g.key]} color={g.color}>
                    {g.label}
                  </Label>
                  {p >= 1 ? (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold" style={{ background: `color-mix(in oklab, ${g.color} 16%, transparent)`, color: g.color }}>
                      <HugeiconsIcon icon={Target01Icon} size={12} />
                      Goal met{p > 1.05 ? ` · +${Math.round((p - 1) * 100)}%` : ''}
                    </span>
                  ) : (
                    <span className="text-[12px] text-muted">
                      {num(g.goal - g.value)} {g.unit} to go
                    </span>
                  )}
                </div>
                <GoalValue g={g} big />
                <div className="relative h-3 overflow-hidden rounded-full" style={{ background: `color-mix(in oklab, ${g.color} 16%, transparent)` }}>
                  <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(1, p) * 100}%`, background: g.color }} />
                  {over > 0 ? <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${over * 100}%`, background: `color-mix(in oklab, ${g.color} 70%, black)` }} /> : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <NoGoals />
      )}
      <Extras t={t} />
    </Card>
  );
}

/** C · the day as a clock: steps per hour around it, the total in the middle, the other goals beside. */
export function TodayClock({ t }: { t: HealthToday }) {
  const gs = goalsOf(t);
  const steps = gs.find((g) => g.key === 'steps');
  const rest = gs.filter((g) => g.key !== 'steps');
  const known = t.hourlySteps.map((v, h) => [h, v ?? -1] as const).filter((x) => x[1] >= 0);
  const busiest = known.length ? known.reduce((a, b) => (b[1] > a[1] ? b : a)) : null;
  return (
    <Card title="Today" icon={Activity01Icon} aside={<TimeNow t={t} />}>
      <div className="flex flex-col items-center gap-6 @[560px]:flex-row @[560px]:gap-10">
        <DayClock values={t.hourlySteps} nowHour={hourOf(t)} size={236} color={HEALTH_COLOR.steps} label="Steps per hour today" format={(v) => `${num(v)} steps`}>
          {steps ? (
            <div className="flex flex-col items-center">
              <span className="text-[30px] font-semibold leading-none tabular-nums">{num(steps.value)}</span>
              <span className="mt-1 text-[12px] text-muted">steps</span>
              <span className="mt-1 text-[13px] font-semibold" style={{ color: steps.color }}>
                {pct(steps.value, steps.goal)}% of {num(steps.goal)}
              </span>
            </div>
          ) : null}
        </DayClock>
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          {busiest && busiest[1] > 0 ? (
            <p className="text-[14px]">
              Busiest hour <span className="font-semibold">{String(busiest[0]).padStart(2, '0')}:00</span> with <span className="font-semibold tabular-nums">{num(busiest[1])}</span> steps.
            </p>
          ) : null}
          {rest.map((g) => (
            <div key={g.key} className="flex flex-col gap-1.5">
              <Label icon={GOAL_ICON[g.key]} color={g.color}>
                {g.label}
              </Label>
              <GoalValue g={g} />
              <span className="h-1.5 overflow-hidden rounded-full" style={{ background: `color-mix(in oklab, ${g.color} 16%, transparent)` }}>
                <span className="block h-full rounded-full" style={{ width: `${Math.min(100, pct(g.value, g.goal))}%`, background: g.color }} />
              </span>
            </div>
          ))}
          {!rest.length ? <Missing icon={FireIcon}>Move and Exercise need an Apple Watch.</Missing> : null}
        </div>
      </div>
      <Extras t={t} />
    </Card>
  );
}

/** D · steps as one large number with today's hours under it, then the other goals small. */
export function TodayNumber({ t }: { t: HealthToday }) {
  const gs = goalsOf(t);
  const steps = gs.find((g) => g.key === 'steps');
  const rest = gs.filter((g) => g.key !== 'steps');
  const now = hourOf(t);
  const data = t.hourlySteps.slice(0, now + 1).map((v, h) => ({ label: `${String(h).padStart(2, '0')}:00`, value: v ?? 0 }));
  return (
    <Card title="Today" icon={Activity01Icon} aside={<TimeNow t={t} />}>
      {steps ? (
        <div className="flex flex-col gap-1">
          <Label icon={GOAL_ICON.steps} color={steps.color}>
            Steps
          </Label>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[56px] font-semibold leading-none tracking-tight tabular-nums">{num(steps.value)}</span>
            <span className="text-[15px] text-muted">
              of {num(steps.goal)} · <span className="font-semibold" style={{ color: steps.color }}>{pct(steps.value, steps.goal)}%</span>
            </span>
          </div>
        </div>
      ) : (
        <NoGoals />
      )}
      <BarChart data={data} height={150} accentColor={HEALTH_COLOR.steps} formatValue={(v) => `${num(v)} steps`} ariaLabel="Steps per hour today" />
      {rest.length ? (
        <div className="grid grid-cols-2 gap-2">
          {rest.map((g) => (
            <div key={g.key} className="flex min-w-0 flex-col gap-1 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] px-3 py-2.5">
              <Label icon={GOAL_ICON[g.key]} color={g.color} className="text-[12px]">
                {g.label}
              </Label>
              <GoalValue g={g} />
            </div>
          ))}
        </div>
      ) : null}
      <Extras t={t} />
    </Card>
  );
}
