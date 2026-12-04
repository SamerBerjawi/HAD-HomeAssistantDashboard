/**
 * Home Assistant host, batch 3 of the System & Network studio: "Overview" and "Processor", three
 * concepts each. Every field classic's host tab shows there: uptime, the IPv4 address on end0,
 * processor use and temperature, the 1 / 5 / 15 minute load averages and their history (together
 * or apart). A part whose sensor is missing is left out, as on the live page.
 */
import { useState } from 'react';
import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Analytics01Icon, ChartDecreaseIcon, ChartIncreaseIcon, ChartLineData01Icon, Clock01Icon, CpuIcon, GlobalIcon, HardDriveIcon, LayoutGridIcon, RamMemoryIcon, ServerStack01Icon, ThermometerIcon, ArrowRight02Icon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { BandDial, spanOf } from '../../../ui/BandDial';
import { ArcGauge, GaugeCard, loadZones } from '../../../ui/bklit/GaugeChart';
import { Card, Fact, Legend, StatusChip, TONE_COLOR, type Tone } from '../systemKit';
import { Meter } from './OverviewConcepts';
import { Row } from './storageKit';
import { HostChart, LOADS, limits, loadNow, tempPct, toneFor, uptimeWords, wordFor, type Gauge, type HostLine } from './hostKit';
import type { HostKey, HostView } from './hostSamples';

const pct = (v: number) => `${v.toFixed(0)}%`;
const deg = (h: HostView) => `${h.m.cpuTemp.toFixed(0)}${h.m.cpuTempUnit || '°C'}`;

/** The readings the host has, each with its tone: processor, temperature, memory, disk. */
function readings(h: HostView) {
  const { m, has } = h;
  const all: { g: Gauge; on: boolean; name: string; icon: IconSvgElement; v: number; dial: number; text: string }[] = [
    { g: 'load', on: has.cpu, name: 'Processor', icon: CpuIcon, v: m.cpuUsage, dial: m.cpuUsage, text: pct(m.cpuUsage) },
    { g: 'temp', on: has.temp, name: 'Temperature', icon: ThermometerIcon, v: m.cpuTemp, dial: tempPct(m.cpuTemp), text: deg(h) },
    { g: 'memory', on: has.memory, name: 'Memory', icon: RamMemoryIcon, v: m.memoryUsagePercent, dial: m.memoryUsagePercent, text: pct(m.memoryUsagePercent) },
    { g: 'disk', on: has.disk, name: 'Disk', icon: HardDriveIcon, v: m.diskUsagePercent, dial: m.diskUsagePercent, text: pct(m.diskUsagePercent) }
  ];
  return all.filter((r) => r.on).map((r) => ({ ...r, tone: toneFor(r.g, r.v), word: wordFor(r.g, r.v) }));
}
function verdict(h: HostView): { tone: Tone; text: string } {
  const off = readings(h).filter((r) => r.tone !== 'success');
  if (!off.length) return { tone: 'success', text: 'All normal' };
  return { tone: off.some((r) => r.tone === 'danger') ? 'danger' : 'warning', text: off.map((r) => `${r.name} ${r.word.toLowerCase()}`).join(', ') };
}
/** The low and high of a reading over the history, on its dial's scale. */
const KEY: Record<Gauge, HostKey> = { load: 'cpuUsage', temp: 'cpuTemp', memory: 'memoryUsage', disk: 'diskUsage' };
const rangeOf = (h: HostView, g: Gauge) => {
  const r = spanOf(h.history.map((d) => d.values[KEY[g]]));
  return r && g === 'temp' ? ([tempPct(r[0]), tempPct(r[1])] as [number, number]) : r;
};

// ── Overview ─────────────────────────────────────────────────────────────

