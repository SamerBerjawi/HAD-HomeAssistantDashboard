/**
 * Home Assistant host, batch 3: "Memory & disk" and "Network", three concepts each. Every field
 * classic shows there: memory and disk share used, used, free and total; the end0 interface's in /
 * out rate and packet totals with their history. Memory and disk history (which the recorder keeps
 * but classic never drew) is in C.
 */
import { useState } from 'react';
import { Button } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { ArrowDataTransferVerticalIcon, ArrowDown02Icon, ArrowUp02Icon, EthernetPortIcon, HardDriveIcon, PackageIcon, RamMemoryIcon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { BandDial, spanOf } from '../../../ui/BandDial';
import { Card, Legend, StatusChip, TONE_COLOR, UsageCard } from '../systemKit';
import { Row } from './storageKit';
import { HostChart, amount, limits, toneFor, wordFor, type HostLine } from './hostKit';
import type { HostView } from './hostSamples';

// ── Memory & disk ────────────────────────────────────────────────────────

type Res = 'memory' | 'disk';
function resources(h: HostView) {
  const { m, has } = h;
  return (
    [
      has.memory && { g: 'memory' as Res, name: 'Memory', icon: RamMemoryIcon, pct: m.memoryUsagePercent, used: has.memoryUsed ? amount(m.memoryUsed, m.memoryUsedUnit) : '', free: has.memoryFree ? amount(m.memoryFree, m.memoryFreeUnit) : '', total: has.memoryUsed && has.memoryFree && m.memoryTotal ? amount(m.memoryTotal, m.memoryTotalUnit) : '', key: 'memoryUsage' as const },
      has.disk && { g: 'disk' as Res, name: 'Disk', icon: HardDriveIcon, pct: m.diskUsagePercent, used: has.diskUsed ? amount(m.diskUsed, m.diskUsedUnit) : '', free: has.diskFree ? amount(m.diskFree, m.diskFreeUnit) : '', total: has.diskUsed && has.diskFree && m.diskTotal ? amount(m.diskTotal, m.diskTotalUnit) : '', key: 'diskUsage' as const }
    ] as const
  )
    .filter((r): r is Exclude<typeof r, false> => !!r)
    .map((r) => ({ ...r, tone: toneFor(r.g, r.pct), word: wordFor(r.g, r.pct) }));
}

export function SpaceGauges({ h }: { h: HostView }) {
  return (
    <div className="grid gap-3 @[640px]:grid-cols-2">
      {resources(h).map((r) => (
        <UsageCard key={r.g} title={r.name} icon={r.icon} percent={r.pct} range={spanOf(h.history.map((d) => d.values[r.key]))} used={r.used} free={r.free} total={r.total || undefined} warn={limits(r.g)[0]} bad={limits(r.g)[1]} words={r.g === 'memory' ? ['Optimal', 'Elevated', 'Critical'] : ['Healthy', 'Filling', 'Critical']} />
      ))}
    </div>
  );
}

export function SpaceBars({ h }: { h: HostView }) {
  return (
    <Card title="Memory and disk" icon={RamMemoryIcon}>
      <div className="flex flex-col gap-5">
        {resources(h).map((r) => (
          <div key={r.g} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <HugeiconsIcon icon={r.icon} size={16} className="opacity-70" />
              <span className="text-[15px] font-semibold">{r.name}</span>
              <span className="font-mono text-[15px] font-semibold tabular-nums" style={{ color: TONE_COLOR[r.tone] }}>
                {r.pct.toFixed(0)}%
              </span>
              <span className="ml-auto">
                <StatusChip tone={r.tone}>{r.word}</StatusChip>
              </span>
            </div>
            <div className="relative h-4 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]" role="img" aria-label={`${r.name} ${r.pct.toFixed(0)}% used`}>
              <span className="block h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${Math.min(100, r.pct)}%`, background: TONE_COLOR[r.tone] }} />
              <span className="absolute inset-y-0 w-px bg-[var(--foreground)] opacity-30" style={{ left: `${limits(r.g)[0]}%` }} title="Where it starts to be high" />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
              {r.used ? (
                <span>
                  <span className="text-muted">Used </span>
                  <span className="font-mono font-semibold">{r.used}</span>
                </span>
              ) : null}
              {r.free ? (
                <span>
                  <span className="text-muted">Free </span>
                  <span className="font-mono font-semibold">{r.free}</span>
                </span>
              ) : null}
              {r.total ? (
                <span className="ml-auto">
                  <span className="text-muted">of </span>
                  <span className="font-mono font-semibold">{r.total}</span>
                </span>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function SpaceTrend({ h }: { h: HostView }) {
  return (
    <div className="grid gap-3 @[960px]:grid-cols-2">
      {resources(h).map((r) => (
        <Card key={r.g} title={r.name} icon={r.icon} aside={<StatusChip tone={r.tone}>{r.word}</StatusChip>}>
          <div className="grid gap-4 @[560px]:grid-cols-[150px_1fr] @[960px]:grid-cols-1 @[1180px]:grid-cols-[150px_1fr]">
            <div className="flex flex-col items-center gap-2">
              <div className="flex w-full max-w-[150px] flex-col items-center">
                <BandDial value={r.pct} range={spanOf(h.history.map((d) => d.values[r.key]))} hue={TONE_COLOR[r.tone]} px={120} fluid />
                <span className="-mt-[18%] text-[22px] font-semibold tabular-nums">{r.pct.toFixed(0)}%</span>
              </div>
              <div className="flex w-full flex-col gap-1">
                {r.used ? <Row label="Used">{r.used}</Row> : null}
                {r.free ? <Row label="Free">{r.free}</Row> : null}
                {r.total ? <Row label="Total">{r.total}</Row> : null}
              </div>
            </div>
            <HostChart h={h} lines={[{ key: r.key, label: `${r.name} used`, color: TONE_COLOR[r.tone] }]} label={`${r.name} history`} format={(v) => `${v.toFixed(0)}%`} height={180} />
          </div>
        </Card>
      ))}
    </div>
  );
}

// ── Network ──────────────────────────────────────────────────────────────

const RATE: HostLine[] = [
  { key: 'networkInRate', label: 'In', color: 'var(--accent)' },
  { key: 'networkOutRate', label: 'Out', color: 'var(--warning)' }
];
const PACKETS: HostLine[] = [
  { key: 'packetsInRate', label: 'In', color: 'var(--success)' },
  { key: 'packetsOutRate', label: 'Out', color: 'var(--warning)' }
];
const count = (n: number) => Math.round(n).toLocaleString();
const rates = (m: HostView['m']) => [`${m.networkInRate} ${m.networkInUnit}`, `${m.networkOutRate} ${m.networkOutUnit}`];

export function NetCharts({ h }: { h: HostView }) {
  const { m, has } = h;
  const [inR, outR] = rates(m);
  return (
    <div className="grid gap-3 @[860px]:grid-cols-2">
      {has.network ? (
        <Card title="Throughput" icon={ArrowDataTransferVerticalIcon} aside={<span className="text-[12px] text-muted">end0</span>}>
          <Legend items={[{ label: 'In', value: inR, color: RATE[0].color }, { label: 'Out', value: outR, color: RATE[1].color }]} />
          <HostChart h={h} lines={RATE} label="Network throughput" />
        </Card>
      ) : null}
      {has.packets ? (
        <Card title="Packets" icon={PackageIcon}>
          <Legend items={[{ label: 'In', value: count(m.packetsIn), color: PACKETS[0].color }, { label: 'Out', value: count(m.packetsOut), color: PACKETS[1].color }]} />
          <HostChart h={h} lines={PACKETS} label="Network packets" format={count} />
        </Card>
      ) : null}
    </div>
  );
}

type View = 'rate' | 'packets';
export function NetSwitcher({ h }: { h: HostView }) {
  const { m, has } = h;
  const [inR, outR] = rates(m);
  const tiles: { id: View; name: string; icon: IconSvgElement; values: [string, string]; sub: string }[] = [
    ...(has.network ? [{ id: 'rate' as View, name: 'Throughput', icon: ArrowDataTransferVerticalIcon, values: [inR, outR] as [string, string], sub: 'now' }] : []),
    ...(has.packets ? [{ id: 'packets' as View, name: 'Packets', icon: PackageIcon, values: [count(m.packetsIn), count(m.packetsOut)] as [string, string], sub: 'since start' }] : [])
  ];
  const [pick, setPick] = useState<View>(tiles[0]?.id ?? 'rate');
  const cur = tiles.find((t) => t.id === pick) ?? tiles[0];
  if (!cur) return null;
  return (
    <Card title="Network" icon={EthernetPortIcon} aside={has.ip ? <span className="font-mono text-[12px] text-muted">end0 · {m.ipv4Address}</span> : <span className="text-[12px] text-muted">end0</span>}>
      <div className="grid gap-2 @[560px]:grid-cols-2">
        {tiles.map((t) => (
          <Button key={t.id} variant="ghost" aria-pressed={t.id === cur.id} onPress={() => setPick(t.id)} className={cn('h-auto w-full flex-col items-start justify-start gap-1.5 rounded-[20px] px-4 py-3 text-left', t.id === cur.id ? 'bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)] ring-1 ring-[color-mix(in_oklab,var(--foreground)_18%,transparent)]' : 'pro-soft')}>
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
              <HugeiconsIcon icon={t.icon} size={14} />
              {t.name} · {t.sub}
            </span>
            <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              {t.values.map((val, i) => (
                <span key={i} className="flex items-center gap-1 font-mono text-[18px] font-semibold tabular-nums">
                  <HugeiconsIcon icon={i ? ArrowUp02Icon : ArrowDown02Icon} size={15} style={{ color: (t.id === 'rate' ? RATE : PACKETS)[i].color }} />
                  {val}
                </span>
              ))}
            </span>
          </Button>
        ))}
      </div>
      <HostChart h={h} lines={cur.id === 'rate' ? RATE : PACKETS} label={`${cur.name} history`} format={cur.id === 'rate' ? undefined : count} height={220} />
    </Card>
  );
}

export function NetInterface({ h }: { h: HostView }) {
  const { m, has } = h;
  const [inR, outR] = rates(m);
  const Flow = ({ up, label, value, color }: { up?: boolean; label: string; value: string; color: string }) => (
    <div className="pro-soft flex min-w-0 items-center gap-3 rounded-[20px] px-4 py-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${color} 18%, transparent)`, color }}>
        <HugeiconsIcon icon={up ? ArrowUp02Icon : ArrowDown02Icon} size={20} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[12px] font-medium text-muted">{label}</span>
        <span className="truncate font-mono text-[20px] font-semibold tabular-nums">{value}</span>
      </span>
    </div>
  );
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-11 place-items-center rounded-[14px] bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
          <HugeiconsIcon icon={EthernetPortIcon} size={22} />
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="text-[17px] font-semibold">end0</span>
          <span className="text-[13px] text-muted">{has.ip ? <span className="font-mono">{m.ipv4Address}</span> : 'Wired interface'}</span>
        </div>
      </div>
      {has.network ? (
        <>
          <div className="grid gap-2 @[480px]:grid-cols-2">
            <Flow label="Coming in" value={inR} color={RATE[0].color} />
            <Flow up label="Going out" value={outR} color={RATE[1].color} />
          </div>
          <HostChart h={h} lines={RATE} label="Network throughput" height={180} />
        </>
      ) : null}
      {has.packets ? (
        <div className="grid items-center gap-3 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-3 @[640px]:grid-cols-[220px_1fr]">
          <div className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-[13px] font-medium">
              <HugeiconsIcon icon={PackageIcon} size={15} className="opacity-70" />
              Packets since start
            </span>
            <Row label="In">{count(m.packetsIn)}</Row>
            <Row label="Out">{count(m.packetsOut)}</Row>
          </div>
          <HostChart h={h} lines={PACKETS} label="Packets per second" format={count} height={90} />
        </div>
      ) : null}
    </Card>
  );
}
