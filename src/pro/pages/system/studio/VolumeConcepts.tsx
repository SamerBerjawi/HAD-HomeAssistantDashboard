/**
 * Volume, three concepts (System & Network studio, batch 1). Every field of the classic volume
 * section: name and label, health, mount status, file system, assigned pool, SSD cache, used,
 * available and total, busy, read and write IOPS, and the volume's read / write rate with its
 * history (classic's "separate / unified chart" switch is concept B's rate / IOPS switch).
 */
import { useState } from 'react';
import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Activity01Icon, Database01Icon, FlashIcon, Folder01Icon, Layers01Icon, PieChartIcon, Settings02Icon } from '@hugeicons/core-free-icons';
import { LineChart } from '../../../ui/bklit/LineChart';
import type { NasModel } from '../../../lib/system/nas';
import { Card, Fact, Legend, NoHistory, StatusChip, TONE_COLOR, UsageGauge, toneOf, wordTone } from '../systemKit';
import type { NasStorageView } from './nasSamples';

type Volume = NonNullable<NasModel['volume']>;
const name = (vol: Volume) => vol.label || vol.name || 'Volume';
const cache = (raw: string) => (/^true$/i.test(raw) ? 'SSD cache on' : /^false$/i.test(raw) ? 'No SSD cache' : raw);
const RATE = [
  { key: 'read', label: 'Read', color: 'var(--accent)' },
  { key: 'write', label: 'Write', color: 'var(--warning)' }
];
const IOPS = [
  { key: 'rIops', label: 'Read IOPS', color: 'var(--accent)' },
  { key: 'wIops', label: 'Write IOPS', color: 'var(--warning)' }
];
const mbs = (v: number) => `${v.toFixed(1)} MB/s`;
const iops = (v: number) => `${Math.round(v).toLocaleString()} IOPS`;
const spaceTone = (pct: number) => toneOf(pct, 80, 90);

function Chips({ vol }: { vol: Volume }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {vol.health ? <StatusChip tone={wordTone(vol.health)}>{vol.health}</StatusChip> : null}
      {vol.status ? <StatusChip tone={wordTone(vol.status.replace(/^mounted$/i, 'ok'))}>{vol.status}</StatusChip> : null}
    </span>
  );
}

function SpaceBar({ vol, height = 12 }: { vol: Volume; height?: number }) {
  const pct = vol.usedPct ?? 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]" style={{ height }} role="img" aria-label={`${pct.toFixed(0)}% used`}>
        <span className="h-full rounded-full" style={{ width: `${pct}%`, background: TONE_COLOR[spaceTone(pct)] }} />
      </div>
      <div className="flex flex-wrap justify-between gap-x-3 text-[13px]">
        <span>
          <span className="font-semibold tabular-nums">{vol.used || '—'}</span> <span className="text-muted">used{vol.usedPct != null ? ` (${pct.toFixed(0)}%)` : ''}</span>
        </span>
        <span>
          <span className="font-semibold tabular-nums">{vol.available || '—'}</span> <span className="text-muted">available of {vol.total || '—'}</span>
        </span>
      </div>
    </div>
  );
}

const rateLegend = (nas: NasModel) => [
  { label: 'Read', value: nas.volumeRate.read || '—', color: 'var(--accent)' },
  { label: 'Write', value: nas.volumeRate.write || '—', color: 'var(--warning)' }
];
const iopsLegend = (vol: Volume) => [
  { label: 'Read IOPS', value: vol.readIops || '—', color: 'var(--accent)' },
  { label: 'Write IOPS', value: vol.writeIops || '—', color: 'var(--warning)' }
];

// ── A · Overview ─────────────────────────────────────────────────────────────

export function VolumeOverview({ v }: { v: NasStorageView }) {
  const vol = v.nas.volume;
  if (!vol) return null;
  return (
    <Card className="gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <HugeiconsIcon icon={Folder01Icon} size={18} className="text-[var(--accent)]" />
        <span className="text-[17px] font-semibold">{name(vol)}</span>
        {vol.label && vol.name ? <span className="font-mono text-[12px] text-muted">{vol.name}</span> : null}
        <span className="ml-auto">
          <Chips vol={vol} />
        </span>
      </div>
      <SpaceBar vol={vol} />
      <div className="grid grid-cols-2 gap-2 @[720px]:grid-cols-4">
        <Fact icon={Settings02Icon} label="File system" value={vol.filesystem ? vol.filesystem.replace(/^btrfs$/i, 'Btrfs') : '—'} />
        <Fact icon={Layers01Icon} label="Pool" value={vol.poolName || v.nas.pool?.name || '—'} />
        <Fact icon={FlashIcon} label="Cache" value={vol.hasCache ? cache(vol.hasCache) : '—'} />
        <Fact icon={Activity01Icon} label="Busy" value={vol.utilization != null ? `${vol.utilization}%` : '—'} sub={[vol.readIops && `R ${vol.readIops}`, vol.writeIops && `W ${vol.writeIops}`].filter(Boolean).join(' · ') || undefined} />
      </div>
      <div className="flex flex-col gap-2">
        <Legend items={rateLegend(v.nas)} />
        {v.volumeHistory.length ? <LineChart data={v.volumeHistory} series={RATE} height={140} formatValue={mbs} ariaLabel="Volume throughput" /> : <NoHistory height={140} />}
      </div>
    </Card>
  );
}

