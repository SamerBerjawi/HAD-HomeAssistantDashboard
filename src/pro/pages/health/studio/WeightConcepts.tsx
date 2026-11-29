/**
 * Health studio batch 4 · Weight (docs/pro-ui/HEALTH.md), from the weigh-ins in the history (a scale is used on some
 * days only, so every concept works from the latest weigh-in, not today's): A the weigh-ins as points with a trend
 * line (Apple Health, Withings), B the change over a week, month, three months and a year, C a log of weigh-ins.
 */
import { useState } from 'react';
import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUp01Icon, BodyWeightIcon, Calendar03Icon, ListViewIcon, MinusSignIcon, WeightScaleIcon } from '@hugeicons/core-free-icons';
import type { HealthToday } from '../../../lib/health/model';
import { allDays } from '../../../lib/health/periods';
import { Card } from '../../system/systemKit';
import { HEALTH_COLOR, Label, Missing, num, Sparkline } from '../healthKit';

interface WeighIn {
  date: string;
  kg: number;
}
const DAY = 86_400_000;
const ms = (iso: string) => new Date(`${iso}T12:00`).getTime();
const short = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString([], { day: 'numeric', month: 'short' });
const weighIns = (t: HealthToday): WeighIn[] => allDays(t).flatMap((d) => (d.weight != null ? [{ date: d.date, kg: d.weight }] : []));
/** The change from the first weigh-in on or after `days` before the latest. */
function changeOver(ws: WeighIn[], days: number): number | null {
  const last = ws[ws.length - 1];
  if (!last) return null;
  const from = ws.find((w) => ms(w.date) >= ms(last.date) - days * DAY);
  return from && from !== last && ms(last.date) - ms(from.date) >= days * DAY * 0.6 ? last.kg - from.kg : null;
}
const NONE = 'No weigh-ins yet. Weight comes from a smart scale or the Health app.';

function Change({ kg, label }: { kg: number | null; label: string }) {
  const flat = kg != null && Math.abs(kg) < 0.1;
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] px-3 py-2.5">
      <Label icon={Calendar03Icon} className="text-[12px]">
        {label}
      </Label>
      <span className="flex items-center gap-1 text-[18px] font-semibold tabular-nums">
        {kg == null ? '–' : <HugeiconsIcon icon={flat ? MinusSignIcon : kg > 0 ? ArrowUp01Icon : ArrowDown01Icon} size={15} className="text-muted" />}
        {kg == null ? null : flat ? 'Same' : `${kg > 0 ? '+' : ''}${num(kg, 1)} kg`}
      </span>
    </div>
  );
}
function Latest({ w }: { w: WeighIn }) {
  return (
    <div className="flex flex-col">
      <Label icon={WeightScaleIcon} color={HEALTH_COLOR.body} className="text-[12px]">
        Latest · {short(w.date)}
      </Label>
      <span className="text-[34px] font-semibold leading-none tabular-nums">
        {num(w.kg, 1)} <span className="text-[15px] font-medium text-muted">kg</span>
      </span>
    </div>
  );
}

