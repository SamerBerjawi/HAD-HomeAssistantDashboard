/**
 * Health studio batch 3 · Heart rate variability (docs/pro-ui/HEALTH.md), against your usual range from the last
 * 30 days (`lib/health/scores.ts`): A the 30 days over the usual band (Apple Health), B the week as bars coloured
 * by where each day sat (Whoop), C a sentence on today with the range track and what tends to move HRV (Oura).
 */
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUp01Icon, Calendar03Icon, InformationCircleIcon, Pulse01Icon } from '@hugeicons/core-free-icons';
import type { HealthToday } from '../../../lib/health/model';
import { allDays } from '../../../lib/health/periods';
import { baselineOf, usualOf } from '../../../lib/health/scores';
import { Card } from '../../system/systemKit';
import { HEALTH_COLOR, Label, Missing, num, RangeTrack, readVitals, TONE_OF, TrendBand, usualWord } from '../healthKit';

const NO_WATCH = 'Heart rate variability needs an Apple Watch.';
const short = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString([], { day: 'numeric', month: 'short' });

function Today({ t }: { t: HealthToday }) {
  const r = readVitals(t).find((v) => v.vital.key === 'hrv');
  if (!r) return null;
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col">
        <Label icon={Pulse01Icon} color={HEALTH_COLOR.hrv} className="text-[12px]">
          Today
        </Label>
        <span className="text-[34px] font-semibold leading-none tabular-nums">
          {num(r.value)} <span className="text-[15px] font-medium text-muted">ms</span>
        </span>
      </div>
      <span className="flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: TONE_OF[r.tone] }}>
        {r.usual === 'above' ? <HugeiconsIcon icon={ArrowUp01Icon} size={14} /> : r.usual === 'below' ? <HugeiconsIcon icon={ArrowDown01Icon} size={14} /> : <HugeiconsIcon icon={Pulse01Icon} size={14} />}
        {usualWord(r)}
      </span>
    </div>
  );
}

/** A · the last 30 days as a line over your usual band. */
export function HrvBand({ t }: { t: HealthToday }) {
  if (t.hrv == null) return <Card title="Heart rate variability" icon={Pulse01Icon}><Missing icon={Pulse01Icon}>{NO_WATCH}</Missing></Card>;
  const days = allDays(t).slice(-31);
  const b = baselineOf(t.days, 'hrv');
  return (
    <Card title="Heart rate variability" icon={Pulse01Icon} aside={<span className="text-[13px] text-muted">Last 30 days</span>}>
      <Today t={t} />
      <TrendBand values={days.map((d) => d.hrv)} band={b} color={HEALTH_COLOR.hrv} first={short(days[0].date)} last="Today" format={(v) => `${num(v)} ms`} label="Heart rate variability, last 30 days" />
      <p className="flex items-start gap-1.5 text-[12px] text-muted">
        <HugeiconsIcon icon={InformationCircleIcon} size={13} className="mt-px shrink-0" />
        Higher than your usual usually means you’re well rested. It’s personal: compare it with your own range, not other people’s.
      </p>
    </Card>
  );
}

/** B · this week as bars, each coloured by whether it was above, in or below your usual range. */
export function HrvWeek({ t }: { t: HealthToday }) {
  const b = baselineOf(t.days, 'hrv');
  if (t.hrv == null || !b) return <Card title="This week’s HRV" icon={Calendar03Icon}><Missing icon={Pulse01Icon}>{NO_WATCH}</Missing></Card>;
  const days = allDays(t).slice(-7);
  const top = Math.max(b.high, ...days.map((d) => d.hrv ?? 0)) * 1.15;
  const color = { above: 'var(--success)', usual: HEALTH_COLOR.hrv, below: 'var(--warning)' } as const;
  return (
    <Card title="This week’s HRV" icon={Calendar03Icon} aside={<span className="text-[13px] text-muted">Usual {num(b.low)}–{num(b.high)} ms</span>}>
      <Today t={t} />
      <div className="relative grid h-[170px] grid-cols-7 items-end gap-2">
        <span className="absolute inset-x-0 rounded-md" style={{ bottom: `${(b.low / top) * 100}%`, height: `${((b.high - b.low) / top) * 100}%`, background: `color-mix(in oklab, ${HEALTH_COLOR.hrv} 14%, transparent)` }} />
        {days.map((d, i) => {
          const u = d.hrv != null ? usualOf(d.hrv, b) : null;
          return (
            <div key={d.date} className="relative flex h-full flex-col items-center justify-end gap-1">
              {d.hrv != null ? <span className="text-[11px] font-semibold tabular-nums">{num(d.hrv)}</span> : null}
              <span className="w-full max-w-[40px] rounded-t-lg rounded-b-sm" style={{ height: `${((d.hrv ?? 0) / top) * 100}%`, background: u ? color[u] : 'transparent' }} title={i === days.length - 1 ? 'Today' : short(d.date)} />
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-7 gap-2 text-center text-[11px] text-muted">
        {days.map((d, i) => (
          <span key={d.date}>{i === days.length - 1 ? 'Today' : new Date(`${d.date}T12:00`).toLocaleDateString([], { weekday: 'short' })}</span>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-[12px] text-muted">
        {(['above', 'usual', 'below'] as const).map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: color[k] }} />
            {k === 'above' ? 'Above usual' : k === 'usual' ? 'Usual' : 'Below usual'}
          </span>
        ))}
      </div>
    </Card>
  );
}

/** C · today in a sentence, its place in your range, and what tends to lower or raise HRV. */
export function HrvNote({ t }: { t: HealthToday }) {
  const r = readVitals(t).find((v) => v.vital.key === 'hrv');
  if (!r) return <Card title="Heart rate variability" icon={Pulse01Icon}><Missing icon={Pulse01Icon}>{NO_WATCH}</Missing></Card>;
  const b = r.base;
  const sentence = !b
    ? `Your HRV is ${num(r.value)} ms. HAD needs a week of readings to learn your usual range.`
    : r.usual === 'usual'
      ? `Your HRV is ${num(r.value)} ms, inside your usual ${num(b.low)}–${num(b.high)} ms.`
      : `Your HRV is ${num(r.value)} ms, ${r.usual === 'above' ? 'above' : 'below'} your usual ${num(b.low)}–${num(b.high)} ms.`;
  const hint = r.usual === 'below' ? 'A short night, a hard day, alcohol or a cold often lower it for a day or two.' : r.usual === 'above' ? 'Good sleep and an easier day often lift it.' : 'Steady days keep it in range.';
  return (
    <Card title="Heart rate variability" icon={Pulse01Icon}>
      <p className="text-[20px] font-semibold leading-snug">{sentence}</p>
      <RangeTrack r={r} />
      <div className="flex justify-between text-[11px] tabular-nums text-muted">
        <span>{b ? `${num(Math.min(b.min, r.value))} ms` : ''}</span>
        <span>{b ? `${num(Math.max(b.max, r.value))} ms` : ''}</span>
      </div>
      <p className="flex items-start gap-1.5 text-[13px] text-muted">
        <HugeiconsIcon icon={InformationCircleIcon} size={14} className="mt-px shrink-0" />
        {hint}
      </p>
    </Card>
  );
}
