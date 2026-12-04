/**
 * Health studio batch 1 · Your scores (docs/pro-ui/HEALTH.md). HAD's own Activity, Readiness and Load
 * (`lib/health/scores.ts`, owner 2026-11-29), each with how it was worked out:
 * A three dials (Whoop), B a score with its contributors (Oura), C the scores over the week (Garmin).
 */
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Activity01Icon, DashboardSpeed01Icon, FavouriteIcon, InformationCircleIcon, SparklesIcon } from '@hugeicons/core-free-icons';
import type { HealthToday } from '../../../lib/health/model';
import { pastScores, scoresOf, type Score, type Scores } from '../../../lib/health/scores';
import { Card } from '../../system/systemKit';
import { spanOf } from '../../../ui/BandDial';
import { ArcGauge, solidZone, type GaugeZone } from '../../../ui/bklit/GaugeChart';
import { LineChart } from '../../../ui/bklit/LineChart';
import { HEALTH_COLOR, Label, Missing, num } from '../healthKit';

interface Kind {
  key: keyof Scores;
  label: string;
  icon: IconSvgElement;
  color: (s: Score) => string;
  zones: GaugeZone[];
  missing: string;
}
const READY_ZONES: GaugeZone[] = [
  { from: 0, to: 60, color: 'var(--warning)' },
  { from: 60, to: 100, color: 'var(--success)' }
];
const KINDS: Kind[] = [
  { key: 'readiness', label: 'Readiness', icon: FavouriteIcon, color: (s) => (s.value >= 60 ? 'var(--success)' : 'var(--warning)'), zones: READY_ZONES, missing: 'Readiness needs an Apple Watch and a week of heart readings.' },
  { key: 'activity', label: 'Activity', icon: Activity01Icon, color: () => HEALTH_COLOR.exercise, zones: solidZone(HEALTH_COLOR.exercise), missing: 'No activity yet today.' },
  { key: 'load', label: 'Load', icon: DashboardSpeed01Icon, color: () => HEALTH_COLOR.load, zones: solidZone(HEALTH_COLOR.load), missing: 'Load needs active energy from an Apple Watch and a week of it.' }
];

function How({ s }: { s: Score }) {
  return (
    <p className="flex items-start gap-1.5 text-[12px] leading-snug text-muted">
      <HugeiconsIcon icon={InformationCircleIcon} size={13} className="mt-px shrink-0" />
      <span>{s.how}</span>
    </p>
  );
}
const Note = () => (
  <p className="flex items-center gap-1.5 text-[12px] text-muted">
    <HugeiconsIcon icon={SparklesIcon} size={13} />
    HAD’s own scores from your iPhone’s readings, not a medical measure.
  </p>
);

/** A · three dials side by side, the word under each, how each is worked out below. */
export function ScoreDials({ t }: { t: HealthToday }) {
  const s = scoresOf(t);
  const past = pastScores(t, 30);
  return (
    <Card title="Your scores" icon={SparklesIcon}>
      <div className="grid grid-cols-3 gap-2 @[700px]:gap-6">
        {KINDS.map((k) => {
          const v = s[k.key];
          return v ? (
            <div key={k.key} className="flex min-w-0 flex-col items-center gap-1">
              <ArcGauge value={v.value} centerText={String(v.value)} label={k.label} icon={k.icon} zones={k.zones} range={spanOf([...past.map((d) => d[k.key]), v.value])} compact />
              <span className="text-[13px] font-semibold" style={{ color: k.color(v) }}>
                {v.word}
              </span>
            </div>
          ) : (
            <div key={k.key} className="flex min-w-0 flex-col items-center gap-2 pt-4 text-center">
              <Label icon={k.icon}>{k.label}</Label>
              <span className="text-[24px] font-semibold text-muted">–</span>
            </div>
          );
        })}
      </div>
      <div className="grid gap-2 @[700px]:grid-cols-3 @[700px]:gap-6">
        {KINDS.map((k) => {
          const v = s[k.key];
          return v ? <How key={k.key} s={v} /> : <Missing key={k.key} icon={k.icon}>{k.missing}</Missing>;
        })}
      </div>
      <Note />
    </Card>
  );
}

