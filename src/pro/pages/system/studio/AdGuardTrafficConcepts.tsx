/**
 * AdGuard Home, batch 5 of the System & Network studio: "Overview" and "DNS traffic", three
 * concepts each. Overview: the protection switch (asked first when turning it off), queries,
 * blocked and their share, filter rules, how fast AdGuard answers, and its version with any update
 * Home Assistant knows of. Traffic: the recorder's history of the sensors. AdGuard's numbers are
 * rolling totals over its statistics window (24 hours unless changed), so each point is "the last
 * day, as of then", not the queries in that hour.
 */
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Baby01Icon, Database01Icon, FilterIcon, GlobalIcon, PackageIcon, Shield01Icon, ShieldBlockchainIcon, Timer01Icon } from '@hugeicons/core-free-icons';
import type { AdGuardTimeseriesPoint } from '@/types/network';
import { cn } from '@/lib/utils';
import { AreaChart } from '../../../ui/bklit/AreaChart';
import { LineChart } from '../../../ui/bklit/LineChart';
import { spanOf } from '../../../ui/BandDial';
import { Card, Fact, Legend, NoHistory, StatusChip, TONE_COLOR, ToggleRow, UsageGauge, type Tone } from '../systemKit';
import { count, useAdGuardToggle } from './netKit';
import type { AdGuardView } from './netSamples';

type P = { a: AdGuardView };

const speedTone = (v: number): Tone => (v < 50 ? 'success' : v < 150 ? 'warning' : 'danger');
const speedWord = (v: number) => (v < 50 ? 'Fast' : v < 150 ? 'Slow' : 'Very slow');
const pct = (v: number | null) => (v == null ? '—' : `${v.toFixed(1)}%`);
/** Hours for a day of history, dates for longer. */
function slots(h: AdGuardTimeseriesPoint[]) {
  const long = h.length > 1 && +h[h.length - 1].date - +h[0].date > 2 * 86400_000;
  return h.map((p) => (long ? p.date.toLocaleDateString([], { day: 'numeric', month: 'short' }) : p.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })));
}

function status(v: AdGuardView['a']) {
  const on = v.protection?.on ?? true;
  return { on, tone: (on ? 'success' : 'danger') as Tone, words: on ? 'Protecting' : 'Protection off', sub: on ? 'Filtering DNS for the whole network' : 'Every request goes through unfiltered' };
}

function Version({ a }: { a: AdGuardView['a'] }) {
  if (!a.version && !a.latest) return null;
  return (
    <span className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
      <HugeiconsIcon icon={PackageIcon} size={14} />
      {a.version ? `AdGuard Home ${a.version}` : 'AdGuard Home'}
      {a.latest ? <StatusChip tone="warning">{`${a.latest} available in Home Assistant`}</StatusChip> : null}
    </span>
  );
}

function headline(a: AdGuardView['a']) {
  return [
    a.total != null && <Fact key="q" icon={GlobalIcon} label="Queries, last 24 h" value={count(a.total)} />,
    a.blocked != null && <Fact key="b" icon={FilterIcon} label="Blocked" value={count(a.blocked)} sub={a.ratio != null ? `${pct(a.ratio)} of queries` : undefined} />,
    a.rules != null && <Fact key="r" icon={Database01Icon} label="Filter rules" value={count(a.rules)} />,
    a.speed != null && <Fact key="s" icon={Timer01Icon} label="Answer time" value={`${a.speed.toFixed(1)} ${a.speedUnit}`} sub={speedWord(a.speed)} />
  ].filter(Boolean);
}

/** A · Shield: the protection switch as the headline, the four numbers as tiles. */
export function OverviewShield({ a: v }: P) {
  const { a } = v;
  const st = status(a);
  const { toggle, dialog } = useAdGuardToggle(v);
  const facts = headline(a);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-[20px]" style={{ background: `color-mix(in oklab, ${TONE_COLOR[st.tone]} 18%, transparent)`, color: TONE_COLOR[st.tone] }}>
          <HugeiconsIcon icon={Shield01Icon} size={28} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[22px] font-semibold leading-tight">{st.words}</div>
          <div className="text-[14px] text-muted">{st.sub}</div>
        </div>
        <StatusChip tone={st.tone}>{st.on ? 'On' : 'Off'}</StatusChip>
      </div>
      {a.protection ? <ToggleRow icon={Shield01Icon} label="AdGuard protection" sub="Master switch: off bypasses every filter below" on={st.on} onChange={(x) => toggle(a.protection!, x)} /> : null}
      {facts.length ? <div className="grid grid-cols-2 gap-3 @[900px]:grid-cols-4">{facts}</div> : null}
      <Version a={a} />
      {dialog}
    </Card>
  );
}

