/**
 * Speed test, batch 6 of the System & Network studio: "Latency under load" and "Your plan", three
 * concepts each. Under load: the Ookla integration's bufferbloat grade (the extra ping while the
 * line is busy: the worse of the download and upload ping, less the idle ping) with its bands, the
 * idle, downloading and uploading pings and jitters. Its latency sensors are disabled by default,
 * so when they are missing the part says how to turn them on; the core Speedtest.net integration
 * has none. Plan: the integration's share of your plan speeds, which you set in its options.
 */
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Activity01Icon, Award01Icon, Download04Icon, InformationCircleIcon, Settings02Icon, Timer01Icon, Upload04Icon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { goodZones } from '../../../ui/bklit/GaugeChart';
import { spanOf } from '../../../ui/BandDial';
import { Card, Legend, StatusChip, TONE_COLOR, UsageGauge } from '../systemKit';
import { GRADES, gradeOf, hasBloat, mbps, ms, planSpeed, planTone, planWords } from './netKit';
import type { SpeedView } from './netSamples';

type P = { s: SpeedView };

function Hint({ icon = InformationCircleIcon, children }: { icon?: IconSvgElement; children: string }) {
  return (
    <Card>
      <span className="flex items-start gap-2 text-[14px] text-muted">
        <HugeiconsIcon icon={icon} size={16} className="mt-0.5 shrink-0" />
        {children}
      </span>
    </Card>
  );
}
const NO_BLOAT = (s: SpeedView['s']) =>
  s.run?.kind === 'update'
    ? 'The Speedtest.net integration measures ping only while idle, so latency under load isn’t available. The Ookla Speedtest integration (HACS) adds it.'
    : 'Turn on the Ookla Speedtest latency sensors in Home Assistant (Settings → Devices & services → Ookla Speedtest → entities: download ping, upload ping and jitters are disabled by default), then run a test.';

function loaded(s: SpeedView['s']) {
  return [
    { label: 'Idle', icon: Timer01Icon, ping: s.ping, max: s.pingMax, jitter: s.jitter },
    { label: 'While downloading', icon: Download04Icon, ping: s.pingDown, max: s.pingDownMax, jitter: s.jitterDown },
    { label: 'While uploading', icon: Upload04Icon, ping: s.pingUp, max: s.pingUpMax, jitter: s.jitterUp }
  ].filter((r) => r.ping != null || r.jitter != null);
}