type Range = 30 | 90 | 365;
/** A · weigh-ins as points over a range, a line through the average of the last seven of them. */
export function WeightTrend({ t }: { t: HealthToday }) {
  const [range, setRange] = useState<Range>(90);
  const all = weighIns(t);
  const last = all[all.length - 1];
  if (!last) return <Card title="Weight" icon={BodyWeightIcon}><Missing icon={WeightScaleIcon}>{NONE}</Missing></Card>;
  const start = ms(last.date) - range * DAY;
  const ws = all.filter((w) => ms(w.date) >= start);
  const trend = ws.map((w, i) => {
    const k = all.indexOf(w);
    const win = all.slice(Math.max(0, k - 6), k + 1);
    return { date: w.date, kg: win.reduce((a, b) => a + b.kg, 0) / win.length, i };
  });
  const lo = Math.min(...ws.map((w) => w.kg)) - 0.5;
  const hi = Math.max(...ws.map((w) => w.kg)) + 0.5;
  const x = (iso: string) => ((ms(iso) - start) / (range * DAY)) * 100;
  const y = (kg: number) => (1 - (kg - lo) / (hi - lo)) * 100;
  return (
    <Card
      title="Weight"
      icon={BodyWeightIcon}
      aside={
        <ToggleButtonGroup aria-label="Range" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([String(range)])} onSelectionChange={(k) => setRange(Number([...k][0]) as Range)}>
          {([30, 90, 365] as const).map((r) => (
            <ToggleButton key={r} id={String(r)} className="px-3">
              {r === 365 ? 'Year' : `${r} days`}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      }
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Latest w={last} />
        <div className="grid grid-cols-2 gap-2">
          <Change kg={changeOver(all, 30)} label="30 days" />
          <Change kg={changeOver(all, 90)} label="90 days" />
        </div>
      </div>
      <div className="flex gap-2">
        <div className="relative h-[180px] w-9 shrink-0 text-[11px] tabular-nums text-muted">
          {[hi - 0.5, (hi + lo) / 2, lo + 0.5].map((v) => (
            <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(v)}%` }}>
              {num(v, 1)}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="relative h-[180px]" role="img" aria-label={`Weight, ${ws.length} weigh-ins; latest ${num(last.kg, 1)} kg`}>
            <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
              <path d={trend.map((p, k) => `${k ? 'L' : 'M'}${x(p.date).toFixed(2)},${y(p.kg).toFixed(2)}`).join('')} fill="none" stroke={HEALTH_COLOR.body} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
            {ws.map((w) => (
              <span key={w.date} title={`${short(w.date)}: ${num(w.kg, 1)} kg`} className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${x(w.date)}%`, top: `${y(w.kg)}%`, background: `color-mix(in oklab, ${HEALTH_COLOR.body} 45%, transparent)` }} />
            ))}
          </div>
          <div className="flex justify-between text-[11px] text-muted">
            <span>{short(new Date(start).toISOString().slice(0, 10))}</span>
            <span>{short(last.date)}</span>
          </div>
        </div>
      </div>
      <p className="text-[12px] text-muted">Points are weigh-ins; the line is the average of the last seven, so one heavy day doesn’t swing it.</p>
    </Card>
  );
}

/** B · the latest weigh-in large, its change over four spans, the year as a sparkline. */
export function WeightChanges({ t }: { t: HealthToday }) {
  const all = weighIns(t);
  const last = all[all.length - 1];
  if (!last) return <Card title="Weight" icon={BodyWeightIcon}><Missing icon={WeightScaleIcon}>{NONE}</Missing></Card>;
  return (
    <Card title="Weight" icon={BodyWeightIcon} aside={<span className="text-[13px] text-muted">{all.length} weigh-ins this year</span>}>
      <Latest w={last} />
      <div className="grid grid-cols-2 gap-2 @[700px]:grid-cols-4">
        <Change kg={changeOver(all, 7)} label="A week" />
        <Change kg={changeOver(all, 30)} label="A month" />
        <Change kg={changeOver(all, 90)} label="3 months" />
        <Change kg={changeOver(all, 360)} label="A year" />
      </div>
      <Sparkline values={allDays(t).map((d) => d.weight)} color={HEALTH_COLOR.body} height={56} />
      <div className="flex justify-between text-[11px] text-muted">
        <span>{short(all[0].date)}</span>
        <span>{short(last.date)}</span>
      </div>
    </Card>
  );
}

/** C · the latest weigh-ins as a list, each with its change from the one before. */
export function WeightLog({ t }: { t: HealthToday }) {
  const all = weighIns(t);
  if (!all.length) return <Card title="Weigh-ins" icon={ListViewIcon}><Missing icon={WeightScaleIcon}>{NONE}</Missing></Card>;
  const recent = all.slice(-8).reverse();
  const thisMonth = all.filter((w) => w.date.slice(0, 7) === all[all.length - 1].date.slice(0, 7)).length;
  return (
    <Card title="Weigh-ins" icon={ListViewIcon} aside={<span className="text-[13px] text-muted">{thisMonth} this month</span>}>
      <ul className="flex flex-col divide-y divide-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
        {recent.map((w) => {
          const prev = all[all.indexOf(w) - 1];
          const d = prev ? w.kg - prev.kg : null;
          return (
            <li key={w.date} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
              <span className="flex items-center gap-2">
                <HugeiconsIcon icon={WeightScaleIcon} size={15} className="opacity-60" />
                {new Date(`${w.date}T12:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}
              </span>
              <span className="flex items-baseline gap-3 tabular-nums">
                {d != null ? <span className="text-[12px] text-muted">{Math.abs(d) < 0.05 ? 'same' : `${d > 0 ? '+' : ''}${num(d, 1)}`}</span> : null}
                <span className="w-[72px] text-right font-semibold">{num(w.kg, 1)} kg</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
