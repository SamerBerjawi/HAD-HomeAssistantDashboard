/**
 * Health studio batch 4 · Composition (docs/pro-ui/HEALTH.md): body fat %, lean body mass and BMI from your height,
 * from the latest weigh-in that carried them (a smart scale). A (chosen, with sparklines) your weight split into lean and fat with BMI on its
 * scale (Withings), B three tiles with their 90-day change (Samsung Health), C fat and lean mass over 90 days.
 * BMI bands are the WHO adult ones; HAD says what they are and that BMI ignores muscle.
 */
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUp01Icon, BodyPartMuscleIcon, BodyWeightIcon, InformationCircleIcon, PercentCircleIcon, RulerIcon } from '@hugeicons/core-free-icons';
import type { HealthDayRow, HealthToday } from '../../../lib/health/model';
import { allDays } from '../../../lib/health/periods';
import { Card } from '../../system/systemKit';
import { LineChart } from '../../../ui/bklit/LineChart';
import { HEALTH_COLOR, Label, Missing, num, Sparkline } from '../healthKit';

const FAT = 'oklch(0.75 0.13 75)';
const LEAN = HEALTH_COLOR.body;
const NONE = 'Body fat and lean mass come from a smart scale. Weigh in on one to see your composition.';
const short = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString([], { day: 'numeric', month: 'short' });

interface Comp {
  date: string;
  weight: number;
  fat: number;
  lean: number;
  bmi: number | null;
}
function latest(t: HealthToday): Comp | null {
  const d = [...allDays(t)].reverse().find((r) => r.weight != null && r.bodyFat != null);
  if (!d || d.weight == null || d.bodyFat == null) return null;
  return { date: d.date, weight: d.weight, fat: d.bodyFat, lean: d.leanMass ?? d.weight * (1 - d.bodyFat / 100), bmi: t.height ? d.weight / (t.height / 100) ** 2 : null };
}
/** The latest value of `k` against the first one at least 90 days back (or the oldest there is). */
function change90(days: HealthDayRow[], k: 'bodyFat' | 'leanMass'): number | null {
  const xs = days.filter((d) => d[k] != null);
  const last = xs[xs.length - 1];
  const cut = new Date(`${last?.date}T12:00`).getTime() - 90 * 86_400_000;
  const from = xs.find((d) => new Date(`${d.date}T12:00`).getTime() >= cut);
  return last && from && from !== last ? (last[k] as number) - (from[k] as number) : null;
}