/** B · a card per score: its word with the dial in the top right corner (A's), then what made it, each against your usual. */
export function ScoreContributors({ t }: { t: HealthToday }) {
  const s = scoresOf(t);
  // The dial's fill: the lowest to highest score of the last 30 days and today.
  const past = pastScores(t, 30);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 @[900px]:grid-cols-3">
        {KINDS.map((k) => {
          const v = s[k.key];
          return (
            <Card key={k.key} title={v ? undefined : k.label} icon={k.icon}>
              {v ? (
                <>
                  {/* Owner, 2026-11-29: B with A's dial in the card's top right corner. */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1.5 pt-1">
                      <span className="flex items-center gap-2 text-[15px] font-semibold">
                        <HugeiconsIcon icon={k.icon} size={16} className="shrink-0 opacity-70" />
                        {k.label}
                      </span>
                      <span className="text-[22px] font-semibold leading-tight" style={{ color: k.color(v) }}>
                        {v.word}
                      </span>
                    </div>
                    <div className="w-[124px] shrink-0">
                      <ArcGauge value={v.value} centerText={String(v.value)} label={k.label} icon={k.icon} zones={k.zones} range={spanOf([...past.map((d) => d[k.key]), v.value])} compact />
                    </div>
                  </div>
                  <ul className="flex flex-col gap-3">
                    {v.contributors.map((c) => (
                      <li key={c.key} className="flex flex-col gap-1">
                        <div className="flex items-baseline justify-between gap-2 text-[13px]">
                          <span className="truncate font-medium">{c.label}</span>
                          <span className="shrink-0 tabular-nums">
                            <span className="font-semibold">{num(c.value, c.unit === 'br/min' ? 1 : 0)}</span> <span className="text-muted">{c.unit}</span>
                          </span>
                        </div>
                        <span className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
                          <span className="block h-full rounded-full" style={{ width: `${c.part}%`, background: k.color(v) }} />
                        </span>
                        <span className="text-[12px] text-muted">
                          {c.goal != null ? `Goal ${num(c.goal)} ${c.unit}` : c.baseline ? `Usual ${num(c.baseline.low, c.unit === 'br/min' ? 1 : 0)}–${num(c.baseline.high, c.unit === 'br/min' ? 1 : 0)} ${c.unit}` : 'Building your usual'}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <How s={v} />
                </>
              ) : (
                <Missing icon={k.icon}>{k.missing}</Missing>
              )}
            </Card>
          );
        })}
      </div>
      <Note />
    </div>
  );
}

/** C · today's three scores as chips over a chart of the last week. */
export function ScoreWeek({ t }: { t: HealthToday }) {
  const s = scoresOf(t);
  const past = pastScores(t, 6);
  const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString([], { weekday: 'short' });
  const data = [...past.map((p) => ({ label: day(p.date), values: { readiness: p.readiness, activity: p.activity, load: p.load } })), { label: 'Today', values: { readiness: s.readiness?.value ?? null, activity: s.activity?.value ?? null, load: s.load?.value ?? null } }];
  const shown = KINDS.filter((k) => data.some((d) => d.values[k.key] != null));
  return (
    <Card title="Your scores" icon={SparklesIcon} aside={<span className="text-[13px] text-muted">This week</span>}>
      <div className="grid grid-cols-3 gap-2">
        {KINDS.map((k) => {
          const v = s[k.key];
          return (
            <div key={k.key} className="flex min-w-0 flex-col gap-0.5 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] px-3 py-2.5">
              <Label icon={k.icon} className="text-[12px]">
                {k.label}
              </Label>
              <span className="text-[26px] font-semibold leading-tight tabular-nums" style={v ? { color: k.color(v) } : undefined}>
                {v ? v.value : '–'}
              </span>
              <span className="truncate text-[12px] font-medium text-muted">{v ? v.word : 'Not enough data'}</span>
            </div>
          );
        })}
      </div>
      {shown.length ? (
        <LineChart
          data={data}
          series={shown.map((k) => ({ key: k.key, label: k.label, color: k.key === 'readiness' ? 'var(--success)' : k.key === 'activity' ? HEALTH_COLOR.exercise : HEALTH_COLOR.load }))}
          height={180}
          formatValue={(v) => v.toFixed(0)}
          ariaLabel="Readiness, activity and load over the last week"
        />
      ) : null}
      <Note />
    </Card>
  );
}
