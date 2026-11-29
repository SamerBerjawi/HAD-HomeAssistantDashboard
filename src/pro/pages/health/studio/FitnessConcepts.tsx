/**
 * Health studio batch 3 · Breathing & cardio fitness (docs/pro-ui/HEALTH.md): breathing rate against your usual
 * range and VO₂ max over the year. A two trend cards, B a table of changes over 30 days, 90 days and a year,
 * C VO₂ max large with its months as bars, breathing as a small range under it.
 */
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUp01Icon, Calendar03Icon, LungsIcon, WorkoutRunIcon } from '@hugeicons/core-free-icons';
import type { DayMetric, HealthToday } from '../../../lib/health/model';
import { allDays, slotsOf } from '../../../lib/health/periods';
import { baselineOf } from '../../../lib/health/scores';
import { Card } from '../../system/systemKit';
import { BarChart } from '../../../ui/bklit/BarChart';
import { LineChart } from '../../../ui/bklit/LineChart';
import { HEALTH_COLOR, Label, Missing, num, RangeTrack, readVitals, TrendBand, usualWord, VITALS } from '../healthKit';

const NO_WATCH = 'Breathing rate and VO₂ max need an Apple Watch.';
const short = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString([], { day: 'numeric', month: 'short' });
const VO2_UNIT = 'ml/kg·min';
const hasWatch = (t: HealthToday) => t.vo2 != null || t.respRate != null;