export function OverviewFacts({ h }: { h: HostView }) {
  const up = uptimeWords(h.m.uptime);
  const v = verdict(h);
  return (
    <Card title="Home Assistant host" icon={ServerStack01Icon} aside={<StatusChip tone={v.tone}>{v.text}</StatusChip>}>
      <div className="grid grid-cols-2 gap-3 @[560px]:grid-cols-3 @[900px]:grid-cols-6">
        {h.has.uptime ? <Fact icon={Clock01Icon} label="Up for" value={up.span || up.since} sub={up.span ? `since ${up.since}` : undefined} /> : null}
        {h.has.ip ? <Fact icon={GlobalIcon} label="IPv4 address" value={h.m.ipv4Address} sub="end0" /> : null}
        {readings(h).map((r) => (
          <div key={r.g} className="pro-soft flex min-w-0 flex-col gap-1 rounded-[20px] px-4 py-3">
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
              <HugeiconsIcon icon={r.icon} size={14} className="shrink-0" />
              {r.name}
            </span>
            <span className="text-[19px] font-semibold leading-tight tabular-nums">{r.text}</span>
            <span className="text-[12px] font-medium" style={{ color: TONE_COLOR[r.tone] }}>
              {r.word}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** The host box: a small machine with a status light. */
function HostBox({ tone }: { tone: Tone }) {
  return (
    <div className="relative grid h-[86px] w-[120px] shrink-0 place-items-center rounded-[18px] bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]" role="img" aria-label="Home Assistant host">
      <HugeiconsIcon icon={ServerStack01Icon} size={34} className="opacity-60" />
      <span className="absolute top-2.5 right-2.5 flex size-2.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none" style={{ background: TONE_COLOR[tone] }} />
        <span className="relative inline-flex size-2.5 rounded-full" style={{ background: TONE_COLOR[tone] }} />
      </span>
    </div>
  );
}

export function OverviewMachine({ h }: { h: HostView }) {
  const up = uptimeWords(h.m.uptime);
  const v = verdict(h);
  return (
    <Card>
      <div className="flex flex-col gap-5 @[760px]:flex-row @[760px]:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <HostBox tone={v.tone} />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="text-[19px] font-semibold">Home Assistant host</p>
            <StatusChip tone={v.tone}>{v.text}</StatusChip>
            <div className="mt-1 flex max-w-[360px] flex-col gap-1">
              {h.has.uptime ? <Row label="Up for">{up.span ? `${up.span} · since ${up.since}` : up.since}</Row> : null}
              {h.has.ip ? <Row label="IPv4 · end0">{h.m.ipv4Address}</Row> : null}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 @[480px]:grid-cols-4 @[760px]:w-[460px]">
          {readings(h).map((r) => (
            <div key={r.g} className="flex flex-col items-center gap-1 text-center">
              <BandDial value={r.dial} range={rangeOf(h, r.g)} hue={TONE_COLOR[r.tone]} px={96} fluid />
              <span className="-mt-[22%] text-[17px] font-semibold tabular-nums">{r.text}</span>
              <span className="flex items-center gap-1 text-[12px] font-medium" style={{ color: TONE_COLOR[r.tone] }}>
                <HugeiconsIcon icon={r.icon} size={12} />
                {r.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

export function OverviewStory({ h }: { h: HostView }) {
  const up = uptimeWords(h.m.uptime);
  const v = verdict(h);
  const rs = readings(h);
  return (
    <Card title="Home Assistant host" icon={ServerStack01Icon} aside={<StatusChip tone={v.tone}>{v.text}</StatusChip>}>
      <p className="text-[19px] leading-relaxed @[760px]:text-[22px]">
        {h.has.uptime ? (
          <>
            Home Assistant has been up for <b>{up.span || up.since}</b>
            {up.span ? <span className="text-muted"> (since {up.since})</span> : null}
          </>
        ) : (
          'Home Assistant is running'
        )}
        {h.has.ip ? (
          <>
            {' '}
            at <b className="font-mono">{h.m.ipv4Address}</b>
          </>
        ) : null}
        .{' '}
        {rs.map((r, i) => (
          <span key={r.g}>
            {i ? (i === rs.length - 1 ? ' and ' : ', ') : ''}
            {r.name.toLowerCase()} {r.g === 'temp' ? 'is' : 'at'} <b style={{ color: TONE_COLOR[r.tone] }}>{r.text}</b>
          </span>
        ))}
        {rs.length ? `${v.tone === 'success' ? ': all normal.' : '.'}` : null}
      </p>
      <div className="flex flex-wrap gap-2">
        {rs.map((r) => (
          <StatusChip key={r.g} tone={r.tone}>{`${r.name} ${r.word.toLowerCase()}`}</StatusChip>
        ))}
      </div>
    </Card>
  );
}

// ── Processor ────────────────────────────────────────────────────────────

function stats(h: HostView, key: HostKey, now: number, fmt: (v: number) => string) {
  const v = h.history.map((p) => p.values[key]).filter((x): x is number => x != null);
  return [
    { label: 'Now', value: fmt(now) },
    { label: 'Average', value: v.length ? fmt(v.reduce((a, b) => a + b, 0) / v.length) : '—' },
    { label: 'Peak', value: v.length ? fmt(Math.max(...v)) : '—' }
  ];
}

function LoadCard({ h }: { h: HostView }) {
  const [apart, setApart] = useState(false);
  return (
    <Card
      title="Load averages"
      icon={ChartLineData01Icon}
      aside={
        <ToggleButtonGroup aria-label="Load chart" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([apart ? 'apart' : 'one'])} onSelectionChange={(k) => setApart([...k][0] === 'apart')}>
          <ToggleButton id="one" className="gap-1 text-[13px]">
            <HugeiconsIcon icon={Analytics01Icon} size={14} />
            Together
          </ToggleButton>
          <ToggleButton id="apart" className="gap-1 text-[13px]">
            <HugeiconsIcon icon={LayoutGridIcon} size={14} />
            Apart
          </ToggleButton>
        </ToggleButtonGroup>
      }
    >
      <Legend items={LOADS.map((l) => ({ label: l.label, value: loadNow(h.m, l.key).toFixed(2), color: l.color }))} />
      {apart ? (
        <div className="grid gap-3 @[560px]:grid-cols-3">
          {LOADS.map((l) => (
            <div key={l.key} className="pro-soft rounded-[20px] px-2 pt-2">
              <p className="px-2 text-[12px] font-medium text-muted">{l.label}</p>
              <HostChart h={h} lines={[l]} label={`${l.label} load`} format={(v) => v.toFixed(2)} height={120} />
            </div>
          ))}
        </div>
      ) : (
        <HostChart h={h} lines={LOADS} label="Load averages" format={(v) => v.toFixed(2)} />
      )}
    </Card>
  );
}

export function CpuGauges({ h }: { h: HostView }) {
  const { m, has } = h;
  return (
    <div className="grid gap-3 @[860px]:grid-cols-[5fr_7fr]">
      {has.cpu || has.temp ? (
        <div className="grid gap-3 @[560px]:grid-cols-2 @[860px]:grid-cols-1 @[1100px]:grid-cols-2">
          {has.cpu ? (
            <GaugeCard title="Use" icon={CpuIcon} meta={<StatusChip tone={toneFor('load', m.cpuUsage)}>{wordFor('load', m.cpuUsage)}</StatusChip>} stats={stats(h, 'cpuUsage', m.cpuUsage, pct)}>
              <ArcGauge className="w-full" value={m.cpuUsage} centerText={pct(m.cpuUsage)} label="Processor" icon={CpuIcon} zones={loadZones(60, 85)} range={rangeOf(h, 'load')} />
            </GaugeCard>
          ) : null}
          {has.temp ? (
            <GaugeCard title="Temperature" icon={ThermometerIcon} meta={<StatusChip tone={toneFor('temp', m.cpuTemp)}>{wordFor('temp', m.cpuTemp)}</StatusChip>} stats={stats(h, 'cpuTemp', m.cpuTemp, (v) => `${v.toFixed(0)}°C`)}>
              <ArcGauge className="w-full" value={tempPct(m.cpuTemp)} centerText={deg(h)} label="Processor" icon={ThermometerIcon} zones={loadZones(tempPct(60), tempPct(75))} range={rangeOf(h, 'temp')} />
            </GaugeCard>
          ) : null}
        </div>
      ) : null}
      {has.load ? <LoadCard h={h} /> : null}
    </div>
  );
}

type Metric = 'use' | 'temp' | 'load';
export function CpuSwitcher({ h }: { h: HostView }) {
  const { m, has } = h;
  const tiles = (
    [
      has.cpu && { id: 'use' as const, name: 'Use', icon: CpuIcon, text: pct(m.cpuUsage), tone: toneFor('load', m.cpuUsage), word: wordFor('load', m.cpuUsage), lines: [{ key: 'cpuUsage', label: 'Use', color: 'var(--accent)' }] as HostLine[], fmt: pct },
      has.temp && { id: 'temp' as const, name: 'Temperature', icon: ThermometerIcon, text: deg(h), tone: toneFor('temp', m.cpuTemp), word: wordFor('temp', m.cpuTemp), lines: [{ key: 'cpuTemp', label: 'Temperature', color: 'var(--warning)' }] as HostLine[], fmt: (v: number) => `${v.toFixed(0)}°C` },
      has.load && { id: 'load' as const, name: 'Load', icon: ChartLineData01Icon, text: `${m.load1m.toFixed(2)}`, tone: 'success' as Tone, word: `${m.load5m.toFixed(2)} · ${m.load15m.toFixed(2)}`, lines: LOADS, fmt: (v: number) => v.toFixed(2) }
    ] as const
  ).filter((t): t is Exclude<typeof t, false> => !!t);
  const [pick, setPick] = useState<Metric>(tiles[0]?.id ?? 'use');
  const cur = tiles.find((t) => t.id === pick) ?? tiles[0];
  if (!cur) return null;
  return (
    <Card>
      <div className="grid gap-2 @[560px]:grid-cols-3">
        {tiles.map((t) => (
          <Button key={t.id} variant="ghost" aria-pressed={t.id === cur.id} onPress={() => setPick(t.id)} className={cn('h-auto w-full flex-col items-start justify-start gap-1 rounded-[20px] px-4 py-3 text-left', t.id === cur.id ? 'bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)] ring-1 ring-[color-mix(in_oklab,var(--foreground)_18%,transparent)]' : 'pro-soft')}>
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
              <HugeiconsIcon icon={t.icon} size={14} />
              {t.name}
            </span>
            <span className="text-[22px] font-semibold tabular-nums">{t.text}</span>
            <span className="text-[12px] font-medium" style={{ color: t.id === 'load' ? undefined : TONE_COLOR[t.tone] }}>
              {t.id === 'load' ? `1 min · then ${t.word}` : t.word}
            </span>
          </Button>
        ))}
      </div>
      {cur.id === 'load' ? <Legend items={LOADS.map((l) => ({ label: l.label, value: loadNow(m, l.key).toFixed(2), color: l.color }))} /> : null}
      <HostChart h={h} lines={cur.lines} label={`${cur.name} history`} format={cur.fmt} height={220} />
    </Card>
  );
}

/** Whether the load is rising or falling: the last minute against the last quarter hour. */
function trend(m: HostView['m']) {
  if (m.load1m > m.load15m * 1.2) return { icon: ChartIncreaseIcon, word: 'Rising', tone: 'warning' as Tone };
  if (m.load1m < m.load15m * 0.8) return { icon: ChartDecreaseIcon, word: 'Falling', tone: 'success' as Tone };
  return { icon: ArrowRight02Icon, word: 'Steady', tone: 'success' as Tone };
}

export function CpuBars({ h }: { h: HostView }) {
  const { m, has } = h;
  const t = trend(m);
  return (
    <Card title="Processor" icon={CpuIcon}>
      <div className="flex flex-col gap-4">
        {has.cpu ? (
          <div className="flex flex-col gap-2">
            <Meter icon={CpuIcon} label="Use" value={m.cpuUsage} text={pct(m.cpuUsage)} tone={toneFor('load', m.cpuUsage)} word={wordFor('load', m.cpuUsage)} />
            <HostChart h={h} lines={[{ key: 'cpuUsage', label: 'Use', color: 'var(--accent)' }]} label="Processor use history" format={pct} height={80} />
          </div>
        ) : null}
        {has.temp ? (
          <div className="flex flex-col gap-2">
            <Meter icon={ThermometerIcon} label="Temperature" value={tempPct(m.cpuTemp)} text={deg(h)} tone={toneFor('temp', m.cpuTemp)} word={wordFor('temp', m.cpuTemp)} />
            <HostChart h={h} lines={[{ key: 'cpuTemp', label: 'Temperature', color: 'var(--warning)' }]} label="Temperature history" format={(v) => `${v.toFixed(0)}°C`} height={80} />
          </div>
        ) : null}
        {has.load ? (
          <div className="flex flex-col gap-2 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <span className="flex items-center gap-1.5 text-[14px] font-medium">
                <HugeiconsIcon icon={ChartLineData01Icon} size={16} className="opacity-70" />
                Load
              </span>
              {LOADS.map((l) => (
                <span key={l.key} className="flex items-baseline gap-1.5">
                  <span className="size-2 self-center rounded-full" style={{ background: l.color }} />
                  <span className="font-mono text-[17px] font-semibold tabular-nums">{loadNow(m, l.key).toFixed(2)}</span>
                  <span className="text-[12px] text-muted">{l.label}</span>
                </span>
              ))}
              <span className="ml-auto flex items-center gap-1 text-[13px] font-medium" style={{ color: TONE_COLOR[t.tone] }}>
                <HugeiconsIcon icon={t.icon} size={15} />
                {t.word}
              </span>
            </div>
            <HostChart h={h} lines={LOADS} label="Load averages" format={(v) => v.toFixed(2)} height={120} />
          </div>
        ) : null}
      </div>
    </Card>
  );
}
