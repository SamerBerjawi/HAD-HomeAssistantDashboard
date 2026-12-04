/**
 * Speed test, batch 6 of the System & Network studio: "Overview" and "History", three concepts
 * each. Overview: download, upload, ping and jitter from the last test, the provider and test
 * server, when it ran, the result on speedtest.net, and Run a test (asked first: it fills the line
 * for about half a minute; the Ookla integration runs through its `run_speedtest` service, the core
 * Speedtest.net one by updating its sensor). History: the recorder's hourly statistics of the
 * sensors, so an hour without a test repeats the last result.
 */
import { useState } from 'react';
import { Button } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Activity01Icon, ArrowUpRight01Icon, Clock01Icon, DashboardSpeed01Icon, Download04Icon, GlobalIcon, Router01Icon, Timer01Icon, Upload04Icon } from '@hugeicons/core-free-icons';
import type { SpeedTestTimeseriesPoint } from '@/types/network';
import { cn } from '@/lib/utils';
import { BandDial, GOOD_HUE, spanOf } from '../../../ui/BandDial';
import { LineChart } from '../../../ui/bklit/LineChart';
import { Card, Fact, Legend, NoHistory, StatusChip, TONE_COLOR } from '../systemKit';
import { ago, gradeOf, mbps, ms, planSpeed, planTone, RunTest } from './netKit';
import type { SpeedView } from './netSamples';

type P = { s: SpeedView };

const num = (v: number | null) => (v == null ? '—' : v.toFixed(v < 100 ? 1 : 0));
function slots(h: SpeedTestTimeseriesPoint[]) {
  const long = h.length > 1 && +h[h.length - 1].date - +h[0].date > 2 * 86400_000;
  return h.map((p) => (long ? p.date.toLocaleDateString([], { day: 'numeric', month: 'short' }) : p.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })));
}

function ResultLink({ s }: P) {
  if (!s.s.resultUrl) return null;
  return (
    <Button size="sm" variant="ghost" className="gap-1.5 rounded-full" onPress={() => window.open(s.s.resultUrl, '_blank', 'noopener,noreferrer')}>
      <HugeiconsIcon icon={ArrowUpRight01Icon} size={15} />
      Result
    </Button>
  );
}
function When({ s }: P) {
  const t = s.s.lastTest;
  return (
    <span className="flex items-center gap-1.5 text-[13px] text-muted">
      <HugeiconsIcon icon={Clock01Icon} size={14} />
      {t ? `Last test ${ago(t)}` : 'When it last ran isn’t reported'}
    </span>
  );
}
function facts(s: SpeedView['s']) {
  return [
    s.ping != null && <Fact key="p" icon={Timer01Icon} label="Ping" value={ms(s.ping)} />,
    s.jitter != null && <Fact key="j" icon={Activity01Icon} label="Jitter" value={ms(s.jitter)} />,
    s.isp && <Fact key="i" icon={GlobalIcon} label="Provider" value={s.isp} />,
    s.server && <Fact key="s" icon={Router01Icon} label="Test server" value={s.server} />
  ].filter(Boolean);
}

/** A · Readouts: classic's two large numbers, the facts as tiles, the buttons on top. */
export function OverviewReadouts({ s: v }: P) {
  const { s } = v;
  const f = facts(s);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 px-1">
        <When s={v} />
        <div className="ml-auto flex items-center gap-2">
          <ResultLink s={v} />
          <RunTest s={v} />
        </div>
      </div>
      <div className="grid gap-3 @[640px]:grid-cols-2">
        {[
          { label: 'Download', x: s.download, icon: Download04Icon, color: 'var(--accent)' },
          { label: 'Upload', x: s.upload, icon: Upload04Icon, color: 'var(--warning)' }
        ].map((x) => (
          <Card key={x.label} title={x.label} icon={x.icon}>
            <span className="text-[40px] font-light leading-none tracking-tight tabular-nums" style={{ color: x.color }}>
              {num(x.x)}
              <span className="ml-1.5 text-[17px] text-muted">{s.unit}</span>
            </span>
          </Card>
        ))}
      </div>
      {f.length ? <div className="grid grid-cols-2 gap-3 @[900px]:grid-cols-4">{f}</div> : null}
    </div>
  );
}

