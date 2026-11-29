/**
 * Shared parts of the Health page and its studio (docs/pro-ui/HEALTH.md): the metric colours (Move, Exercise and
 * Steps keep the hues people know from the Watch, toned to read on light and dark), what each vital is and which
 * way is better, number formats, a sparkline and the "your usual range" track.
 */
import type { ReactNode } from 'react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { BodyWeightIcon, FavouriteIcon, FireIcon, FootprintsIcon, HeartCheckIcon, LungsIcon, Pulse01Icon, Timer01Icon, WalkingIcon, WorkoutRunIcon } from '@hugeicons/core-free-icons';
import { curveCatmullRom, line } from 'd3-shape';
import { cn } from '@/lib/utils';
import type { DayMetric, HealthToday } from '../../lib/health/model';
import { baselineOf, usualOf, type Baseline, type Usual } from '../../lib/health/scores';

export const HEALTH_COLOR = {
  move: 'oklch(0.65 0.22 15)',
  exercise: 'oklch(0.74 0.19 132)',
  steps: 'oklch(0.7 0.13 220)',
  heart: 'oklch(0.63 0.21 22)',
  hrv: 'oklch(0.6 0.17 300)',
  resp: 'oklch(0.68 0.12 235)',
  fitness: 'oklch(0.64 0.16 165)',
  body: 'oklch(0.6 0.15 275)',
  /** Load is effort, not a warning: a calm blue, as Whoop draws strain. */
  load: 'oklch(0.64 0.14 250)'
} as const;

export const GOAL_ICON = { move: FireIcon, exercise: Timer01Icon, steps: FootprintsIcon } as const;

