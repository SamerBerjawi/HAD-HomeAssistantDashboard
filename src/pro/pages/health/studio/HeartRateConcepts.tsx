/**
 * Health studio batch 3 · Heart rate (docs/pro-ui/HEALTH.md), from today's heart rate readings (the sensor's
 * history) and the resting and walking averages: A the day as hourly ranges (Apple Health), B time in each
 * heart rate band (Whoop, Garmin), C the latest reading over 30 days of resting and walking heart rate.
 */
import { HugeiconsIcon } from '@hugeicons/react';
import { ChartColumnIcon, Clock01Icon, FavouriteIcon, Pulse01Icon, WalkingIcon } from '@hugeicons/core-free-icons';
import type { HealthToday, HeartReading } from '../../../lib/health/model';
import { allDays } from '../../../lib/health/periods';
import { Card } from '../../system/systemKit';
import { LineChart } from '../../../ui/bklit/LineChart';
import { HEALTH_COLOR, Label, Missing, num } from '../healthKit';

const NO_WATCH = 'Heart rate needs an Apple Watch.';
const hhmm = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const latest = (t: HealthToday): HeartReading | null => t.heartReadings[t.heartReadings.length - 1] ?? null;

/** Latest reading, today's range and the resting / walking averages, as chips. */
function Summary({ t }: { t: HealthToday }) {
  const r = latest(t);
  const bpm = t.heartReadings.map((x) => x.bpm);
  const items = [
    bpm.length ? { icon: ChartColumnIcon, label: 'Range today', value: `${Math.min(...bpm)}–${Math.max(...bpm)}` } : null,
    t.restingHr != null ? { icon: FavouriteIcon, label: 'Resting', value: String(t.restingHr) } : null,
    t.walkingHr != null ? { icon: WalkingIcon, label: 'Walking', value: String(t.walkingHr) } : null
  ].filter((x) => x != null);
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col">
        <Label icon={Pulse01Icon} color={HEALTH_COLOR.heart} className="text-[12px]">
          Latest{r ? ` · ${hhmm(r.at)}` : ''}
        </Label>
        <span className="text-[34px] font-semibold leading-none tabular-nums">
          {t.heartRate ?? r?.bpm ?? '–'} <span className="text-[15px] font-medium text-muted">bpm</span>
        </span>
      </div>
      <div className="flex gap-5">
        {items.map((x) => (
          <div key={x.label} className="flex flex-col">
            <Label icon={x.icon} className="text-[12px]">
              {x.label}
            </Label>
            <span className="text-[18px] font-semibold tabular-nums">
              {x.value} <span className="text-[12px] font-medium text-muted">bpm</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A · each hour of today as its lowest to highest reading, the resting heart rate as a dashed line. */
export function HeartDay({ t }: { t: HealthToday }) {
  if (!t.heartReadings.length) return <Card title="Heart rate" icon={Pulse01Icon}><Missing icon={Pulse01Icon}>{NO_WATCH}</Missing></Card>;
  const hours = Array.from({ length: 24 }, (_, h) => {
    const xs = t.heartReadings.filter((r) => new Date(r.at).getHours() === h).map((r) => r.bpm);
    return xs.length ? { h, lo: Math.min(...xs), hi: Math.max(...xs) } : null;
  });
  const top = Math.max(160, ...t.heartReadings.map((r) => r.bpm + 10));
  const bottom = 40;
  const y = (v: number) => (1 - (v - bottom) / (top - bottom)) * 100;
  return (
    <Card title="Heart rate" icon={Pulse01Icon} aside={<span className="text-[13px] text-muted">Today</span>}>
      <Summary t={t} />
      <div className="flex gap-2">
        <div className="relative h-[180px] w-7 shrink-0 text-[11px] text-muted">
          {[bottom, 100, top].map((v) => (
            <span key={v} className="absolute right-0 -translate-y-1/2 tabular-nums" style={{ top: `${y(v)}%` }}>
              {Math.round(v)}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="relative h-[180px]" role="img" aria-label={`Heart rate today, ${hours.filter((x) => x).length} hours of readings`}>
            {t.restingHr != null ? <span className="absolute inset-x-0 border-t border-dashed opacity-40" style={{ top: `${y(t.restingHr)}%`, borderColor: HEALTH_COLOR.heart }} /> : null}
            <div className="absolute inset-0 grid grid-cols-24 gap-[3px]" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
              {hours.map((x, h) => (
                <div key={h} className="relative">
                  {x ? <span title={`${String(h).padStart(2, '0')}:00 · ${x.lo}–${x.hi} bpm`} className="absolute inset-x-[15%] rounded-full" style={{ top: `${y(x.hi)}%`, bottom: `${100 - y(x.lo)}%`, minHeight: 6, background: HEALTH_COLOR.heart }} /> : null}
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-between text-[11px] text-muted">
            {['00', '06', '12', '18', '24'].map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>
        </div>
      </div>
      {t.restingHr != null ? <p className="text-[12px] text-muted">Dashed line: your resting heart rate.</p> : null}
    </Card>
  );
}

const BANDS = [
  { id: 'low', label: 'Low', note: 'under 60', test: (b: number) => b < 60, color: 'color-mix(in oklab, var(--foreground) 22%, transparent)' },
  { id: 'everyday', label: 'Everyday', note: '60–99', test: (b: number) => b >= 60 && b < 100, color: HEALTH_COLOR.steps },
  { id: 'raised', label: 'Raised', note: '100–139', test: (b: number) => b >= 100 && b < 140, color: HEALTH_COLOR.exercise },
  { id: 'high', label: 'High', note: '140 and over', test: (b: number) => b >= 140, color: HEALTH_COLOR.heart }
];
const duration = (ms: number) => {
  const m = Math.round(ms / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
};

/** B · how long today was spent in each heart rate band, as one bar and a row per band. */
export function HeartBands({ t }: { t: HealthToday }) {
  const rs = t.heartReadings;
  if (!rs.length) return <Card title="Time in each band" icon={Clock01Icon}><Missing icon={Pulse01Icon}>{NO_WATCH}</Missing></Card>;
  // Each reading stands for the time until the next one, at most 15 minutes (the Watch reads less often at rest).
  const span = (i: number) => Math.min((rs[i + 1]?.at ?? t.now) - rs[i].at, 15 * 60_000);
  const sums = BANDS.map((b) => ({ ...b, ms: rs.reduce((a, r, i) => a + (b.test(r.bpm) ? span(i) : 0), 0) }));
  const total = sums.reduce((a, b) => a + b.ms, 0) || 1;
  return (
    <Card title="Time in each band" icon={Clock01Icon} aside={<span className="text-[13px] text-muted">Today</span>}>
      <Summary t={t} />
      <div className="flex h-4 overflow-hidden rounded-full" role="img" aria-label={sums.map((b) => `${b.label} ${duration(b.ms)}`).join(', ')}>
        {sums.map((b) => (b.ms ? <span key={b.id} style={{ width: `${(b.ms / total) * 100}%`, background: b.color }} /> : null))}
      </div>
      <ul className="grid gap-2 @[560px]:grid-cols-2 @[900px]:grid-cols-4">
        {sums.map((b) => (
          <li key={b.id} className="flex items-center justify-between gap-3 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] px-3 py-2.5 text-[13px]">
            <span className="flex min-w-0 items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: b.color }} />
              <HugeiconsIcon icon={Pulse01Icon} size={14} className="shrink-0 opacity-70" />
              <span className="font-medium">{b.label}</span>
              <span className="truncate text-muted">{b.note}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">{duration(b.ms)}</span>
          </li>
        ))}
      </ul>
      <p className="text-[12px] text-muted">Fixed bands in beats per minute; HAD doesn’t know your age, so it doesn’t guess your maximum.</p>
    </Card>
  );
}

/** C · the latest reading large, with resting and walking heart rate over the last 30 days. */
export function HeartTrend({ t }: { t: HealthToday }) {
  const days = allDays(t).slice(-30);
  if (!days.some((d) => d.restingHr != null || d.walkingHr != null)) return <Card title="Heart rate" icon={Pulse01Icon}><Missing icon={Pulse01Icon}>{NO_WATCH}</Missing></Card>;
  return (
    <Card title="Heart rate" icon={Pulse01Icon} aside={<span className="text-[13px] text-muted">Last 30 days</span>}>
      <Summary t={t} />
      <LineChart
        data={days.map((d) => ({ label: new Date(`${d.date}T12:00`).toLocaleDateString([], { day: 'numeric', month: 'short' }), values: { resting: d.restingHr, walking: d.walkingHr } }))}
        series={[
          { key: 'walking', label: 'Walking', color: HEALTH_COLOR.move },
          { key: 'resting', label: 'Resting', color: HEALTH_COLOR.heart }
        ]}
        height={180}
        fit
        formatValue={(v) => `${num(v)} bpm`}
        ariaLabel="Resting and walking heart rate, last 30 days"
      />
    </Card>
  );
}