const BMI_BANDS = [
  { to: 18.5, label: 'Under', color: 'var(--warning)' },
  { to: 25, label: 'Healthy', color: 'var(--success)' },
  { to: 30, label: 'Over', color: 'var(--warning)' },
  { to: 40, label: 'Obese', color: 'var(--danger)' }
];
const bmiWord = (b: number) => (b < 18.5 ? 'Underweight' : b < 25 ? 'Healthy weight' : b < 30 ? 'Overweight' : 'Obese');
function BmiScale({ bmi }: { bmi: number }) {
  const lo = 15;
  const hi = 40;
  const at = (v: number) => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative flex h-2 gap-[2px]" role="img" aria-label={`BMI ${num(bmi, 1)}, ${bmiWord(bmi)}`}>
        {BMI_BANDS.map((b, i) => (
          <span key={b.label} className="h-full rounded-full opacity-60" style={{ width: `${at(b.to) - at(i ? BMI_BANDS[i - 1].to : lo)}%`, background: b.color }} />
        ))}
        <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--foreground)] ring-[3px] ring-[var(--surface)]" style={{ left: `${at(bmi)}%` }} />
      </div>
      <div className="relative h-3 text-[11px] tabular-nums text-muted">
        {[18.5, 25, 30].map((v) => (
          <span key={v} className="absolute -translate-x-1/2" style={{ left: `${at(v)}%` }}>
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}

/** A · weight split into lean and fat mass, then BMI on the WHO scale. */
export function CompositionSplit({ t }: { t: HealthToday }) {
  const c = latest(t);
  if (!c) return <Card title="Composition" icon={BodyPartMuscleIcon}><Missing icon={BodyPartMuscleIcon}>{NONE}</Missing></Card>;
  const fatKg = (c.weight * c.fat) / 100;
  // Owner, 2026-11-29: A with a sparkline of the last 90 days next to each value.
  const days = allDays(t).slice(-90);
  const h = t.height;
  return (
    <Card title="Composition" icon={BodyPartMuscleIcon} aside={<span className="text-[13px] text-muted">Weighed {short(c.date)} · lines: 90 days</span>}>
      <div className="grid grid-cols-2 gap-x-8 gap-y-4 @[700px]:grid-cols-3">
        <Part icon={BodyPartMuscleIcon} color={LEAN} label="Lean mass" value={`${num(c.lean, 1)} kg`} sub={`${num(100 - c.fat, 1)}% of you`} series={days.map((d) => d.leanMass)} />
        <Part icon={PercentCircleIcon} color={FAT} label="Body fat" value={`${num(c.fat, 1)}%`} sub={`${num(fatKg, 1)} kg`} series={days.map((d) => d.bodyFat)} />
        {c.bmi != null && h ? <Part icon={RulerIcon} color={HEALTH_COLOR.steps} label="BMI" value={num(c.bmi, 1)} sub={bmiWord(c.bmi)} series={days.map((d) => (d.weight != null ? d.weight / (h / 100) ** 2 : null))} /> : null}
      </div>
      <div className="flex h-7 overflow-hidden rounded-xl text-[12px] font-semibold" role="img" aria-label={`${num(c.lean, 1)} kg lean, ${num(fatKg, 1)} kg fat`}>
        <span className="flex items-center px-3 text-white" style={{ width: `${100 - c.fat}%`, background: LEAN }}>
          Lean {num(c.lean, 1)} kg
        </span>
        <span className="flex items-center justify-end px-3 text-black/80" style={{ width: `${c.fat}%`, background: FAT }}>
          {num(fatKg, 1)}
        </span>
      </div>
      {c.bmi != null ? (
        <>
          <BmiScale bmi={c.bmi} />
          <p className="flex items-start gap-1.5 text-[12px] text-muted">
            <HugeiconsIcon icon={InformationCircleIcon} size={13} className="mt-px shrink-0" />
            BMI is weight over height squared ({t.height} cm), with the WHO adult bands. It doesn’t tell muscle from fat; body fat does.
          </p>
        </>
      ) : (
        <Missing icon={RulerIcon}>Add your height in the Health app for BMI.</Missing>
      )}
    </Card>
  );
}
function Part({ icon, color, label, value, sub, series }: { icon: IconSvgElement; color: string; label: string; value: string; sub: string; series?: (number | null)[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <Label icon={icon} color={color} className="text-[12px]">
        {label}
      </Label>
      <div className="flex items-center gap-4 pr-2">
        <span className="shrink-0 text-[24px] font-semibold leading-tight tabular-nums">{value}</span>
        {series ? <Sparkline values={series} color={color} height={40} className="min-w-0 flex-1" /> : null}
      </div>
      <span className="truncate text-[12px] text-muted">{sub}</span>
    </div>
  );
}

/** B · body fat, lean mass and BMI as tiles, each with its 90-day change and a sparkline of the year. */
export function CompositionTiles({ t }: { t: HealthToday }) {
  const c = latest(t);
  if (!c) return <Card title="Composition" icon={BodyPartMuscleIcon}><Missing icon={BodyPartMuscleIcon}>{NONE}</Missing></Card>;
  const days = allDays(t);
  const h = t.height;
  const tiles = [
    { key: 'fat', icon: PercentCircleIcon, color: FAT, label: 'Body fat', value: `${num(c.fat, 1)}%`, change: change90(days, 'bodyFat'), unit: '%', series: days.map((d) => d.bodyFat) },
    { key: 'lean', icon: BodyPartMuscleIcon, color: LEAN, label: 'Lean mass', value: `${num(c.lean, 1)} kg`, change: change90(days, 'leanMass'), unit: ' kg', series: days.map((d) => d.leanMass) },
    ...(c.bmi != null && h ? [{ key: 'bmi', icon: RulerIcon, color: HEALTH_COLOR.steps, label: 'BMI', value: num(c.bmi, 1), change: null, unit: '', series: days.map((d) => (d.weight != null ? d.weight / (h / 100) ** 2 : null)) }] : [])
  ];
  return (
    <div className="grid gap-3 @[700px]:grid-cols-3">
      {tiles.map((x) => (
        <Card key={x.key} title={x.label} icon={x.icon} aside={x.key === 'bmi' && c.bmi != null ? <span className="text-[12px] text-muted">{bmiWord(c.bmi)}</span> : undefined}>
          <span className="text-[30px] font-semibold leading-none tabular-nums">{x.value}</span>
          {x.change != null ? (
            <span className="flex items-center gap-1 text-[12px] font-medium text-muted">
              <HugeiconsIcon icon={x.change >= 0 ? ArrowUp01Icon : ArrowDown01Icon} size={13} />
              {x.change >= 0 ? '+' : ''}
              {num(x.change, 1)}
              {x.unit} in 90 days
            </span>
          ) : (
            <span className="text-[12px] text-muted">From your latest weight and {h} cm</span>
          )}
          <Sparkline values={x.series} color={x.color} height={44} />
        </Card>
      ))}
    </div>
  );
}

/** C · fat mass and lean mass in kilograms over the last 90 days, one weigh-in a point. */
export function CompositionTrend({ t }: { t: HealthToday }) {
  const rows = allDays(t)
    .slice(-90)
    .filter((d) => d.weight != null && d.bodyFat != null);
  const c = latest(t);
  if (rows.length < 2 || !c) return <Card title="Fat and lean mass" icon={BodyWeightIcon}><Missing icon={BodyPartMuscleIcon}>{NONE}</Missing></Card>;
  const fatKg = (d: HealthDayRow) => ((d.weight as number) * (d.bodyFat as number)) / 100;
  const first = rows[0];
  const dFat = (c.weight * c.fat) / 100 - fatKg(first);
  const dLean = c.lean - (first.leanMass ?? (first.weight as number) - fatKg(first));
  return (
    <Card title="Fat and lean mass" icon={BodyWeightIcon} aside={<span className="text-[13px] text-muted">Last 90 days</span>}>
      <div className="grid grid-cols-2 gap-4">
        <Part icon={BodyPartMuscleIcon} color={LEAN} label="Lean mass" value={`${num(c.lean, 1)} kg`} sub={`${dLean >= 0 ? '+' : ''}${num(dLean, 1)} kg since ${short(first.date)}`} />
        <Part icon={PercentCircleIcon} color={FAT} label="Fat mass" value={`${num((c.weight * c.fat) / 100, 1)} kg`} sub={`${dFat >= 0 ? '+' : ''}${num(dFat, 1)} kg since ${short(first.date)}`} />
      </div>
      <LineChart
        data={rows.map((d) => ({ label: short(d.date), values: { lean: d.leanMass, fat: fatKg(d) } }))}
        series={[
          { key: 'lean', label: 'Lean mass', color: LEAN },
          { key: 'fat', label: 'Fat mass', color: FAT }
        ]}
        height={180}
        formatValue={(v) => `${num(v, 1)} kg`}
        ariaLabel="Lean and fat mass, last 90 days"
      />
      <p className="text-[12px] text-muted">Losing fat while keeping lean mass is the change scales can’t show in weight alone.</p>
    </Card>
  );
}