/** One dial: on the plan's scale, else on its own round scale; filled from the lowest to the highest test in the history. */
function Dial({ label, icon, x, pct, unit, hist }: { label: string; icon: IconSvgElement; x: number | null; pct: number | null; unit: string; hist: number[] }) {
  const plan = planSpeed(x, pct);
  // Round ends: the dial prints them under the arc.
  const top = plan ? Math.ceil((plan * 1.1) / 50) * 50 : x ? 10 ** Math.ceil(Math.log10(Math.max(1, x))) : 100;
  const hue = pct != null ? TONE_COLOR[planTone(pct)] : GOOD_HUE;
  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      <div className="w-full max-w-[220px]">
        <BandDial value={x} scale={[0, top]} range={spanOf(hist)} hue={hue} px={200} fluid labels />
      </div>
      <span className="flex items-center gap-1.5 text-[13px] text-muted">
        <HugeiconsIcon icon={icon} size={14} />
        {label}
      </span>
      <span className="text-[28px] font-semibold leading-none tabular-nums tracking-tight">
        {num(x)}
        <span className="ml-1 text-[14px] font-normal text-muted">{unit}</span>
      </span>
      {pct != null ? <span className="text-[12px] text-muted">{`${pct.toFixed(0)}% of your plan`}</span> : null}
    </div>
  );
}

/** B · Dials: download and upload as the standard dials, on your plan's scale when it is set. */
export function OverviewDials({ s: v }: P) {
  const { s } = v;
  const grade = gradeOf(s.grade);
  return (
    <Card title="Speed test" icon={DashboardSpeed01Icon} aside={<RunTest s={v} />}>
      <div className="grid grid-cols-2 gap-4">
        <Dial label="Download" icon={Download04Icon} x={s.download} pct={s.downloadPlan} unit={s.unit} hist={v.history.map((p) => p.downloadMbps)} />
        <Dial label="Upload" icon={Upload04Icon} x={s.upload} pct={s.uploadPlan} unit={s.unit} hist={v.history.map((p) => p.uploadMbps)} />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-3 text-[13px]">
        {s.ping != null ? <Bit icon={Timer01Icon} text={`Ping ${ms(s.ping)}`} /> : null}
        {s.jitter != null ? <Bit icon={Activity01Icon} text={`Jitter ${ms(s.jitter)}`} /> : null}
        {grade ? <StatusChip tone={grade.tone}>{`Under load ${grade.grade}`}</StatusChip> : null}
        {s.isp ? <Bit icon={GlobalIcon} text={s.isp} /> : null}
        {s.server ? <Bit icon={Router01Icon} text={s.server} /> : null}
        <When s={v} />
        <span className="ml-auto">
          <ResultLink s={v} />
        </span>
      </div>
    </Card>
  );
}
function Bit({ icon, text }: { icon: IconSvgElement; text: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-muted">
      <HugeiconsIcon icon={icon} size={14} className="shrink-0" />
      <span className="truncate">{text}</span>
    </span>
  );
}

