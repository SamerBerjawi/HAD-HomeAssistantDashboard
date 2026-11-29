/**
 * Health studio batch 1 · Vitals at a glance (docs/pro-ui/HEALTH.md): resting and walking heart rate, heart
 * rate variability, breathing rate, VO₂ max and weight, each against your own last 30 days.
 * A tiles with a 30-day sparkline (Samsung Health), B a row per vital on your usual range (Apple Health's
 * ranges), C what stands out first, in sentences (Apple Health highlights).
 */
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUp01Icon, FavouriteIcon, HeartCheckIcon, SparklesIcon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import type { HealthToday } from '../../../lib/health/model';
import { Card } from '../../system/systemKit';
import { Label, Missing, num, RangeTrack, readVitals, Sparkline, TONE_OF, usualWord, type VitalReading } from '../healthKit';

const NoVitals = () => <Missing icon={HeartCheckIcon}>Heart readings, VO₂ max and weight come from an Apple Watch or a scale saved to Apple Health.</Missing>;

function Change({ r, className }: { r: VitalReading; className?: string }) {
  if (r.change == null || r.usual === 'usual') return <span className={cn('text-[12px] font-medium text-muted', className)}>{usualWord(r)}</span>;
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-[12px] font-semibold', className)} style={{ color: TONE_OF[r.tone] }}>
      <HugeiconsIcon icon={r.change > 0 ? ArrowUp01Icon : ArrowDown01Icon} size={12} />
      {Math.abs(Math.round(r.change * 100))}% {usualWord(r).toLowerCase()}
    </span>
  );
}

/** A · a tile per vital: the value, how it compares, its last 30 days. */
export function VitalsTiles({ t }: { t: HealthToday }) {
  const rs = readVitals(t);
  return (
    <Card title="Vitals" icon={FavouriteIcon} aside={<span className="text-[13px] text-muted">Against your last 30 days</span>}>
      {rs.length ? (
        <div className="grid grid-cols-2 gap-2 @[700px]:grid-cols-3 @[1000px]:grid-cols-6">
          {rs.map((r) => (
            <div key={r.vital.key} className="flex min-w-0 flex-col gap-1 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] p-3">
              <Label icon={r.vital.icon} color={r.vital.color} className="text-[12px]">
                {r.vital.short}
              </Label>
              <span className="flex items-baseline gap-1 tabular-nums">
                <span className="text-[24px] font-semibold leading-tight">{num(r.value, r.vital.decimals)}</span>
                <span className="truncate text-[12px] text-muted">{r.vital.unit}</span>
              </span>
              <Change r={r} />
              <Sparkline values={r.series} color={r.vital.color} height={30} className="mt-1" />
            </div>
          ))}
        </div>
      ) : (
        <NoVitals />
      )}
    </Card>
  );
}

/** B · a row per vital: the value, then where it sits on your 30-day spread with the usual range marked. */
export function VitalsRanges({ t }: { t: HealthToday }) {
  const rs = readVitals(t);
  return (
    <Card title="Vitals" icon={FavouriteIcon} aside={<span className="text-[13px] text-muted">Dot: today · band: your usual</span>}>
      {rs.length ? (
        <ul className="flex flex-col divide-y divide-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
          {rs.map((r) => (
            <li key={r.vital.key} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3 @[700px]:grid-cols-[220px_130px_1fr]">
              <Label icon={r.vital.icon} color={r.vital.color} className="text-[14px] text-foreground">
                {r.vital.label}
              </Label>
              <span className="text-right tabular-nums @[700px]:text-left">
                <span className="text-[18px] font-semibold">{num(r.value, r.vital.decimals)}</span> <span className="text-[12px] text-muted">{r.vital.unit}</span>
              </span>
              <div className="col-span-2 flex flex-col gap-1 @[700px]:col-span-1">
                <RangeTrack r={r} />
                <div className="flex justify-between gap-2 text-[11px] text-muted tabular-nums">
                  <Change r={r} className="text-[11px]" />
                  {r.base ? (
                    <span>
                      usual {num(r.base.low, r.vital.decimals)}–{num(r.base.high, r.vital.decimals)}
                    </span>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <NoVitals />
      )}
    </Card>
  );
}

const sentence = (r: VitalReading) => {
  const v = `${num(r.value, r.vital.decimals)} ${r.vital.unit}`;
  if (!r.base) return `Your ${r.vital.label.toLowerCase()} is ${v}. HAD needs a week of readings to know your usual.`;
  const usual = `${num(r.base.mean, r.vital.decimals)} ${r.vital.unit}`;
  if (r.usual === 'usual') return `Your ${r.vital.label.toLowerCase()} is ${v}, close to your usual ${usual}.`;
  return `Your ${r.vital.label.toLowerCase()} is ${v}, ${r.usual === 'above' ? 'above' : 'below'} your usual ${usual}.`;
};

/** C · what changed most leads as highlights with their chart; the steady ones follow as a short list. */
export function VitalsHighlights({ t }: { t: HealthToday }) {
  const rs = readVitals(t).sort((a, b) => Math.abs(b.change ?? 0) - Math.abs(a.change ?? 0));
  const stand = rs.filter((r) => r.usual && r.usual !== 'usual').slice(0, 3);
  const rest = rs.filter((r) => !stand.includes(r));
  return (
    <Card title="Highlights" icon={SparklesIcon}>
      {!rs.length ? <NoVitals /> : null}
      {stand.length ? (
        <div className="grid gap-2 @[700px]:grid-cols-3">
          {stand.map((r) => (
            <div key={r.vital.key} className="flex min-w-0 flex-col gap-2 rounded-2xl p-3.5" style={{ background: `color-mix(in oklab, ${r.vital.color} 10%, transparent)` }}>
              <Label icon={r.vital.icon} color={r.vital.color}>
                {r.vital.label}
              </Label>
              <p className="text-[15px] leading-snug">{sentence(r)}</p>
              <Sparkline values={r.series} color={r.vital.color} height={40} />
            </div>
          ))}
        </div>
      ) : rs.length ? (
        <p className="text-[15px]">Everything is within your usual range today.</p>
      ) : null}
      {rest.length ? (
        <ul className="flex flex-wrap gap-2">
          {rest.map((r) => (
            <li key={r.vital.key} className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)] px-3 py-1.5 text-[13px]">
              <HugeiconsIcon icon={r.vital.icon} size={13} style={{ color: r.vital.color }} />
              <span className="text-muted">{r.vital.short}</span>
              <span className="font-semibold tabular-nums">
                {num(r.value, r.vital.decimals)} {r.vital.unit}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
