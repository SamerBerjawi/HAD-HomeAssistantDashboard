/**
 * NAS overview, batch 2 of the System & Network studio: "Throughput" and "Fans & power", three
 * concepts each. Every field of classic: LAN download / upload, physical disk read / write and
 * logical volume read / write, live and over the window; the fan status, processor and case fan
 * speeds, and the fan and power mode selects (changed through `v.act`; the studio does nothing).
 */
import { useState } from 'react';
import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { ArrowDataTransferVerticalIcon, DashboardSpeed01Icon, DatabaseIcon, Download04Icon, Fan01Icon, FlashIcon, HardDriveIcon, Leaf01Icon, Upload04Icon, VolumeLowIcon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { LineChart } from '../../../ui/bklit/LineChart';
import type { NasModel, NasSelect, NasStorageView } from '../../../lib/system/nas';
import { Card, Legend, NoHistory, StatusChip, wordTone } from '../systemKit';

type Flow = 'net' | 'disk' | 'vol';
const FLOWS: Record<Flow, { title: string; icon: IconSvgElement; lines: { key: string; label: string; icon: IconSvgElement }[]; live: (m: NasModel) => [string, string] }> = {
  net: { title: 'Network', icon: ArrowDataTransferVerticalIcon, lines: [{ key: 'netDown', label: 'Download', icon: Download04Icon }, { key: 'netUp', label: 'Upload', icon: Upload04Icon }], live: (m) => [m.net.down, m.net.up] },
  disk: { title: 'Disks', icon: HardDriveIcon, lines: [{ key: 'diskRead', label: 'Read', icon: Download04Icon }, { key: 'diskWrite', label: 'Write', icon: Upload04Icon }], live: (m) => [m.disk.read, m.disk.write] },
  vol: { title: 'Volume', icon: DatabaseIcon, lines: [{ key: 'volRead', label: 'Read', icon: Download04Icon }, { key: 'volWrite', label: 'Write', icon: Upload04Icon }], live: (m) => [m.volumeRate.read, m.volumeRate.write] }
};
const COLORS = ['var(--accent)', 'var(--warning)'];
const mbs = (v: number) => `${v.toFixed(1)} MB/s`;
const seriesOf = (f: Flow) => FLOWS[f].lines.map((l, i) => ({ key: l.key, label: l.label, color: COLORS[i] }));
const drawn = (v: NasStorageView, f: Flow) => v.rateHistory.some((p) => FLOWS[f].lines.some((l) => p.values[l.key] != null));

function FlowChart({ v, f, height }: { v: NasStorageView; f: Flow; height?: number }) {
  return drawn(v, f) ? <LineChart data={v.rateHistory} series={seriesOf(f)} height={height} formatValue={mbs} ariaLabel={`${FLOWS[f].title} history`} /> : <NoHistory height={height ?? 120} />;
}

// ── Throughput · A · Three charts ───────────────────────────────────────────

export function ThroughputCards({ v }: { v: NasStorageView }) {
  return (
    <div className="grid gap-3 @[1000px]:grid-cols-3">
      {(Object.keys(FLOWS) as Flow[]).map((f) => (
        <Card key={f} title={FLOWS[f].title} icon={FLOWS[f].icon}>
          <Legend items={FLOWS[f].lines.map((l, i) => ({ label: l.label, value: FLOWS[f].live(v.nas)[i] || '—', color: COLORS[i] }))} />
          <FlowChart v={v} f={f} height={130} />
        </Card>
      ))}
    </div>
  );
}

// ── Throughput · B · Switcher ───────────────────────────────────────────────

export function ThroughputSwitcher({ v }: { v: NasStorageView }) {
  const [f, setF] = useState<Flow>('net');
  return (
    <Card className="gap-4">
      <div className="grid grid-cols-1 gap-2 @[640px]:grid-cols-3">
        {(Object.keys(FLOWS) as Flow[]).map((k) => {
          const on = k === f;
          const live = FLOWS[k].live(v.nas);
          return (
            <Button key={k} variant={on ? 'primary' : 'secondary'} aria-pressed={on} className="h-auto w-full flex-col items-start gap-1.5 rounded-[20px] px-4 py-3 text-left" onPress={() => setF(k)}>
              <span className="flex items-center gap-1.5 text-[13px] font-medium opacity-80">
                <HugeiconsIcon icon={FLOWS[k].icon} size={15} />
                {FLOWS[k].title}
              </span>
              <span className="flex flex-wrap gap-x-4 gap-y-0.5">
                {FLOWS[k].lines.map((l, i) => (
                  <span key={l.key} className="flex items-center gap-1 font-mono text-[15px] font-semibold tabular-nums">
                    <HugeiconsIcon icon={l.icon} size={14} className="opacity-70" />
                    {live[i] || '—'}
                  </span>
                ))}
              </span>
            </Button>
          );
        })}
      </div>
      <Legend items={seriesOf(f).map((s) => ({ label: s.label, color: s.color }))} />
      <FlowChart key={f} v={v} f={f} height={220} />
    </Card>
  );
}

// ── Throughput · C · Sparklines ─────────────────────────────────────────────

export function ThroughputRows({ v }: { v: NasStorageView }) {
  return (
    <Card title="Throughput" icon={FlashIcon}>
      <div className="flex flex-col divide-y divide-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
        {(Object.keys(FLOWS) as Flow[]).map((f) => {
          const live = FLOWS[f].live(v.nas);
          return (
            <div key={f} className="grid items-center gap-3 py-3 first:pt-0 last:pb-0 @[640px]:grid-cols-[220px_1fr]">
              <div className="flex flex-col gap-1">
                <span className="flex items-center gap-1.5 text-[14px] font-semibold">
                  <HugeiconsIcon icon={FLOWS[f].icon} size={16} className="opacity-70" />
                  {FLOWS[f].title}
                </span>
                {FLOWS[f].lines.map((l, i) => (
                  <span key={l.key} className="flex items-center gap-1.5 text-[13px]">
                    <span className="size-2 rounded-full" style={{ background: COLORS[i] }} />
                    <span className="w-16 text-muted">{l.label}</span>
                    <span className="font-mono font-semibold tabular-nums">{live[i] || '—'}</span>
                  </span>
                ))}
              </div>
              <FlowChart v={v} f={f} height={72} />
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// ── Fans & power: shared ────────────────────────────────────────────────────

const MODE_NOTE: Record<string, string> = {
  quiet: 'Slowest fans; the disks run warmer',
  standard: 'Balances noise and cooling',
  'full speed': 'Coolest and loudest',
  performance: 'Fastest; uses the most power',
  balanced: 'Fast when busy, saves power when idle',
  'power saving': 'Slowest; uses the least power'
};
const MODE_ICON: Record<string, IconSvgElement> = { quiet: VolumeLowIcon, standard: Fan01Icon, 'full speed': DashboardSpeed01Icon, performance: DashboardSpeed01Icon, balanced: FlashIcon, 'power saving': Leaf01Icon };
const fanSpeeds = (m: NasModel) => [
  { label: 'Processor fan', rpm: m.fans.cpu },
  { label: 'Case fan', rpm: m.fans.device }
].filter((f) => f.rpm);

function ModeToggle({ v, label, icon, sel }: { v: NasStorageView; label: string; icon: IconSvgElement; sel: NasSelect }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
        <HugeiconsIcon icon={icon} size={14} />
        {label}
      </span>
      {sel.options.length ? (
        <ToggleButtonGroup aria-label={label} size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([sel.value])} onSelectionChange={(k) => v.act?.choose(sel.entityId, String([...k][0]))} className="flex-wrap">
          {sel.options.map((o) => (
            <ToggleButton key={o} id={o} className="gap-1.5 text-[13px]">
              <HugeiconsIcon icon={MODE_ICON[o.toLowerCase()] ?? icon} size={14} />
              {o}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      ) : (
        <span className="text-[15px] font-semibold">{sel.value}</span>
      )}
    </div>
  );
}

const Overall = ({ m }: { m: NasModel }) => (m.fans.overall ? <StatusChip tone={wordTone(m.fans.overall.replace(/^(normal|fast)$/i, 'ok'))}>{`Fans ${m.fans.overall.toLowerCase()}`}</StatusChip> : null);

// ── Fans & power · A · Controls ─────────────────────────────────────────────

export function FansControls({ v }: { v: NasStorageView }) {
  const m = v.nas;
  return (
    <Card title="Fans and power" icon={Fan01Icon} aside={<Overall m={m} />}>
      {fanSpeeds(m).length ? <Legend items={fanSpeeds(m).map((f) => ({ label: f.label, value: f.rpm, color: 'var(--success)' }))} /> : null}
      <div className="grid gap-4 @[640px]:grid-cols-2">
        {m.fanMode ? <ModeToggle v={v} label="Fan mode" icon={Fan01Icon} sel={m.fanMode} /> : null}
        {m.powerMode ? <ModeToggle v={v} label="Power mode" icon={DashboardSpeed01Icon} sel={m.powerMode} /> : null}
      </div>
    </Card>
  );
}

// ── Fans & power · B · Fan dials ────────────────────────────────────────────

/** A fan that turns at a pace set by its RPM (still under reduced motion). */
function Spinner({ rpm }: { rpm: string }) {
  const n = Number(/\d+/.exec(rpm.replace(/,/g, ''))?.[0] ?? 0);
  const secs = n > 0 ? Math.max(0.3, 1800 / n) : 0;
  return (
    <span className="grid size-16 place-items-center rounded-full bg-[color-mix(in_oklab,var(--success)_14%,transparent)] text-[var(--success)]">
      <HugeiconsIcon icon={Fan01Icon} size={34} className={cn(secs ? 'animate-spin motion-reduce:animate-none' : '')} style={secs ? { animationDuration: `${secs}s` } : undefined} />
    </span>
  );
}

export function FansDials({ v }: { v: NasStorageView }) {
  const m = v.nas;
  const fans = fanSpeeds(m);
  return (
    <div className="grid gap-3 @[860px]:grid-cols-[1fr_1fr]">
      <Card title="Fans" icon={Fan01Icon} aside={<Overall m={m} />}>
        {fans.length ? (
          <div className="grid grid-cols-2 gap-3">
            {fans.map((f) => (
              <div key={f.label} className="flex flex-col items-center gap-2 text-center">
                <Spinner rpm={f.rpm} />
                <span className="font-mono text-[20px] font-semibold tabular-nums">{f.rpm}</span>
                <span className="text-[12px] text-muted">{f.label}</span>
              </div>
            ))}
          </div>
        ) : (
          <span className="text-[13px] text-muted">The integration doesn’t report the fan speeds.</span>
        )}
      </Card>
      <Card title="Modes" icon={DashboardSpeed01Icon}>
        {m.fanMode ? <ModeToggle v={v} label="Fan mode" icon={Fan01Icon} sel={m.fanMode} /> : null}
        {m.powerMode ? <ModeToggle v={v} label="Power mode" icon={DashboardSpeed01Icon} sel={m.powerMode} /> : null}
      </Card>
    </div>
  );
}

// ── Fans & power · C · Profiles ─────────────────────────────────────────────

function Profiles({ v, label, icon, sel }: { v: NasStorageView; label: string; icon: IconSvgElement; sel: NasSelect }) {
  if (!sel.options.length) {
    return (
      <span className="flex items-center gap-1.5 text-[14px]">
        <HugeiconsIcon icon={icon} size={15} className="opacity-70" />
        {label}: <b className="font-semibold">{sel.value}</b>
      </span>
    );
  }
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={label}>
      <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
        <HugeiconsIcon icon={icon} size={14} />
        {label}
      </span>
      <div className="grid gap-2 @[560px]:grid-cols-3">
        {sel.options.map((o) => {
          const on = o === sel.value;
          return (
            <Button key={o} aria-pressed={on} variant={on ? 'primary' : 'secondary'} className="h-auto w-full flex-col items-start gap-1 rounded-[20px] px-4 py-3 text-left whitespace-normal" onPress={() => v.act?.choose(sel.entityId, o)}>
              <span className="flex items-center gap-1.5 text-[14px] font-semibold">
                <HugeiconsIcon icon={MODE_ICON[o.toLowerCase()] ?? icon} size={16} />
                {o}
              </span>
              {MODE_NOTE[o.toLowerCase()] ? <span className="text-[12px] font-normal opacity-75">{MODE_NOTE[o.toLowerCase()]}</span> : null}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

export function FansProfiles({ v }: { v: NasStorageView }) {
  const m = v.nas;
  const fans = fanSpeeds(m);
  return (
    <Card title="Fans and power" icon={Fan01Icon} aside={<Overall m={m} />}>
      {m.fanMode ? <Profiles v={v} label="Fan mode" icon={Fan01Icon} sel={m.fanMode} /> : null}
      {m.powerMode ? <Profiles v={v} label="Power mode" icon={DashboardSpeed01Icon} sel={m.powerMode} /> : null}
      {fans.length ? (
        <span className="flex flex-wrap gap-x-4 gap-y-1 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-3 text-[13px]">
          {fans.map((f) => (
            <span key={f.label} className="flex items-center gap-1.5">
              <HugeiconsIcon icon={Fan01Icon} size={14} className="text-[var(--success)]" />
              <span className="text-muted">{f.label}</span>
              <span className="font-mono font-semibold">{f.rpm}</span>
            </span>
          ))}
        </span>
      ) : null}
    </Card>
  );
}