/** C · Line: the result as one line, the details small under it. */
export function OverviewLine({ s: v }: P) {
  const { s } = v;
  const grade = gradeOf(s.grade);
  return (
    <Card>
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
        {[
          { icon: Download04Icon, x: s.download, color: 'var(--accent)' },
          { icon: Upload04Icon, x: s.upload, color: 'var(--warning)' }
        ].map((x, i) => (
          <span key={i} className="flex items-baseline gap-1.5">
            <HugeiconsIcon icon={x.icon} size={18} style={{ color: x.color }} className="self-center" />
            <span className="text-[30px] font-light leading-none tabular-nums">{num(x.x)}</span>
            <span className="text-[13px] text-muted">{s.unit}</span>
          </span>
        ))}
        {s.ping != null ? (
          <span className="flex items-baseline gap-1.5">
            <HugeiconsIcon icon={Timer01Icon} size={18} className="self-center text-muted" />
            <span className="text-[30px] font-light leading-none tabular-nums">{s.ping.toFixed(s.ping < 10 ? 1 : 0)}</span>
            <span className="text-[13px] text-muted">ms</span>
          </span>
        ) : null}
        {grade ? <StatusChip tone={grade.tone}>{grade.words}</StatusChip> : null}
        <div className="ml-auto flex items-center gap-2 self-center">
          <ResultLink s={v} />
          <RunTest s={v} label="Run" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
        <When s={v} />
        {s.jitter != null ? <Bit icon={Activity01Icon} text={`Jitter ${ms(s.jitter)}`} /> : null}
        {s.isp ? <Bit icon={GlobalIcon} text={s.isp} /> : null}
        {s.server ? <Bit icon={Router01Icon} text={s.server} /> : null}
      </div>
    </Card>
  );
}

type Key = 'down' | 'up' | 'ping' | 'jitter';
function rowsOf(v: SpeedView) {
  const labels = slots(v.history);
  // A zero is "no result" in the statistics (core Speedtest.net has no jitter), not a reading.
  return v.history.map((p, i) => ({ label: labels[i], values: { down: p.downloadMbps || null, up: p.uploadMbps || null, ping: p.pingMs || null, jitter: p.jitterMs || null } as Record<Key, number | null> }));
}

/** A · Two charts: bandwidth and latency side by side, as classic. */
export function HistoryCharts({ s: v }: P) {
  const { s } = v;
  const rows = rowsOf(v);
  const jitter = rows.some((r) => r.values.jitter != null);
  return (
    <div className="grid gap-3 @[860px]:grid-cols-2">
      <Card title="Bandwidth" icon={Download04Icon}>
        <Legend items={[{ label: 'Download', value: mbps(s.download, s.unit), color: 'var(--accent)' }, { label: 'Upload', value: mbps(s.upload, s.unit), color: 'var(--warning)' }]} />
        {rows.length ? <LineChart data={rows} series={[{ key: 'down', label: 'Download', color: 'var(--accent)' }, { key: 'up', label: 'Upload', color: 'var(--warning)' }]} formatValue={(x) => x.toFixed(0)} ariaLabel="Speed test bandwidth history" /> : <NoHistory loading={v.loading} />}
      </Card>
      <Card title="Latency" icon={Timer01Icon}>
        <Legend items={[{ label: 'Ping', value: ms(s.ping), color: 'var(--accent)' }, ...(jitter ? [{ label: 'Jitter', value: ms(s.jitter), color: 'var(--warning)' }] : [])]} />
        {rows.length ? <LineChart data={rows} series={[{ key: 'ping', label: 'Ping', color: 'var(--accent)' }, ...(jitter ? [{ key: 'jitter', label: 'Jitter', color: 'var(--warning)' }] : [])]} fit formatValue={(x) => `${x.toFixed(0)} ms`} ariaLabel="Speed test latency history" /> : <NoHistory loading={v.loading} />}
      </Card>
    </div>
  );
}

