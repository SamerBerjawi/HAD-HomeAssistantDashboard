/**
 * Health studio batch 2 · Pace & motion (docs/pro-ui/HEALTH.md). The companion app's Activity sensor says what
 * the phone thinks you're doing; its history is today's motion. A lanes across the day, B the day's time as a
 * donut with pace over the month, C the day as a list of what you did, with pace beside.
 */
import { arc, pie } from 'd3-shape';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Bicycle01Icon, Car01Icon, Clock01Icon, DashboardSpeed01Icon, HelpCircleIcon, PieChartIcon, Sofa01Icon, WalkingIcon, WorkoutRunIcon } from '@hugeicons/core-free-icons';
import type { HealthToday, MotionKind, MotionSpan } from '../../../lib/health/model';
import { allDays } from '../../../lib/health/periods';
import { Card } from '../../system/systemKit';
import { LineChart } from '../../../ui/bklit/LineChart';
import { HEALTH_COLOR, Label, Missing, num, Sparkline } from '../healthKit';

const KIND: Record<MotionKind, { label: string; icon: IconSvgElement; color: string }> = {
  walking: { label: 'Walking', icon: WalkingIcon, color: HEALTH_COLOR.steps },
  running: { label: 'Running', icon: WorkoutRunIcon, color: HEALTH_COLOR.move },
  cycling: { label: 'Cycling', icon: Bicycle01Icon, color: HEALTH_COLOR.exercise },
  automotive: { label: 'Driving', icon: Car01Icon, color: HEALTH_COLOR.load },
  stationary: { label: 'Still', icon: Sofa01Icon, color: 'color-mix(in oklab, var(--foreground) 22%, transparent)' },
  unknown: { label: 'Unknown', icon: HelpCircleIcon, color: 'color-mix(in oklab, var(--foreground) 12%, transparent)' }
};
const ORDER: MotionKind[] = ['walking', 'running', 'cycling', 'automotive', 'stationary', 'unknown'];

const duration = (ms: number) => {
  const m = Math.round(ms / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
};
const hhmm = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const totals = (spans: MotionSpan[]) => ORDER.map((k) => ({ kind: k, ms: spans.filter((s) => s.kind === k).reduce((a, s) => a + s.to - s.from, 0) })).filter((x) => x.ms > 0);
const paceWord = (p: number) => `${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, '0')}`;

const NoMotion = () => <Missing icon={WalkingIcon}>No motion recorded today. Turn on the Activity sensor in the companion app.</Missing>;

/** Today's average active pace with the last 30 days. */
function Pace({ t, chart = 'spark' }: { t: HealthToday; chart?: 'spark' | 'line' }) {
  const days = allDays(t).slice(-30);
  if (t.pace == null && !days.some((d) => d.pace != null)) return null;
  const known = days.filter((d) => d.pace != null).map((d) => d.pace as number);
  const avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col">
          <Label icon={DashboardSpeed01Icon} className="text-[12px]">
            Average active pace
          </Label>
          <span className="text-[26px] font-semibold leading-tight tabular-nums">
            {t.pace != null ? paceWord(t.pace) : '–'} <span className="text-[13px] font-medium text-muted">min/km</span>
          </span>
        </div>
        {avg != null ? <span className="text-[12px] text-muted">30-day average {paceWord(avg)}</span> : null}
      </div>
      {chart === 'spark' ? (
        <Sparkline values={days.map((d) => d.pace)} color={HEALTH_COLOR.steps} height={40} />
      ) : (
        <LineChart data={days.map((d) => ({ label: new Date(`${d.date}T12:00`).toLocaleDateString([], { day: 'numeric', month: 'short' }), values: { pace: d.pace } }))} series={[{ key: 'pace', label: 'Pace', color: HEALTH_COLOR.steps }]} height={140} fit formatValue={(v) => `${paceWord(v)} min/km`} ariaLabel="Average active pace, last 30 days" />
      )}
      <p className="text-[12px] text-muted">Lower is faster.</p>
    </div>
  );
}