// ── B · Gauges ───────────────────────────────────────────────────────────────

export function VolumeGauges({ v }: { v: NasStorageView }) {
  const vol = v.nas.volume;
  const [mode, setMode] = useState<'rate' | 'iops'>('rate');
  if (!vol) return null;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 @[860px]:grid-cols-3">
        <Card title={name(vol)} icon={Folder01Icon} aside={<Chips vol={vol} />}>
          {vol.usedPct != null ? (
            <div className="mx-auto w-full max-w-[220px]">
              <UsageGauge value={vol.usedPct} label={`of ${vol.total}`} icon={PieChartIcon} warn={80} bad={90} range={v.spans?.volPct} />
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <Fact icon={PieChartIcon} label="Used" value={vol.used || '—'} />
            <Fact icon={Database01Icon} label="Available" value={vol.available || '—'} />
          </div>
        </Card>
        <Card title="Busy" icon={Activity01Icon}>
          {vol.utilization != null ? (
            <div className="mx-auto w-full max-w-[220px]">
              <UsageGauge value={vol.utilization} label="of the time" icon={Activity01Icon} warn={70} bad={90} range={v.spans?.volBusy} />
            </div>
          ) : (
            <span className="text-[13px] text-muted">The integration doesn’t report how busy the volume is.</span>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Fact icon={Activity01Icon} label="Read IOPS" value={vol.readIops || '—'} />
            <Fact icon={Activity01Icon} label="Write IOPS" value={vol.writeIops || '—'} />
          </div>
        </Card>
        <Card title="Set-up" icon={Settings02Icon}>
          <div className="grid grid-cols-1 gap-2">
            <Fact icon={Settings02Icon} label="File system" value={vol.filesystem ? vol.filesystem.replace(/^btrfs$/i, 'Btrfs') : '—'} />
            <Fact icon={Layers01Icon} label="Assigned pool" value={vol.poolName || v.nas.pool?.name || '—'} />
            <Fact icon={FlashIcon} label="SSD cache" value={vol.hasCache ? cache(vol.hasCache) : '—'} />
          </div>
        </Card>
      </div>
      <Card
        title="Throughput"
        icon={Activity01Icon}
        aside={
          <ToggleButtonGroup aria-label="Chart" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([mode])} onSelectionChange={(k) => setMode([...k][0] as 'rate' | 'iops')}>
            <ToggleButton id="rate" className="gap-1.5 text-xs">
              <HugeiconsIcon icon={Activity01Icon} size={13} />
              MB/s
            </ToggleButton>
            <ToggleButton id="iops" className="gap-1.5 text-xs">
              <HugeiconsIcon icon={FlashIcon} size={13} />
              IOPS
            </ToggleButton>
          </ToggleButtonGroup>
        }
      >
        <Legend items={mode === 'rate' ? rateLegend(v.nas) : iopsLegend(vol)} />
        {v.volumeHistory.length ? <LineChart key={mode} data={v.volumeHistory} series={mode === 'rate' ? RATE : IOPS} formatValue={mode === 'rate' ? mbs : iops} ariaLabel={`Volume ${mode}`} /> : <NoHistory />}
      </Card>
    </div>
  );
}

// ── C · Chart first ──────────────────────────────────────────────────────────

export function VolumeChart({ v }: { v: NasStorageView }) {
  const vol = v.nas.volume;
  if (!vol) return null;
  const facts = [
    vol.filesystem && vol.filesystem.replace(/^btrfs$/i, 'Btrfs'),
    (vol.poolName || v.nas.pool?.name) && `on ${vol.poolName || v.nas.pool?.name}`,
    vol.hasCache && cache(vol.hasCache),
    vol.utilization != null && `${vol.utilization}% busy`
  ].filter(Boolean);
  return (
    <Card className="gap-4">
      <div className="grid gap-4 @[860px]:grid-cols-[1fr_320px] @[860px]:items-start">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <HugeiconsIcon icon={Folder01Icon} size={18} className="text-[var(--accent)]" />
            <span className="text-[17px] font-semibold">{name(vol)}</span>
            <Chips vol={vol} />
          </div>
          <span className="text-[13px] text-muted">{facts.join(' · ')}</span>
        </div>
        <SpaceBar vol={vol} height={8} />
      </div>
      <div className="grid gap-4 @[860px]:grid-cols-[1fr_220px]">
        <div className="flex min-w-0 flex-col gap-2">
          {v.volumeHistory.length ? <LineChart data={v.volumeHistory} series={RATE} height={220} formatValue={mbs} ariaLabel="Volume throughput" /> : <NoHistory height={220} />}
        </div>
        <div className="grid grid-cols-2 gap-2 @[860px]:grid-cols-1">
          {[
            { label: 'Read', rate: v.nas.volumeRate.read, io: vol.readIops, color: 'var(--accent)' },
            { label: 'Write', rate: v.nas.volumeRate.write, io: vol.writeIops, color: 'var(--warning)' }
          ].map((x) => (
            <div key={x.label} className="pro-soft flex flex-col rounded-[20px] px-4 py-3">
              <span className="flex items-center gap-1.5 text-[12px] text-muted">
                <span className="size-2 rounded-full" style={{ background: x.color }} />
                {x.label}
              </span>
              <span className="text-[24px] font-semibold tabular-nums">{x.rate || '—'}</span>
              <span className="text-[12px] text-muted tabular-nums">{x.io || 'IOPS not reported'}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