export const num = (v: number, d = 0) => v.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = (v: number, goal: number) => (goal > 0 ? Math.round((v / goal) * 100) : 0);
export const hourOf = (t: HealthToday) => new Date(t.now).getHours();
export const clockOf = (t: HealthToday) => new Date(t.now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export interface Vital {
  key: DayMetric;
  label: string;
  short: string;
  icon: IconSvgElement;
  unit: string;
  decimals: number;
  color: string;
  /** true: higher is better; false: lower is better; null: neither. */
  better: boolean | null;
  value: (t: HealthToday) => number | null;
}
export const VITALS: Vital[] = [
  { key: 'restingHr', label: 'Resting heart rate', short: 'Resting HR', icon: FavouriteIcon, unit: 'bpm', decimals: 0, color: HEALTH_COLOR.heart, better: false, value: (t) => t.restingHr },
  { key: 'hrv', label: 'Heart rate variability', short: 'HRV', icon: Pulse01Icon, unit: 'ms', decimals: 0, color: HEALTH_COLOR.hrv, better: true, value: (t) => t.hrv },
  { key: 'walkingHr', label: 'Walking heart rate', short: 'Walking HR', icon: WalkingIcon, unit: 'bpm', decimals: 0, color: HEALTH_COLOR.heart, better: false, value: (t) => t.walkingHr },
  { key: 'respRate', label: 'Breathing rate', short: 'Breathing', icon: LungsIcon, unit: 'br/min', decimals: 1, color: HEALTH_COLOR.resp, better: null, value: (t) => t.respRate },
  { key: 'vo2', label: 'Cardio fitness (VO₂ max)', short: 'VO₂ max', icon: WorkoutRunIcon, unit: 'ml/kg·min', decimals: 1, color: HEALTH_COLOR.fitness, better: true, value: (t) => t.vo2 },
  { key: 'weight', label: 'Weight', short: 'Weight', icon: BodyWeightIcon, unit: 'kg', decimals: 1, color: HEALTH_COLOR.body, better: null, value: (t) => t.weight }
];

export interface VitalReading {
  vital: Vital;
  value: number;
  base: Baseline | null;
  usual: Usual | null;
  /** Change against the usual, as a share of it. */
  change: number | null;
  /** Good, bad or neutral given which way is better. */
  tone: 'good' | 'bad' | 'neutral';
  series: (number | null)[];
}
export function readVitals(t: HealthToday): VitalReading[] {
  return VITALS.flatMap((vital) => {
    const value = vital.value(t);
    if (value == null) return [];
    const base = baselineOf(t.days, vital.key);
    const usual = base ? usualOf(value, base) : null;
    const tone = !usual || usual === 'usual' || vital.better == null ? 'neutral' : (usual === 'above') === vital.better ? 'good' : 'bad';
    return [{ vital, value, base, usual, change: base ? (value - base.mean) / base.mean : null, tone, series: [...t.days.slice(-30).map((d) => d[vital.key]), value] }];
  });
}
export const TONE_OF = { good: 'var(--success)', bad: 'var(--warning)', neutral: 'var(--muted)' } as const;
export const usualWord = (r: VitalReading) => (r.usual == null ? 'Building your usual' : r.usual === 'usual' ? 'In your usual range' : r.usual === 'above' ? 'Higher than usual' : 'Lower than usual');

/** A tiny smooth line of the days given (a missing day is skipped, the line runs through), the last one as a dot. */
export function Sparkline({ values, color, height = 36, className }: { values: (number | null)[]; color: string; height?: number; className?: string }) {
  const xs = values.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] != null);
  if (xs.length < 2) return <div style={{ height }} className={className} />;
  const lo = Math.min(...xs.map((p) => p[1]));
  const hi = Math.max(...xs.map((p) => p[1]));
  const W = 100;
  const y = (v: number) => (hi === lo ? height / 2 : 4 + (1 - (v - lo) / (hi - lo)) * (height - 8));
  const x = (i: number) => (i / (values.length - 1)) * W;
  const d = line<readonly [number, number]>((p) => x(p[0]), (p) => y(p[1])).curve(curveCatmullRom.alpha(0.5))(xs) ?? '';
  const last = xs[xs.length - 1];
  return (
    <div className={cn('relative w-full', className)} style={{ height }}>
      <svg aria-hidden viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={d} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {/* The dot is HTML so the stretched viewBox can't squash it into an oval. */}
      <span aria-hidden className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${x(last[0])}%`, top: y(last[1]), background: color }} />
    </div>
  );
}

/** Your 30-day spread as a faint track, the usual range darker, today as a dot. */
export function RangeTrack({ r, className }: { r: VitalReading; className?: string }) {
  const b = r.base;
  if (!b) return <div className={cn('h-2 rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]', className)} />;
  const lo = Math.min(b.min, r.value);
  const hi = Math.max(b.max, r.value);
  const at = (v: number) => (hi === lo ? 50 : ((v - lo) / (hi - lo)) * 100);
  return (
    <div className={cn('relative h-2 rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]', className)} role="img" aria-label={`${r.vital.label} ${num(r.value, r.vital.decimals)} ${r.vital.unit}; usual ${num(b.low, r.vital.decimals)} to ${num(b.high, r.vital.decimals)}`}>
      <span className="absolute inset-y-0 rounded-full" style={{ left: `${at(Math.max(lo, b.low))}%`, right: `${100 - at(Math.min(hi, b.high))}%`, background: `color-mix(in oklab, ${r.vital.color} 35%, transparent)` }} />
      <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-[3px] ring-[var(--surface)]" style={{ left: `${at(r.value)}%`, background: r.vital.color }} />
    </div>
  );
}

/** A label with its icon, as every label on the page has. */
export function Label({ icon, children, color, className }: { icon: IconSvgElement; children: ReactNode; color?: string; className?: string }) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-muted', className)}>
      <HugeiconsIcon icon={icon} size={14} className="shrink-0" style={color ? { color } : undefined} />
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Shown where the iPhone reports nothing for a part, saying what would. */
export function Missing({ icon = HeartCheckIcon, children }: { icon?: IconSvgElement; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] px-3.5 py-3 text-[13px] text-muted">
      <HugeiconsIcon icon={icon} size={16} className="shrink-0" />
      <span>{children}</span>
    </div>
  );
}

/**
 * A metric's recent days as a line over your usual range (shaded), today as the last dot (Apple Health's trends).
 * `labels` name the first and last points under the chart.
 */
export function TrendBand({ values, band, color, height = 140, first, last, format, label }: { values: (number | null)[]; band: { low: number; high: number } | null; color: string; height?: number; first: string; last: string; format: (v: number) => string; label: string }) {
  const xs = values.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] != null);
  if (xs.length < 2) return <Missing>Not enough readings for a trend yet.</Missing>;
  const all = [...xs.map((p) => p[1]), ...(band ? [band.low, band.high] : [])];
  const pad = (Math.max(...all) - Math.min(...all)) * 0.15 || 1;
  const lo = Math.min(...all) - pad;
  const hi = Math.max(...all) + pad;
  const W = 100;
  const y = (v: number) => (1 - (v - lo) / (hi - lo)) * height;
  const x = (i: number) => (i / Math.max(1, values.length - 1)) * W;
  const d = line<readonly [number, number]>((p) => x(p[0]), (p) => y(p[1])).curve(curveCatmullRom.alpha(0.5))(xs) ?? '';
  const end = xs[xs.length - 1];
  return (
    <div className="flex flex-col gap-1" role="img" aria-label={`${label}: latest ${format(end[1])}${band ? `, usual ${format(band.low)} to ${format(band.high)}` : ''}`}>
      <div className="relative" style={{ height }}>
        <svg aria-hidden viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          {band ? <rect x={0} width={W} y={y(band.high)} height={Math.max(1, y(band.low) - y(band.high))} fill={`color-mix(in oklab, ${color} 16%, transparent)`} /> : null}
          <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-[3px] ring-[var(--surface)]" style={{ left: `${x(end[0])}%`, top: y(end[1]), background: color }} />
        {band ? (
          <span className="absolute left-1 text-[11px] font-medium text-muted" style={{ top: Math.max(0, y(band.high) - 16) }}>
            Usual {format(band.low)}–{format(band.high)}
          </span>
        ) : null}
      </div>
      <div className="flex justify-between text-[11px] text-muted">
        <span>{first}</span>
        <span>{last}</span>
      </div>
    </div>
  );
}
