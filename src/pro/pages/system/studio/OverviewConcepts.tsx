/**
 * NAS overview, batch 2 of the System & Network studio: "Status & controls" and "Processor & memory",
 * three concepts each. Every field of classic's NAS overview: name, model, UGOS, serial, owner, type,
 * bays, server status and message, temperature and its message, runtime, last boot, the power
 * buttons (wake, adopt, restart, shut down); processor model, cores, threads, clock, use and
 * temperature; memory used, free, cache, usable and total. Buttons go through `v.act` (the live
 * page asks first); in the studio they do nothing.
 */
import { Button, Chip } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Add01Icon, Clock01Icon, CpuIcon, DashboardSpeed01Icon, InformationCircleIcon, PowerIcon, RamMemoryIcon, Refresh01Icon, ServerStack01Icon, SunriseIcon, Tag01Icon, ThermometerIcon, UserIcon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import type { NasModel, NasStorageView } from '../../../lib/system/nas';
import { Card, Fact, StatusChip, TONE_COLOR, UsageGauge, toneOf, wordTone, type Tone } from '../systemKit';
import { Row } from './storageKit';

type Action = { id: string; label: string; title: string; body: string; icon: IconSvgElement; danger?: boolean };

/** The NAS's power buttons, in classic's order, with what each one does. */
export function nasActions(nas: NasModel): Action[] {
  const b = nas.buttons;
  return [
    b.wake && { id: b.wake, label: 'Wake', title: 'Wake the NAS?', body: 'Sends a wake-on-LAN packet.', icon: SunriseIcon },
    b.adopt && { id: b.adopt, label: 'Adopt disks', title: 'Adopt the stand-alone disks?', body: 'Takes in disks not in a pool yet.', icon: Add01Icon },
    b.reboot && { id: b.reboot, label: 'Restart', title: 'Restart the NAS?', body: 'Shares and apps stop for a few minutes.', icon: Refresh01Icon },
    b.shutdown && { id: b.shutdown, label: 'Shut down', title: 'Shut the NAS down?', body: 'Off until started on the NAS or woken.', icon: PowerIcon, danger: true }
  ].filter((a): a is Action => !!a);
}

const tempPct = (t: number) => Math.min(100, (t / 90) * 100);
const tempRange = (r: [number, number] | null | undefined): [number, number] | null => (r ? [tempPct(r[0]), tempPct(r[1])] : null);
const tempTone = (t: number): Tone => toneOf(t, 60, 75);
const tempWord = (t: number) => ['Cool', 'Warm', 'Hot'][['success', 'warning', 'danger'].indexOf(tempTone(t))];
const loadWord = (v: number, warn = 60, bad = 85) => ['Optimal', 'Elevated', 'High'][['success', 'warning', 'danger'].indexOf(toneOf(v, warn, bad))];
const join = (...parts: unknown[]) => parts.filter(Boolean).join(' · ');

function ActionButtons({ v, className }: { v: NasStorageView; className?: string }) {
  const acts = nasActions(v.nas);
  if (!acts.length) return null;
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {acts.map((a) => (
        <Button key={a.id} size="sm" variant={a.danger ? 'danger-soft' : 'secondary'} className="gap-1.5 rounded-full" onPress={() => v.act?.press(a.id)}>
          <HugeiconsIcon icon={a.icon} size={15} />
          {a.label}
        </Button>
      ))}
    </div>
  );
}