/** B · Status line: one line for how it is, the numbers inline, the switch at the end. */
export function OverviewLine({ a: v }: P) {
  const { a } = v;
  const st = status(a);
  const { toggle, dialog } = useAdGuardToggle(v);
  const bits: [IconSvgElement, string][] = [
    ...(a.total != null ? [[GlobalIcon, `${count(a.total)} queries`] as [IconSvgElement, string]] : []),
    ...(a.ratio != null ? [[FilterIcon, `${pct(a.ratio)} blocked`] as [IconSvgElement, string]] : []),
    ...(a.rules != null ? [[Database01Icon, `${count(a.rules)} rules`] as [IconSvgElement, string]] : []),
    ...(a.speed != null ? [[Timer01Icon, `${a.speed.toFixed(1)} ${a.speedUnit}`] as [IconSvgElement, string]] : [])
  ];
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="relative flex size-3 shrink-0">
          {st.on ? <span className="absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:animate-none" style={{ background: TONE_COLOR[st.tone] }} /> : null}
          <span className="relative size-3 rounded-full" style={{ background: TONE_COLOR[st.tone] }} />
        </span>
        <span className="text-[17px] font-semibold">{st.words}</span>
        {bits.map(([icon, text]) => (
          <span key={text} className="flex items-center gap-1.5 text-[14px] text-muted tabular-nums">
            <HugeiconsIcon icon={icon} size={14} />
            {text}
          </span>
        ))}
        {a.protection ? (
          <div className="ml-auto w-full max-w-[260px]">
            <ToggleRow icon={Shield01Icon} label="Protection" on={st.on} onChange={(x) => toggle(a.protection!, x)} />
          </div>
        ) : null}
      </div>
      <Version a={a} />
      {dialog}
    </Card>
  );
}

/** C · Gauge: the share blocked as the standard dial, the switch and the numbers beside it. */
export function OverviewGauge({ a: v }: P) {
  const { a } = v;
  const st = status(a);
  const { toggle, dialog } = useAdGuardToggle(v);
  const allowed = a.total != null && a.blocked != null ? a.total - a.blocked : null;
  return (
    <Card title="AdGuard Home" icon={Shield01Icon} aside={<StatusChip tone={st.tone}>{st.words}</StatusChip>}>
      <div className="grid items-center gap-4 @[640px]:grid-cols-[220px_1fr]">
        {a.ratio != null ? (
          <div className="mx-auto w-full max-w-[220px]">
            {/* The fill is the lowest to highest block share over the history window. */}
            <UsageGauge value={a.ratio} text={pct(a.ratio)} label="blocked" icon={FilterIcon} warn={40} bad={70} range={spanOf(v.history.map((p) => (p.totalQueries ? (p.blockedQueries / p.totalQueries) * 100 : null)))} />
          </div>
        ) : null}
        <div className="flex min-w-0 flex-col gap-2">
          {a.protection ? <ToggleRow icon={Shield01Icon} label="Protection" sub={st.sub} on={st.on} onChange={(x) => toggle(a.protection!, x)} /> : null}
          <div className="grid grid-cols-3 gap-3">
            <Fact icon={GlobalIcon} label="Queries" value={count(a.total)} />
            <Fact icon={Shield01Icon} label="Allowed" value={count(allowed)} />
            <Fact icon={FilterIcon} label="Blocked" value={count(a.blocked)} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
            {a.rules != null ? (
              <span className="flex items-center gap-1.5">
                <HugeiconsIcon icon={Database01Icon} size={14} />
                {count(a.rules)} filter rules
              </span>
            ) : null}
            {a.speed != null ? (
              <span className="flex items-center gap-1.5" style={{ color: TONE_COLOR[speedTone(a.speed)] }}>
                <HugeiconsIcon icon={Timer01Icon} size={14} />
                {`${a.speed.toFixed(1)} ${a.speedUnit} to answer`}
              </span>
            ) : null}
          </div>
          <Version a={a} />
        </div>
      </div>
      {dialog}
    </Card>
  );
}

const TRAFFIC: { key: keyof Omit<AdGuardTimeseriesPoint, 'date'>; label: string; now: (a: AdGuardView['a']) => number | null; icon: IconSvgElement; color: string }[] = [
  { key: 'totalQueries', label: 'DNS queries', now: (a) => a.total, icon: GlobalIcon, color: 'var(--accent)' },
  { key: 'blockedQueries', label: 'Blocked by filters', now: (a) => a.blocked, icon: FilterIcon, color: 'var(--danger)' },
  { key: 'safeBrowsingBlocked', label: 'Malware and phishing', now: (a) => a.safeBrowsing, icon: ShieldBlockchainIcon, color: 'var(--warning)' },
  { key: 'parentalBlocked', label: 'Adult sites', now: (a) => a.parental, icon: Baby01Icon, color: 'var(--warning)' }
];
const ROLLING = 'Each point is AdGuard’s count over the 24 hours before it.';