/** A · a lane per kind across the day (00–24), the time in each beside, pace under. */
export function MotionLanes({ t }: { t: HealthToday }) {
  const start = new Date(t.now).setHours(0, 0, 0, 0);
  const day = 24 * 3600_000;
  const sums = totals(t.motion);
  const nowAt = ((t.now - start) / day) * 100;
  return (
    <Card title="Pace & motion" icon={WalkingIcon} aside={<span className="text-[13px] text-muted">Today</span>}>
      {sums.length ? (
        <div className="flex flex-col gap-2">
          {sums.map(({ kind, ms }) => (
            <div key={kind} className="grid grid-cols-[96px_1fr_64px] items-center gap-3 text-[13px] @[700px]:grid-cols-[120px_1fr_72px]">
              <Label icon={KIND[kind].icon} className="text-[13px]">
                {KIND[kind].label}
              </Label>
              <div className="relative h-5 rounded-md bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)]">
                {t.motion
                  .filter((s) => s.kind === kind)
                  .map((s) => (
                    <span key={s.from} title={`${hhmm(s.from)}–${hhmm(s.to)}`} className="absolute inset-y-0 rounded-md" style={{ left: `${((s.from - start) / day) * 100}%`, width: `max(3px, ${((s.to - s.from) / day) * 100}%)`, background: KIND[kind].color }} />
                  ))}
                <span className="absolute -inset-y-1 w-px bg-[var(--foreground)] opacity-40" style={{ left: `${nowAt}%` }} />
              </div>
              <span className="text-right font-semibold tabular-nums">{duration(ms)}</span>
            </div>
          ))}
          <div className="grid grid-cols-[96px_1fr_64px] gap-3 text-[11px] text-muted @[700px]:grid-cols-[120px_1fr_72px]">
            <span />
            <div className="flex justify-between">
              {['00', '06', '12', '18', '24'].map((h) => (
                <span key={h}>{h}</span>
              ))}
            </div>
            <span />
          </div>
        </div>
      ) : (
        <NoMotion />
      )}
      <Pace t={t} />
    </Card>
  );
}

/** B · the day's time as a donut by kind, moving time in the middle; pace over the month as a line. */
export function MotionDonut({ t }: { t: HealthToday }) {
  const sums = totals(t.motion);
  const moving = sums.filter((s) => s.kind !== 'stationary' && s.kind !== 'unknown').reduce((a, s) => a + s.ms, 0);
  const size = 200;
  const slices = pie<{ kind: MotionKind; ms: number }>().value((d) => d.ms).sort(null).padAngle(0.02)(sums);
  const path = arc<(typeof slices)[number]>().innerRadius(size / 2 - 26).outerRadius(size / 2).cornerRadius(4);
  return (
    <div className="grid gap-3 @[900px]:grid-cols-2">
      <Card title="Your day in motion" icon={PieChartIcon} aside={<span className="text-[13px] text-muted">So far today</span>}>
        {sums.length ? (
          <div className="flex flex-col items-center gap-5 @[480px]:flex-row @[480px]:justify-center @[480px]:gap-8">
            <div className="relative shrink-0" style={{ width: size, height: size }}>
              <svg viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} width={size} height={size} role="img" aria-label={sums.map((s) => `${KIND[s.kind].label} ${duration(s.ms)}`).join(', ')}>
                {slices.map((s) => (
                  <path key={s.data.kind} d={path(s) ?? ''} fill={KIND[s.data.kind].color} />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[24px] font-semibold tabular-nums">{duration(moving)}</span>
                <span className="text-[12px] text-muted">on the move</span>
              </div>
            </div>
            <ul className="flex min-w-0 flex-col gap-2">
              {sums.map((s) => (
                <li key={s.kind} className="flex items-center justify-between gap-6 text-[13px]">
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: KIND[s.kind].color }} />
                    <HugeiconsIcon icon={KIND[s.kind].icon} size={14} className="opacity-70" />
                    {KIND[s.kind].label}
                  </span>
                  <span className="font-semibold tabular-nums">{duration(s.ms)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <NoMotion />
        )}
      </Card>
      <Card title="Pace" icon={DashboardSpeed01Icon} aside={<span className="text-[13px] text-muted">Last 30 days</span>}>
        <Pace t={t} chart="line" />
      </Card>
    </div>
  );
}

/** C · the day as a list of what you did, the still stretches folded in; pace beside it. */
export function MotionStory({ t }: { t: HealthToday }) {
  const moves = t.motion.filter((s) => s.kind !== 'stationary' && s.kind !== 'unknown');
  return (
    <div className="grid gap-3 @[900px]:grid-cols-[3fr_2fr]">
      <Card title="Today’s moves" icon={Clock01Icon} aside={<span className="text-[13px] text-muted">{moves.length} so far</span>}>
        {moves.length ? (
          <ol className="relative flex flex-col gap-3 pl-1">
            {moves.map((s) => (
              <li key={s.from} className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full" style={{ background: `color-mix(in oklab, ${KIND[s.kind].color} 18%, transparent)`, color: KIND[s.kind].color }}>
                  <HugeiconsIcon icon={KIND[s.kind].icon} size={16} />
                </span>
                <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                  <span className="text-[14px] font-medium">
                    {KIND[s.kind].label} <span className="text-muted">for {duration(s.to - s.from)}</span>
                  </span>
                  <span className="shrink-0 text-[12px] tabular-nums text-muted">
                    {hhmm(s.from)}–{hhmm(s.to)}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <NoMotion />
        )}
      </Card>
      <Card title="Pace" icon={DashboardSpeed01Icon}>
        <Pace t={t} />
        {t.distance != null ? (
          <p className="text-[13px]">
            <span className="font-semibold tabular-nums">{num(t.distance, 1)} km</span> walked and run today.
          </p>
        ) : null}
      </Card>
    </div>
  );
}