/** The NAS's front: one slot per bay, lit where a disk sits. */
function NasFront({ nas }: { nas: NasModel }) {
  const bays = Math.max(nas.bays ?? 0, ...nas.disks.map((d) => d.bay), 1);
  return (
    <div className="flex w-[120px] shrink-0 flex-col gap-1.5 rounded-[18px] bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)] p-2.5" role="img" aria-label={`${nas.disks.length} of ${bays} bays in use`}>
      {Array.from({ length: bays }, (_, i) => {
        const d = nas.disks.find((x) => x.bay === i + 1);
        return (
          <div key={i} className={cn('flex h-5 items-center justify-end rounded-md px-1.5', d ? 'bg-[color-mix(in_oklab,var(--foreground)_14%,transparent)]' : 'border border-dashed border-[color-mix(in_oklab,var(--foreground)_18%,transparent)]')}>
            {d ? <span className="size-1.5 rounded-full" style={{ background: TONE_COLOR[wordTone(d.status || d.smart)] }} /> : null}
          </div>
        );
      })}
      <span className="mt-1 text-center font-mono text-[10px] text-muted">{nas.model || 'NAS'}</span>
    </div>
  );
}

// ── Status & controls · A · Nameplate ───────────────────────────────────────

export function StatusNameplate({ v }: { v: NasStorageView }) {
  const m = v.nas;
  return (
    <Card className="gap-4">
      <div className="flex flex-col gap-4 @[560px]:flex-row @[560px]:items-center">
        <NasFront nas={m} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[22px] font-semibold">{m.name || 'NAS'}</span>
            {m.status ? <StatusChip tone={wordTone(m.status)}>{m.status}</StatusChip> : null}
          </div>
          <span className="text-[13px] text-muted">{join(m.model, m.os, m.bays && `${m.bays} bays`)}</span>
          {m.message ? <span className="text-[14px]">{m.message}</span> : null}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 @[720px]:grid-cols-4">
        <Fact icon={Clock01Icon} label="Running for" value={m.runtime || '—'} sub={m.lastBoot ? `Booted ${m.lastBoot}` : undefined} />
        <Fact icon={ThermometerIcon} label="Temperature" value={m.temp != null ? `${m.temp.toFixed(0)} °C` : '—'} sub={m.tempMessage || undefined} />
        <Fact icon={Tag01Icon} label="Serial" value={m.serial || '—'} />
        <Fact icon={UserIcon} label="Owner" value={m.owner || '—'} sub={m.type || undefined} />
      </div>
      <ActionButtons v={v} className="border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-3" />
    </Card>
  );
}

// ── Status & controls · B · Status line (owner's pick, with A's NAS front) ──

export function StatusLine({ v }: { v: NasStorageView }) {
  const m = v.nas;
  const tone = wordTone(m.status);
  const about: [string, string][] = [
    ['Model', join(m.model, m.bays && `${m.bays} bays`)],
    ['UGOS', m.os],
    ['Serial', m.serial],
    ['Owner', m.owner],
    ['Type', m.type],
    ['Last boot', m.lastBoot]
  ];
  return (
    <Card className="gap-4">
      <div className="flex flex-col gap-4 @[560px]:flex-row @[560px]:items-start @[560px]:gap-5">
        <NasFront nas={m} />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <span className="flex min-w-0 items-center gap-3">
          <span className="relative flex size-3">
            <span className="absolute inline-flex size-full animate-ping rounded-full opacity-40 motion-reduce:animate-none" style={{ background: TONE_COLOR[tone] }} />
            <span className="relative inline-flex size-3 rounded-full" style={{ background: TONE_COLOR[tone] }} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-[18px] font-semibold">
              {m.name || 'NAS'} · {m.status || 'Unknown'}
            </span>
            {m.message ? <span className="truncate text-[13px] text-muted">{m.message}</span> : null}
          </span>
        </span>
        <span className="ml-auto flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
          {m.runtime ? (
            <span className="flex items-center gap-1.5">
              <HugeiconsIcon icon={Clock01Icon} size={14} className="text-muted" />
              Up <b className="font-semibold">{m.runtime}</b>
            </span>
          ) : null}
          {m.temp != null ? (
            <span className="flex items-center gap-1.5">
              <HugeiconsIcon icon={ThermometerIcon} size={14} style={{ color: TONE_COLOR[tempTone(m.temp)] }} />
              <b className="font-semibold">{m.temp.toFixed(0)} °C</b> {m.tempMessage || tempWord(m.temp)}
            </span>
          ) : null}
        </span>
      </div>
      <div className="grid gap-x-6 @[720px]:grid-cols-2">
        {about
          .filter(([, val]) => val)
          .map(([k, val]) => (
            <Row key={k} label={k}>
              {k === 'Serial' ? <span className="font-mono">{val}</span> : val}
            </Row>
          ))}
      </div>
      <ActionButtons v={v} />
        </div>
      </div>
    </Card>
  );
}