/** A · Grade: the letter with what it means, then idle and loaded pings and jitters as rows. */
export function BloatGrade({ s: v }: P) {
  const { s } = v;
  if (!hasBloat(s)) return <Hint>{NO_BLOAT(s)}</Hint>;
  const g = gradeOf(s.grade);
  return (
    <div className="grid gap-3 @[860px]:grid-cols-[260px_1fr]">
      <Card title="Bufferbloat" icon={Award01Icon} aside={g ? <StatusChip tone={g.tone}>{g.words}</StatusChip> : null}>
        <span className="text-[64px] font-light leading-none" style={{ color: g ? TONE_COLOR[g.tone] : undefined }}>
          {s.grade || '—'}
        </span>
        <span className="text-[13px] text-muted">{s.bloat != null ? `Ping rises by ${ms(s.bloat)} while the line is busy` : 'How much ping rises while the line is busy'}</span>
      </Card>
      <Card title="Ping and jitter" icon={Timer01Icon}>
        <div className="flex flex-col">
          <div className="grid grid-cols-[1fr_70px_70px_70px] gap-2 text-[12px] text-muted">
            <span />
            <span className="text-right">Ping</span>
            <span className="text-right">Highest</span>
            <span className="text-right">Jitter</span>
          </div>
          {loaded(s).map((r) => (
            <div key={r.label} className="grid grid-cols-[1fr_70px_70px_70px] items-center gap-2 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] py-2.5 text-[14px]">
              <span className="flex min-w-0 items-center gap-2">
                <HugeiconsIcon icon={r.icon} size={15} className="shrink-0 text-muted" />
                <span className="truncate">{r.label}</span>
              </span>
              <span className="text-right font-mono font-semibold tabular-nums">{ms(r.ping)}</span>
              <span className="text-right font-mono text-muted tabular-nums">{ms(r.max)}</span>
              <span className="text-right font-mono text-muted tabular-nums">{ms(r.jitter)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/** Idle, downloading and uploading ping as bars on one scale, the highest as a whisker, the rise coloured by its band. */
function LadderRows({ s, jitter = false }: { s: SpeedView['s']; jitter?: boolean }) {
  const rows = loaded(s);
  const top = Math.max(1, ...rows.map((r) => r.max ?? r.ping ?? 0)) * 1.08;
  const idle = s.ping ?? 0;
  return (
    <div className="flex flex-col gap-3">
      {rows.map((r) => {
        const extra = (r.ping ?? 0) - idle;
        const tone = r.label === 'Idle' ? null : (GRADES.find((x) => extra <= x.upTo)?.tone ?? 'danger');
        const color = tone ? TONE_COLOR[tone] : 'var(--accent)';
        return (
          <div key={r.label} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-[13px]">
              <HugeiconsIcon icon={r.icon} size={14} className="text-muted" />
              <span className="text-muted">{r.label}</span>
              {jitter && r.jitter != null ? <span className="hidden text-[12px] text-muted @[480px]:inline">{`jitter ${ms(r.jitter)}`}</span> : null}
              <span className="ml-auto font-mono font-semibold tabular-nums">{r.ping != null ? ms(r.ping) : ''}</span>
              {r.label !== 'Idle' && r.ping != null ? <span className="w-16 text-right font-mono text-[12px] tabular-nums" style={{ color }}>{`+${Math.max(0, extra).toFixed(0)} ms`}</span> : <span className="w-16" />}
            </div>
            {r.ping != null ? (
              <div className="relative h-3 rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
                <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(r.ping / top) * 100}%`, background: color }} />
                {r.max != null ? <span className="absolute -inset-y-0.5 w-0.5 rounded-full opacity-70" style={{ left: `${(r.max / top) * 100}%`, background: color }} title={`Highest ${ms(r.max)}`} /> : null}
              </div>
            ) : null}
            {jitter && r.jitter != null ? <span className="text-[12px] text-muted @[480px]:hidden">{`Jitter ${ms(r.jitter)}`}</span> : null}
          </div>
        );
      })}
    </div>
  );
}

/** The scale A+ to F with each band's limit and a mark where your line sits. */
function BandsStrip({ s }: { s: SpeedView['s'] }) {
  const g = gradeOf(s.grade);
  const at = g ? GRADES.indexOf(g) : -1;
  // Within its band, by how far the extra ping is from the band's floor (F is open-ended).
  const lo = at > 0 ? GRADES[at - 1].upTo : 0;
  const hi = g && Number.isFinite(g.upTo) ? g.upTo : lo * 2;
  const within = s.bloat != null && at >= 0 ? Math.min(1, Math.max(0, (s.bloat - lo) / (hi - lo || 1))) : 0.5;
  const left = at >= 0 ? ((at + within) / GRADES.length) * 100 : null;
  return (
    <div className="relative min-w-0 pt-6">
      {left != null && s.bloat != null ? (
        <span className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-[13px] font-semibold tabular-nums" style={{ left: `${Math.min(92, Math.max(8, left))}%` }}>
          {`+${s.bloat.toFixed(0)} ms`}
        </span>
      ) : null}
      <div className="flex gap-1">
        {GRADES.map((x, i) => (
          <div key={x.grade} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className={cn('h-3 w-full rounded-full', i === at ? '' : 'opacity-35')} style={{ background: TONE_COLOR[x.tone] }} />
            <span className={cn('text-[13px] tabular-nums', i === at ? 'font-semibold' : 'text-muted')}>{x.grade}</span>
            <span className="hidden text-[11px] text-muted @[560px]:block">{Number.isFinite(x.upTo) ? `≤ ${x.upTo}` : '> 600'}</span>
          </div>
        ))}
      </div>
      {left != null ? <span className="absolute top-[22px] h-5 w-0.5 -translate-x-1/2 rounded-full bg-[var(--foreground)]" style={{ left: `${left}%` }} /> : null}
    </div>
  );
}

/** B · Ladder: idle, downloading and uploading ping as bars on one scale, the highest as a whisker. */
export function BloatLadder({ s: v }: P) {
  const { s } = v;
  if (!hasBloat(s)) return <Hint>{NO_BLOAT(s)}</Hint>;
  const g = gradeOf(s.grade);
  return (
    <Card title="Latency under load" icon={Activity01Icon} aside={g ? <StatusChip tone={g.tone}>{`${g.grade} · ${g.words}`}</StatusChip> : null}>
      <LadderRows s={s} />
      <Legend items={[{ label: 'Average ping', color: 'var(--accent)' }, { label: 'Line: highest ping', color: 'var(--muted)' }]} />
    </Card>
  );
}

/** C · Bands: the grade scale A+ to F with where your line sits, and the extra ping under it. */
export function BloatBands({ s: v }: P) {
  const { s } = v;
  if (!hasBloat(s)) return <Hint>{NO_BLOAT(s)}</Hint>;
  const g = gradeOf(s.grade);
  return (
    <Card title="Bufferbloat" icon={Award01Icon} aside={g ? <StatusChip tone={g.tone}>{g.words}</StatusChip> : null}>
      <BandsStrip s={s} />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
        <span>Extra ping under load, in ms.</span>
        {loaded(s)
          .filter((r) => r.label !== 'Idle')
          .map((r) => (
            <span key={r.label} className="flex items-center gap-1.5">
              <HugeiconsIcon icon={r.icon} size={13} />
              {`${r.label} ${ms(r.ping)}${r.jitter != null ? `, jitter ${ms(r.jitter)}` : ''}`}
            </span>
          ))}
      </div>
    </Card>
  );
}

/**
 * The owner's mix of A, B and C (2026-11-28): A's letter and what it means with C's scale beside it, then B's ladder
 * with A's jitters on each row.
 */
export function BloatMix({ s: v }: P) {
  const { s } = v;
  if (!hasBloat(s)) return <Hint>{NO_BLOAT(s)}</Hint>;
  const g = gradeOf(s.grade);
  return (
    <Card title="Bufferbloat" icon={Award01Icon} aside={g ? <StatusChip tone={g.tone}>{g.words}</StatusChip> : null}>
      <div className="grid items-center gap-x-6 gap-y-3 @[640px]:grid-cols-[minmax(160px,auto)_1fr]">
        <div className="flex items-center gap-3">
          <span className="text-[56px] font-light leading-none" style={{ color: g ? TONE_COLOR[g.tone] : undefined }}>
            {s.grade || '—'}
          </span>
          <span className="max-w-[160px] text-[13px] text-muted">{s.bloat != null ? `Ping rises by ${ms(s.bloat)} while the line is busy` : 'How much ping rises while the line is busy'}</span>
        </div>
        {g ? <BandsStrip s={s} /> : null}
      </div>
      <LadderRows s={s} jitter />
      <Legend items={[{ label: 'Average ping', color: 'var(--accent)' }, { label: 'Line: highest ping', color: 'var(--muted)' }]} />
    </Card>
  );
}

const NO_PLAN = (s: SpeedView['s']) =>
  s.run?.kind === 'update'
    ? 'The Speedtest.net integration doesn’t know your plan, so HAD can’t compare. The Ookla Speedtest integration (HACS) does.'
    : 'Set the speeds you pay for in the Ookla Speedtest options (Settings → Devices & services → Ookla Speedtest → Configure) and turn on its plan compliance sensors.';
function plans(s: SpeedView['s']) {
  return [
    { label: 'Download', icon: Download04Icon, x: s.download, pct: s.downloadPlan, key: 'downloadMbps' as const },
    { label: 'Upload', icon: Upload04Icon, x: s.upload, pct: s.uploadPlan, key: 'uploadMbps' as const }
  ].filter((p): p is { label: string; icon: IconSvgElement; x: number | null; pct: number; key: 'downloadMbps' | 'uploadMbps' } => p.pct != null);
}

/** The lowest and highest test in the history as a share of the plan. */
function planRange(v: SpeedView, p: ReturnType<typeof plans>[number]) {
  const plan = planSpeed(p.x, p.pct);
  return plan ? spanOf(v.history.map((h) => (h[p.key] / plan) * 100)) : null;
}

/** A · Gauges: classic's share-of-plan dial per direction. */
export function PlanGauges({ s: v }: P) {
  const { s } = v;
  const ps = plans(s);
  if (!ps.length) return <Hint icon={Settings02Icon}>{NO_PLAN(s)}</Hint>;
  return (
    <div className="grid gap-3 @[640px]:grid-cols-2">
      {ps.map((p) => (
        <Card key={p.label} title={p.label} icon={p.icon} aside={<StatusChip tone={planTone(p.pct)}>{planWords(p.pct)}</StatusChip>}>
          <div className="mx-auto w-full max-w-[220px]">
            <UsageGauge value={Math.min(100, p.pct)} text={`${p.pct.toFixed(0)}%`} label="of the plan" icon={p.icon} zones={goodZones(50, 80)} range={planRange(v, p)} />
          </div>
          <Legend items={[{ label: 'Measured', value: mbps(p.x, s.unit), color: 'var(--accent)' }, { label: 'Plan', value: mbps(planSpeed(p.x, p.pct), s.unit), color: 'var(--muted)' }]} />
        </Card>
      ))}
    </div>
  );
}

/** B · Bars: measured against the plan line, both directions in one card. */
export function PlanBars({ s: v }: P) {
  const { s } = v;
  const ps = plans(s);
  if (!ps.length) return <Hint icon={Settings02Icon}>{NO_PLAN(s)}</Hint>;
  return (
    <Card title="Your plan" icon={Settings02Icon}>
      {ps.map((p) => {
        const color = TONE_COLOR[planTone(p.pct)];
        // The plan sits at 4/5 of the track so a result above plan still fits.
        const w = Math.min(100, (p.pct / 125) * 100);
        return (
          <div key={p.label} className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[14px]">
              <HugeiconsIcon icon={p.icon} size={15} className="text-muted" />
              <span className="font-medium">{p.label}</span>
              <span className="font-mono tabular-nums">{mbps(p.x, s.unit)}</span>
              <span className="text-muted">{`of ${mbps(planSpeed(p.x, p.pct), s.unit)}`}</span>
              <span className="ml-auto font-mono font-semibold tabular-nums" style={{ color }}>{`${p.pct.toFixed(0)}%`}</span>
            </div>
            <div className="relative h-3 rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${w}%`, background: color }} />
              <span className="absolute -inset-y-1 left-[80%] w-0.5 rounded-full bg-[var(--foreground)] opacity-60" title="Plan" />
            </div>
          </div>
        );
      })}
      <Legend items={[{ label: 'Line: the speed you pay for', color: 'var(--foreground)' }]} />
    </Card>
  );
}

/** C · Sentence: the comparison said in words. */
export function PlanSentence({ s: v }: P) {
  const { s } = v;
  const ps = plans(s);
  if (!ps.length) return <Hint icon={Settings02Icon}>{NO_PLAN(s)}</Hint>;
  const worst = Math.min(...ps.map((p) => p.pct));
  return (
    <Card title="Your plan" icon={Settings02Icon} aside={<StatusChip tone={planTone(worst)}>{planWords(worst)}</StatusChip>}>
      <p className="text-[20px] font-light leading-snug">
        {ps.map((p, i) => (
          <span key={p.label}>
            {i ? ' and ' : 'You get '}
            <span className="font-semibold" style={{ color: TONE_COLOR[planTone(p.pct)] }}>{`${p.pct.toFixed(0)}%`}</span>
            {` of the ${mbps(planSpeed(p.x, p.pct), s.unit)} ${p.label.toLowerCase()} you pay for`}
          </span>
        ))}
        .
      </p>
      <span className="text-[12px] text-muted">From the last test. One slow test is common in the evening; a pattern shows in History.</span>
    </Card>
  );
}