/** B · Switcher: four tiles with the latest value pick one large chart. */
export function HistorySwitcher({ s: v }: P) {
  const { s } = v;
  const rows = rowsOf(v);
  const tiles: { key: Key; label: string; icon: IconSvgElement; value: string; color: string; unit: (x: number) => string }[] = [
    { key: 'down', label: 'Download', icon: Download04Icon, value: mbps(s.download, s.unit), color: 'var(--accent)', unit: (x: number) => x.toFixed(0) },
    { key: 'up', label: 'Upload', icon: Upload04Icon, value: mbps(s.upload, s.unit), color: 'var(--warning)', unit: (x: number) => x.toFixed(0) },
    { key: 'ping', label: 'Ping', icon: Timer01Icon, value: ms(s.ping), color: 'var(--accent)', unit: (x: number) => `${x.toFixed(0)} ms` },
    ...(s.jitter != null || rows.some((r) => r.values.jitter != null) ? [{ key: 'jitter' as Key, label: 'Jitter', icon: Activity01Icon, value: ms(s.jitter), color: 'var(--warning)', unit: (x: number) => `${x.toFixed(0)} ms` }] : [])
  ];
  const [pick, setPick] = useState<Key>('down');
  const t = tiles.find((x) => x.key === pick) ?? tiles[0];
  return (
    <Card>
      <div className={cn('grid grid-cols-2 gap-2', tiles.length === 4 ? '@[640px]:grid-cols-4' : '@[640px]:grid-cols-3')}>
        {tiles.map((x) => (
          <Button key={x.key} variant="ghost" aria-pressed={x.key === t.key} className={cn('h-auto w-full flex-col items-start justify-start gap-1 rounded-[20px] px-4 py-3 text-left', x.key === t.key ? 'bg-[color-mix(in_oklab,var(--accent)_16%,transparent)]' : 'pro-soft')} onPress={() => setPick(x.key)}>
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
              <HugeiconsIcon icon={x.icon} size={14} />
              {x.label}
            </span>
            <span className="text-[18px] font-semibold tabular-nums">{x.value}</span>
          </Button>
        ))}
      </div>
      {rows.length ? <LineChart data={rows} series={[{ key: t.key, label: t.label, color: t.color }]} height={220} fit={t.key === 'ping' || t.key === 'jitter'} formatValue={t.unit} ariaLabel={`${t.label} history`} /> : <NoHistory loading={v.loading} height={220} />}
    </Card>
  );
}

/** C · Results: each change in the result, newest first, with bars against the best in the window. */
export function HistoryResults({ s: v }: P) {
  const { s } = v;
  // Hourly statistics repeat a result until the next test; a change in the numbers is a new test.
  const runs = v.history.filter((p, i, all) => i === 0 || p.downloadMbps !== all[i - 1].downloadMbps || p.uploadMbps !== all[i - 1].uploadMbps).reverse().slice(0, 8);
  const top = Math.max(1, ...runs.map((r) => r.downloadMbps));
  const topUp = Math.max(1, ...runs.map((r) => r.uploadMbps));
  const bar = (x: number, max: number, color: string) => (
    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
      <span className="block h-full rounded-full" style={{ width: `${(x / max) * 100}%`, background: color }} />
    </span>
  );
  return (
    <Card title="Results" icon={Clock01Icon} aside={<Legend items={[{ label: 'Download', color: 'var(--accent)' }, { label: 'Upload', color: 'var(--warning)' }]} />}>
      {runs.length ? (
        <div className="flex flex-col">
          {runs.map((r) => (
            <div key={+r.date} className="grid grid-cols-[64px_1fr] items-center gap-x-3 gap-y-1 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] py-2 first:border-t-0 @[640px]:grid-cols-[110px_1fr_1fr_80px]">
              <span className="text-[13px] text-muted tabular-nums">{r.date.toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>
              <span className="flex items-center gap-2">
                {bar(r.downloadMbps, top, 'var(--accent)')}
                <span className="w-14 text-right font-mono text-[13px] tabular-nums">{r.downloadMbps.toFixed(0)}</span>
              </span>
              <span className="col-start-2 flex items-center gap-2 @[640px]:col-start-auto">
                {bar(r.uploadMbps, topUp, 'var(--warning)')}
                <span className="w-14 text-right font-mono text-[13px] tabular-nums">{r.uploadMbps.toFixed(0)}</span>
              </span>
              <span className="col-start-2 font-mono text-[13px] text-muted tabular-nums @[640px]:col-start-auto @[640px]:text-right">{r.pingMs ? `${r.pingMs.toFixed(0)} ms` : ''}</span>
            </div>
          ))}
        </div>
      ) : (
        <NoHistory loading={v.loading} height={140} />
      )}
      <span className="text-[12px] text-muted">{`In ${s.unit}, from the recorder’s hourly averages, so two tests in one hour show as one.`}</span>
    </Card>
  );
}