/** The average of `k` over the `n` days ending `ago` days before today. */
function avgAt(t: HealthToday, k: DayMetric, ago: number, n = 7): number | null {
  const all = allDays(t);
  const end = all.length - ago;
  const xs = all.slice(Math.max(0, end - n), end).map((d) => d[k]).filter((v): v is number => v != null);
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

function Big({ icon, color, label, value, unit, digits }: { icon: typeof LungsIcon; color: string; label: string; value: number | null; unit: string; digits: number }) {
  return (
    <div className="flex flex-col">
      <Label icon={icon} color={color} className="text-[12px]">
        {label}
      </Label>
      <span className="text-[30px] font-semibold leading-none tabular-nums">
        {value != null ? num(value, digits) : '–'} <span className="text-[13px] font-medium text-muted">{unit}</span>
      </span>
    </div>
  );
}

/** A · breathing over 30 days with its usual band, VO₂ max over the year as a line. */
export function FitnessTrends({ t }: { t: HealthToday }) {
  if (!hasWatch(t)) return <Card title="Breathing & cardio fitness" icon={LungsIcon}><Missing icon={LungsIcon}>{NO_WATCH}</Missing></Card>;
  const days = allDays(t).slice(-31);
  const year = slotsOf(t, 'vo2', 'year');
  const change = (() => {
    const now = avgAt(t, 'vo2', 0);
    const then = avgAt(t, 'vo2', 90);
    return now != null && then != null ? now - then : null;
  })();
  return (
    <div className="grid gap-3 @[900px]:grid-cols-2">
      <Card title="Breathing rate" icon={LungsIcon} aside={<span className="text-[13px] text-muted">Last 30 days</span>}>
        <Big icon={LungsIcon} color={HEALTH_COLOR.resp} label="Last night" value={t.respRate} unit="br/min" digits={1} />
        <TrendBand values={days.map((d) => d.respRate)} band={baselineOf(t.days, 'respRate')} color={HEALTH_COLOR.resp} height={120} first={short(days[0].date)} last="Today" format={(v) => num(v, 1)} label="Breathing rate, last 30 days" />
        <p className="text-[12px] text-muted">Measured while you sleep. Steady is good; a jump for a few nights can come before a cold.</p>
      </Card>
      <Card title="Cardio fitness" icon={WorkoutRunIcon} aside={<span className="text-[13px] text-muted">Last 12 months</span>}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Big icon={WorkoutRunIcon} color={HEALTH_COLOR.fitness} label="VO₂ max" value={t.vo2} unit={VO2_UNIT} digits={1} />
          {change != null ? (
            <Label icon={change >= 0 ? ArrowUp01Icon : ArrowDown01Icon} color={change >= 0 ? 'var(--success)' : 'var(--warning)'} className="text-[12px]">
              {change >= 0 ? '+' : ''}
              {num(change, 1)} in 90 days
            </Label>
          ) : null}
        </div>
        <LineChart data={year.map((s) => ({ label: s.label, values: { vo2: s.value } }))} series={[{ key: 'vo2', label: 'VO₂ max', color: HEALTH_COLOR.fitness }]} height={150} fit formatValue={(v) => `${num(v, 1)} ${VO2_UNIT}`} ariaLabel="VO₂ max by month, last 12 months" />
      </Card>
    </div>
  );
}

/** B · breathing, VO₂ max and walking heart rate against 30 days, 90 days and a year ago (weekly averages). */
export function FitnessChanges({ t }: { t: HealthToday }) {
  if (!hasWatch(t)) return <Card title="How you’re changing" icon={Calendar03Icon}><Missing icon={LungsIcon}>{NO_WATCH}</Missing></Card>;
  const keys: DayMetric[] = ['vo2', 'respRate', 'walkingHr', 'restingHr'];
  const rows = readVitals(t).filter((r) => keys.includes(r.vital.key));
  const AGO = [
    { days: 30, label: '30 days' },
    { days: 90, label: '90 days' },
    { days: 365 - 7, label: 'A year' }
  ];
  return (
    <Card title="How you’re changing" icon={Calendar03Icon} aside={<span className="text-[13px] text-muted">This week against…</span>}>
      <div className="grid grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] gap-x-3 gap-y-3 text-[13px]">
        <span />
        {AGO.map((a) => (
          <span key={a.label} className="text-right text-[12px] font-medium text-muted">
            {a.label}
          </span>
        ))}
        {rows.map((r) => {
          const now = avgAt(t, r.vital.key, 0);
          return [
            <div key={r.vital.key} className="flex min-w-0 flex-col gap-1">
              <Label icon={r.vital.icon} color={r.vital.color} className="text-[13px]">
                {r.vital.short}
              </Label>
              <span className="tabular-nums">
                <span className="text-[18px] font-semibold">{num(r.value, r.vital.decimals)}</span> <span className="text-muted">{r.vital.unit}</span>
              </span>
            </div>,
            ...AGO.map((a) => {
              const then = avgAt(t, r.vital.key, a.days);
              if (now == null || then == null) return <span key={a.label} className="self-center text-right text-muted">–</span>;
              const diff = now - then;
              const small = Math.abs(diff) < (r.vital.decimals ? 0.2 : 1);
              const good = r.vital.better == null || small ? null : (diff > 0) === r.vital.better;
              return (
                <span key={`${r.vital.key}${a.label}`} className="flex items-center justify-end gap-1 self-center font-semibold tabular-nums" style={{ color: good == null ? 'var(--muted)' : good ? 'var(--success)' : 'var(--warning)' }}>
                  {small ? null : <HugeiconsIcon icon={diff > 0 ? ArrowUp01Icon : ArrowDown01Icon} size={13} />}
                  {small ? 'Same' : `${diff > 0 ? '+' : ''}${num(diff, r.vital.decimals)}`}
                </span>
              );
            })
          ];
        })}
      </div>
      <p className="text-[12px] text-muted">Weekly averages, so one odd day doesn’t swing it. Green is the better way for that measure.</p>
    </Card>
  );
}

/** C · VO₂ max large with its months as bars, breathing as a range track under it. */
export function FitnessYear({ t }: { t: HealthToday }) {
  if (!hasWatch(t)) return <Card title="Cardio fitness" icon={WorkoutRunIcon}><Missing icon={LungsIcon}>{NO_WATCH}</Missing></Card>;
  const year = slotsOf(t, 'vo2', 'year');
  const known = year.map((s) => s.value).filter((v): v is number => v != null);
  const floor = known.length ? Math.floor(Math.min(...known) - 1) : 0;
  const resp = readVitals(t).find((r) => r.vital.key === 'respRate');
  const vo2 = VITALS.find((v) => v.key === 'vo2')!;
  return (
    <Card title="Cardio fitness" icon={WorkoutRunIcon} aside={<span className="text-[13px] text-muted">Last 12 months</span>}>
      <Big icon={vo2.icon} color={vo2.color} label="VO₂ max" value={t.vo2} unit={VO2_UNIT} digits={1} />
      {/* Bars start just under the year's lowest month, so a change of one or two reads. */}
      <BarChart data={year.map((s) => ({ label: s.label, value: s.value != null ? s.value - floor : 0 }))} height={150} accentColor={HEALTH_COLOR.fitness} formatValue={(v) => `${num(v + floor, 1)} ${VO2_UNIT}`} ariaLabel="VO₂ max by month" />
      {resp ? (
        <div className="flex flex-col gap-2 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] px-3 py-3">
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <Label icon={LungsIcon} color={HEALTH_COLOR.resp}>
              Breathing rate
            </Label>
            <span className="tabular-nums">
              <span className="font-semibold">{num(resp.value, 1)}</span> <span className="text-muted">br/min · {usualWord(resp).toLowerCase()}</span>
            </span>
          </div>
          <RangeTrack r={resp} />
        </div>
      ) : null}
    </Card>
  );
}