/** A · Four charts: classic's four cards, each with its number now and its chart. */
export function TrafficCards({ a: v }: P) {
  const labels = slots(v.history);
  const shown = TRAFFIC.filter((t) => t.now(v.a) != null);
  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-3 @[640px]:grid-cols-2 @[1100px]:grid-cols-4">
        {shown.map((t) => (
          <Card key={t.key} title={t.label} icon={t.icon}>
            <span className="text-[24px] font-semibold tabular-nums tracking-tight">{count(t.now(v.a))}</span>
            {v.history.length ? <AreaChart data={v.history.map((p, i) => ({ label: labels[i], value: p[t.key] }))} height={96} showValueLabels={false} accentColor={t.color} formatValue={(x) => Math.round(x).toLocaleString()} ariaLabel={`${t.label} history`} /> : <NoHistory loading={v.loading} height={96} />}
          </Card>
        ))}
      </div>
      <span className="px-1 text-[12px] text-muted">{ROLLING}</span>
    </div>
  );
}

/** B · One chart: queries and blocks on one chart, the threat counts as tiles under it. */
export function TrafficChart({ a: v }: P) {
  const labels = slots(v.history);
  const { a } = v;
  const rows = v.history.map((p, i) => ({ label: labels[i], values: { total: p.totalQueries, blocked: p.blockedQueries } }));
  return (
    <Card title="DNS traffic" icon={GlobalIcon}>
      <Legend items={[{ label: 'Queries', value: count(a.total), color: 'var(--accent)' }, { label: 'Blocked', value: count(a.blocked), color: 'var(--danger)' }]} />
      {rows.length ? <LineChart data={rows} series={[{ key: 'total', label: 'Queries', color: 'var(--accent)' }, { key: 'blocked', label: 'Blocked', color: 'var(--danger)' }]} height={200} formatValue={(x) => Math.round(x).toLocaleString()} ariaLabel="DNS queries and blocks history" /> : <NoHistory loading={v.loading} height={200} />}
      <span className="text-[12px] text-muted">{ROLLING}</span>
      <div className="grid grid-cols-2 gap-3 @[640px]:grid-cols-3">
        {a.safeBrowsing != null ? <Fact icon={ShieldBlockchainIcon} label="Malware and phishing" value={count(a.safeBrowsing)} /> : null}
        {a.parental != null ? <Fact icon={Baby01Icon} label="Adult sites" value={count(a.parental)} /> : null}
        {a.safeSearches != null ? <Fact icon={FilterIcon} label="Safe searches enforced" value={count(a.safeSearches)} /> : null}
      </div>
    </Card>
  );
}

/** C · Share: what share was blocked over time, and today's split as one bar. */
export function TrafficShare({ a: v }: P) {
  const labels = slots(v.history);
  const { a } = v;
  const rows = v.history.map((p, i) => ({ label: labels[i], values: { share: p.totalQueries ? (p.blockedQueries / p.totalQueries) * 100 : null } }));
  const share = a.ratio ?? 0;
  return (
    <Card title="Share blocked" icon={FilterIcon} aside={<span className="font-mono text-[15px] font-semibold tabular-nums">{pct(a.ratio)}</span>}>
      <div className={cn('flex h-3 w-full overflow-hidden rounded-full', 'bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]')} role="img" aria-label={`${pct(a.ratio)} of queries blocked`}>
        <span className="h-full rounded-full" style={{ width: `${Math.min(100, share)}%`, background: 'var(--danger)' }} />
      </div>
      <Legend items={[{ label: 'Allowed', value: count(a.total != null && a.blocked != null ? a.total - a.blocked : null), color: 'var(--default)' }, { label: 'Blocked', value: count(a.blocked), color: 'var(--danger)' }, ...(a.safeBrowsing != null ? [{ label: 'Malware', value: count(a.safeBrowsing), color: 'var(--warning)' }] : [])]} />
      {rows.length ? <LineChart data={rows} series={[{ key: 'share', label: 'Blocked', color: 'var(--danger)' }]} height={180} fit formatValue={(x) => `${x.toFixed(1)}%`} ariaLabel="Share of queries blocked over time" /> : <NoHistory loading={v.loading} height={180} />}
      <span className="text-[12px] text-muted">{ROLLING} A sudden drop usually means a list or protection was turned off.</span>
    </Card>
  );
}