// ── Status & controls · C · Health story ────────────────────────────────────

export function StatusStory({ v }: { v: NasStorageView }) {
  const m = v.nas;
  const acts = nasActions(m);
  const sentence = [
    m.status ? `${m.name || 'The NAS'} is ${m.status.toLowerCase()}` : m.name || 'The NAS',
    m.runtime && ` and has run for ${m.runtime}`,
    m.lastBoot && ` (since ${m.lastBoot})`,
    '.',
    m.temp != null && ` It is ${m.temp.toFixed(0)} °C, ${(m.tempMessage || tempWord(m.temp)).toLowerCase()}.`
  ]
    .filter(Boolean)
    .join('');
  return (
    <div className="grid gap-3 @[860px]:grid-cols-[3fr_2fr]">
      <Card className="gap-4">
        <span className="flex items-center gap-2 text-[13px] text-muted">
          <HugeiconsIcon icon={ServerStack01Icon} size={16} />
          {join(m.model, m.os)}
        </span>
        <p className="text-[22px] leading-snug font-semibold text-balance">{sentence}</p>
        {m.message ? (
          <span className="flex items-center gap-2 text-[14px]">
            <HugeiconsIcon icon={InformationCircleIcon} size={16} style={{ color: TONE_COLOR[wordTone(m.status)] }} />
            {m.message}
          </span>
        ) : null}
        <div className="flex flex-col">
          {m.serial ? <Row label="Serial">{<span className="font-mono">{m.serial}</span>}</Row> : null}
          {m.owner || m.type ? <Row label="Owner">{join(m.owner, m.type)}</Row> : null}
          {m.bays ? <Row label="Bays">{`${m.disks.length} of ${m.bays} in use`}</Row> : null}
        </div>
      </Card>
      {acts.length ? (
        <Card title="Power" icon={PowerIcon}>
          <div className="grid grid-cols-2 gap-2">
            {acts.map((a) => (
              <Button key={a.id} variant={a.danger ? 'danger-soft' : 'secondary'} className="h-auto w-full flex-col items-start gap-1 rounded-[20px] px-4 py-3 text-left whitespace-normal" onPress={() => v.act?.press(a.id)}>
                <span className="flex items-center gap-1.5 text-[14px] font-semibold">
                  <HugeiconsIcon icon={a.icon} size={16} />
                  {a.label}
                </span>
                <span className="text-[12px] font-normal opacity-75">{a.body}</span>
              </Button>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

// ── Processor & memory: shared ──────────────────────────────────────────────

/** "2.5 GB" / "512 MB" → GB. */
function gb(text: string): number | null {
  const m = /([\d.]+)\s*(TB|GB|MB|KB)?/i.exec(text);
  if (!m) return null;
  const n = Number(m[1]);
  const u = (m[2] || 'GB').toUpperCase();
  return u === 'TB' ? n * 1024 : u === 'MB' ? n / 1024 : u === 'KB' ? n / 1048576 : n;
}

const MEM = [
  { key: 'ramUsed', label: 'Used', color: 'var(--accent)' },
  { key: 'ramCache', label: 'Cache', color: 'var(--warning)' },
  { key: 'ramFree', label: 'Free', color: 'color-mix(in oklab, var(--foreground) 14%, transparent)' }
] as const;

/** Used / cache / free as one bar, with the numbers under it. */
function MemoryBar({ m, height = 12 }: { m: NasModel; height?: number }) {
  const parts = MEM.map((p) => ({ ...p, text: m[p.key], gb: gb(m[p.key]) ?? 0 })).filter((p) => p.text);
  const total = gb(m.ramTotal) || parts.reduce((a, p) => a + p.gb, 0);
  if (!total || !parts.length) return null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex w-full gap-0.5 overflow-hidden rounded-full" style={{ height }} role="img" aria-label={parts.map((p) => `${p.label} ${p.text}`).join(', ')}>
        {parts.map((p) => (
          <span key={p.key} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(p.gb / total) * 100}%`, background: p.color }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
        {parts.map((p) => (
          <span key={p.key} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: p.color }} />
            <span className="text-muted">{p.label}</span>
            <span className="font-mono font-semibold">{p.text}</span>
          </span>
        ))}
        {m.ramUsable ? <span className="text-muted">{m.ramUsable} usable</span> : null}
        {m.ramTotal ? <span className="ml-auto font-mono font-semibold">{m.ramTotal} total</span> : null}
      </div>
    </div>
  );
}

const specChips = (m: NasModel) =>
  [
    m.cores && { icon: CpuIcon, text: `${m.cores} cores` },
    m.threads && { icon: CpuIcon, text: `${m.threads} threads` },
    m.speed && { icon: DashboardSpeed01Icon, text: m.speed }
  ].filter((c): c is { icon: IconSvgElement; text: string } => !!c);

function Specs({ m }: { m: NasModel }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {specChips(m).map((c) => (
        <Chip key={c.text} size="sm" variant="soft">
          <HugeiconsIcon icon={c.icon} size={12} />
          <Chip.Label>{c.text}</Chip.Label>
        </Chip>
      ))}
    </span>
  );
}

// ── Processor & memory · A · Three dials ────────────────────────────────────

export function ComputeDials({ v }: { v: NasStorageView }) {
  const m = v.nas;
  return (
    <Card title="Processor and memory" icon={CpuIcon} aside={<Specs m={m} />}>
      <div className="grid grid-cols-3 gap-2">
        {m.cpu != null ? <UsageGauge value={m.cpu} label="Processor" icon={CpuIcon} /> : <span />}
        {m.temp != null ? <UsageGauge value={tempPct(m.temp)} text={`${m.temp.toFixed(0)}°C`} label="Temperature" icon={ThermometerIcon} warn={(60 / 90) * 100} bad={(75 / 90) * 100} /> : <span />}
        {m.ram != null ? <UsageGauge value={m.ram} label="Memory" icon={RamMemoryIcon} warn={70} bad={90} /> : <span />}
      </div>
      {m.cpuModel ? <span className="text-center text-[13px] text-muted">{m.cpuModel}</span> : null}
      <MemoryBar m={m} height={8} />
    </Card>
  );
}

// ── Processor & memory · B · Spec sheet ─────────────────────────────────────

export function ComputeSheet({ v }: { v: NasStorageView }) {
  const m = v.nas;
  return (
    <div className="grid gap-3 @[860px]:grid-cols-2">
      <Card title={m.cpuModel || 'Processor'} icon={CpuIcon} aside={m.cpu != null ? <StatusChip tone={toneOf(m.cpu, 60, 85)}>{loadWord(m.cpu)}</StatusChip> : null}>
        <Specs m={m} />
        <div className="grid grid-cols-2 gap-2">
          {m.cpu != null ? <UsageGauge value={m.cpu} label="Use" icon={CpuIcon} range={v.spans?.cpu} /> : null}
          {m.temp != null ? <UsageGauge value={tempPct(m.temp)} text={`${m.temp.toFixed(0)}°C`} label={m.tempMessage.length <= 12 && m.tempMessage ? m.tempMessage : tempWord(m.temp)} icon={ThermometerIcon} warn={(60 / 90) * 100} bad={(75 / 90) * 100} range={tempRange(v.spans?.temp)} /> : null}
        </div>
      </Card>
      <Card title="Memory" icon={RamMemoryIcon} aside={m.ram != null ? <StatusChip tone={toneOf(m.ram, 70, 90)}>{loadWord(m.ram, 70, 90)}</StatusChip> : null}>
        <div className="grid items-center gap-3 @[420px]:grid-cols-[1fr_1.3fr]">
          {m.ram != null ? <UsageGauge value={m.ram} label={m.ramTotal ? `of ${m.ramTotal}` : 'used'} icon={RamMemoryIcon} warn={70} bad={90} range={v.spans?.ram} /> : null}
          <div className="flex flex-col">
            {[
              ['Used', m.ramUsed],
              ['Cache', m.ramCache],
              ['Free', m.ramFree],
              ['Usable', m.ramUsable],
              ['Total', m.ramTotal]
            ]
              .filter(([, val]) => val)
              .map(([k, val]) => (
                <Row key={k} label={k}>
                  <span className="font-mono">{val}</span>
                </Row>
              ))}
          </div>
        </div>
        <MemoryBar m={m} height={8} />
      </Card>
    </div>
  );
}

// ── Processor & memory · C · Bars ───────────────────────────────────────────

export function Meter({ icon, label, value, text, tone, word }: { icon: IconSvgElement; label: string; value: number; text: string; tone: Tone; word: string }) {
  return (
    <div className="grid grid-cols-[110px_1fr_auto] items-center gap-3 @[560px]:grid-cols-[150px_1fr_150px]">
      <span className="flex items-center gap-1.5 text-[14px] font-medium">
        <HugeiconsIcon icon={icon} size={16} className="opacity-70" />
        {label}
      </span>
      <span className="h-3 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]" role="img" aria-label={`${label} ${text}`}>
        <span className="block h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${Math.min(100, value)}%`, background: TONE_COLOR[tone] }} />
      </span>
      <span className="flex items-baseline justify-end gap-2">
        <span className="font-mono text-[15px] font-semibold tabular-nums">{text}</span>
        <span className="hidden text-[12px] @[560px]:inline" style={{ color: TONE_COLOR[tone] }}>
          {word}
        </span>
      </span>
    </div>
  );
}

export function ComputeBars({ v }: { v: NasStorageView }) {
  const m = v.nas;
  return (
    <Card title="Processor and memory" icon={CpuIcon}>
      <div className="flex flex-col gap-3">
        {m.cpu != null ? <Meter icon={CpuIcon} label="Processor" value={m.cpu} text={`${m.cpu.toFixed(0)}%`} tone={toneOf(m.cpu, 60, 85)} word={loadWord(m.cpu)} /> : null}
        {m.temp != null ? <Meter icon={ThermometerIcon} label="Temperature" value={tempPct(m.temp)} text={`${m.temp.toFixed(0)} °C`} tone={tempTone(m.temp)} word={m.tempMessage.length <= 12 && m.tempMessage ? m.tempMessage : tempWord(m.temp)} /> : null}
        {m.ram != null ? <Meter icon={RamMemoryIcon} label="Memory" value={m.ram} text={`${m.ram.toFixed(0)}%`} tone={toneOf(m.ram, 70, 90)} word={loadWord(m.ram, 70, 90)} /> : null}
      </div>
      <div className="border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-3">
        <MemoryBar m={m} />
      </div>
      <div className="grid grid-cols-2 gap-2 @[720px]:grid-cols-4">
        <Fact icon={CpuIcon} label="Processor" value={m.cpuModel || '—'} />
        <Fact icon={CpuIcon} label="Cores / threads" value={join(m.cores, m.threads) || '—'} />
        <Fact icon={DashboardSpeed01Icon} label="Clock" value={m.speed || '—'} />
        <Fact icon={RamMemoryIcon} label="Usable memory" value={m.ramUsable || '—'} />
      </div>
    </Card>
  );
}
