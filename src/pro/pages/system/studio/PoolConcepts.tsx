/**
 * Storage pool, three concepts (System & Network studio, batch 1). Every field of the classic
 * "Pool allocation" section: name and label, RAID level, status, disk count, used, free,
 * available and total, with the share used; plus what the disks say about the pool (its members,
 * raw capacity and what the RAID level keeps back for protection).
 */
import { Chip } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Database01Icon, HardDriveIcon, Layers01Icon, PieChartIcon, Shield01Icon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import type { NasModel } from '../../../lib/system/nas';
import { Card, Fact, StatusChip, TONE_COLOR, UsageGauge, toneOf, wordTone } from '../systemKit';
import type { NasStorageView } from './nasSamples';
import { bayColor, fmtTB, toTB } from './storageKit';

type Pool = NonNullable<NasModel['pool']>;
const title = (p: Pool) => p.label || p.name || 'Storage pool';
const raidN = (level: string) => {
  const m = /raid\s*(\d+)/i.exec(level);
  return m ? Number(m[1]) : null;
};
/** Disks the pool can lose and keep its data. */
function survives(level: string, disks: number) {
  const r = raidN(level);
  if (r === 1) return Math.max(0, disks - 1);
  if (r === 5 || r === 10) return 1;
  if (r === 6) return 2;
  return 0;
}
const survivesWords = (n: number) => (n === 0 ? 'No disk can fail without losing data' : n === 1 ? 'Keeps your data if one disk fails' : `Keeps your data if ${n} disks fail`);
const members = (v: NasStorageView, p: Pool) => v.nas.disks.filter((d) => !d.usedFor || d.usedFor === p.name || /pool/i.test(d.usedFor));
const usedTone = (pct: number) => toneOf(pct, 80, 90);

function Header({ p }: { p: Pool }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <HugeiconsIcon icon={Database01Icon} size={18} className="text-[var(--accent)]" />
      <span className="text-[17px] font-semibold">{title(p)}</span>
      {p.label && p.name ? <span className="font-mono text-[12px] text-muted">{p.name}</span> : null}
      <span className="ml-auto flex flex-wrap gap-1.5">
        {p.level ? (
          <Chip size="sm" variant="soft" color="accent">
            <HugeiconsIcon icon={Layers01Icon} size={12} />
            <Chip.Label>{p.level.replace(/raid\s*/i, 'RAID ')}</Chip.Label>
          </Chip>
        ) : null}
        {p.status ? <StatusChip tone={wordTone(p.status)}>{p.status}</StatusChip> : null}
      </span>
    </div>
  );
}

// ── A · Capacity bar ─────────────────────────────────────────────────────────

export function PoolBar({ v }: { v: NasStorageView }) {
  const p = v.nas.pool;
  if (!p) return null;
  const pct = p.usedPct ?? 0;
  const tone = usedTone(pct);
  const list = members(v, p);
  return (
    <Card className="gap-4">
      <Header p={p} />
      <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
        <span className="text-[40px] leading-none font-light tracking-tight tabular-nums">{p.used || '—'}</span>
        <span className="pb-1 text-[15px] text-muted">used of {p.total || '—'}</span>
        {p.usedPct != null ? (
          <span className="ml-auto pb-1 text-[22px] font-semibold tabular-nums" style={{ color: TONE_COLOR[tone] }}>
            {pct.toFixed(0)}%
          </span>
        ) : null}
      </div>
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]" role="img" aria-label={`${pct.toFixed(0)}% used`}>
        <span className="h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: TONE_COLOR[tone] }} />
      </div>
      <div className="grid grid-cols-2 gap-2 @[720px]:grid-cols-4">
        <Fact icon={PieChartIcon} label="Used" value={p.used || '—'} />
        <Fact icon={PieChartIcon} label="Free" value={p.free || '—'} />
        <Fact icon={Database01Icon} label="Available" value={p.available || '—'} />
        <Fact icon={Layers01Icon} label="Total" value={p.total || '—'} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-muted">{p.disks ? `${p.disks} disks` : 'Disks'}</span>
        {list.map((d) => (
          <Chip key={d.bay} size="sm" variant="soft">
            <span className="size-2 rounded-full" style={{ background: bayColor(d.bay) }} />
            <Chip.Label>
              Bay {d.bay} · {d.size}
            </Chip.Label>
          </Chip>
        ))}
      </div>
    </Card>
  );
}

// ── B · Ring ─────────────────────────────────────────────────────────────────

export function PoolRing({ v }: { v: NasStorageView }) {
  const p = v.nas.pool;
  if (!p) return null;
  const pct = p.usedPct;
  const n = Number(p.disks) || members(v, p).length;
  return (
    <Card className="gap-4">
      <Header p={p} />
      <div className="grid items-center gap-4 @[720px]:grid-cols-[260px_1fr]">
        {pct != null ? (
          <div className="mx-auto w-full max-w-[260px]">
            <UsageGauge value={pct} label={`of ${p.total}`} icon={Database01Icon} warn={80} bad={90} range={v.spans?.poolPct} />
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-2 @[1000px]:grid-cols-3">
          <Fact icon={Layers01Icon} label="RAID level" value={p.level.replace(/raid\s*/i, 'RAID ') || '—'} sub={p.level ? survivesWords(survives(p.level, n)) : undefined} />
          <Fact icon={Shield01Icon} label="Status" value={p.status || '—'} />
          <Fact icon={HardDriveIcon} label="Disks" value={p.disks || String(n)} />
          <Fact icon={PieChartIcon} label="Used" value={p.used || '—'} />
          <Fact icon={PieChartIcon} label="Free" value={p.free || '—'} sub={p.available && p.available !== p.free ? `${p.available} available` : undefined} />
          <Fact icon={Database01Icon} label="Total" value={p.total || '—'} />
        </div>
      </div>
    </Card>
  );
}

// ── C · RAID map ─────────────────────────────────────────────────────────────

const STRIPES = 6;
/** What each stripe of each disk holds: data, parity or a mirror copy. */
function stripeKind(level: string, disk: number, stripe: number, disks: number): 'data' | 'parity' | 'copy' {
  const r = raidN(level);
  if (r === 1) return disk === 0 ? 'data' : 'copy';
  if (r === 5) return (disks - 1 - (stripe % disks) + disks) % disks === disk ? 'parity' : 'data';
  if (r === 6) return [stripe % disks, (stripe + 1) % disks].includes(disks - 1 - disk) ? 'parity' : 'data';
  if (r === 10) return disk % 2 === 1 ? 'copy' : 'data';
  return 'data';
}

export function PoolMap({ v }: { v: NasStorageView }) {
  const p = v.nas.pool;
  if (!p) return null;
  const list = members(v, p);
  const raw = list.reduce((a, d) => a + (toTB(d.size) ?? 0), 0);
  const total = toTB(p.total);
  const used = toTB(p.used);
  const kept = raw && total ? Math.max(0, raw - total) : null;
  const pct = p.usedPct ?? (used != null && total ? (used / total) * 100 : 0);
  const tone = usedTone(pct);
  return (
    <Card className="gap-4">
      <Header p={p} />
      <div className="grid items-stretch gap-4 @[860px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="pro-soft flex flex-col gap-3 rounded-[22px] p-4">
          <div className="flex items-end justify-center gap-2.5">
            {list.map((d, i) => (
              <div key={d.bay} className="flex w-14 flex-col items-center gap-1.5">
                <div className="flex w-full flex-col gap-1 rounded-xl bg-[var(--surface)] p-1.5 shadow-sm">
                  {Array.from({ length: STRIPES }, (_, s) => {
                    const k = stripeKind(p.level, i, s, list.length);
                    return (
                      <span
                        key={s}
                        className={cn('grid h-4 place-items-center rounded-[5px] text-[9px] font-bold', k === 'parity' && 'text-[var(--background)]')}
                        style={{ background: k === 'data' ? bayColor(d.bay) : k === 'copy' ? `color-mix(in oklab, ${bayColor(list[0].bay)} 45%, transparent)` : 'var(--muted)' }}
                      >
                        {k === 'parity' ? 'P' : ''}
                      </span>
                    );
                  })}
                </div>
                <span className="text-[11px] font-semibold">Bay {d.bay}</span>
                <span className="text-[10px] text-muted tabular-nums">{d.size}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-muted">
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-sm bg-[var(--accent)]" /> Data
            </span>
            {raidN(p.level) === 5 || raidN(p.level) === 6 ? (
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-sm bg-[var(--muted)]" /> Parity
              </span>
            ) : null}
            {raidN(p.level) === 1 || raidN(p.level) === 10 ? (
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-sm bg-[color-mix(in_oklab,var(--accent)_45%,transparent)]" /> Copy
              </span>
            ) : null}
          </div>
          <p className="text-center text-[13px] font-medium">
            {p.level.replace(/raid\s*/i, 'RAID ')} · {survivesWords(survives(p.level, list.length))}
          </p>
        </div>
        <div className="flex flex-col justify-center gap-3">
          <div className="grid grid-cols-3 items-center gap-1 text-center">
            {[
              { label: 'Raw', value: raw ? fmtTB(raw) : '—', sub: `${list.length} disks` },
              { label: 'Protection', value: kept != null ? fmtTB(kept) : '—', sub: 'kept back' },
              { label: 'Usable', value: p.total || '—', sub: p.status || '' }
            ].map((x, i) => (
              <div key={x.label} className="relative flex flex-col">
                <span className="text-[12px] text-muted">{x.label}</span>
                <span className="text-[20px] font-semibold tabular-nums">{x.value}</span>
                <span className="text-[11px] text-muted">{x.sub}</span>
                {i < 2 ? <span className="absolute top-1/2 -right-1.5 text-muted">→</span> : null}
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]">
              <span className="h-full rounded-full" style={{ width: `${pct}%`, background: TONE_COLOR[tone] }} />
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 text-[13px]">
              <span>
                <span className="font-semibold tabular-nums">{p.used}</span> <span className="text-muted">used ({pct.toFixed(0)}%)</span>
              </span>
              <span>
                <span className="font-semibold tabular-nums">{p.free}</span> <span className="text-muted">free{p.available && p.available !== p.free ? ` · ${p.available} available` : ''}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
