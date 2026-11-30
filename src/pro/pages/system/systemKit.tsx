/**
 * Shared parts of the pro System and Network pages (owner, 2026-11-28: the classic sections, same
 * order, as pro cards): a titled section, a flat card, status chips in green / orange / red, a
 * gauge card with used and free rows, and the "no history" line that stands in for a chart.
 */
import type { ReactNode } from 'react';
import { Chip, Switch } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Alert02Icon, ChartLineData01Icon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { ArcGauge, loadZones, type GaugeZone } from '../../ui/bklit/GaugeChart';

export type Tone = 'success' | 'warning' | 'danger';
export const TONE_COLOR: Record<Tone, string> = { success: 'var(--success)', warning: 'var(--warning)', danger: 'var(--danger)' };
/** Green below `warn`, orange below `bad`, red from there. */
export const toneOf = (v: number, warn: number, bad: number): Tone => (v < warn ? 'success' : v < bad ? 'warning' : 'danger');

/** One part of a System or Network page: a card the user arranges with Customize page. */
export interface Part {
  id: string;
  title: string;
  node: ReactNode;
}

export function Section({ id, title, summary, icon, aside, children }: { id: string; title: string; summary?: string; icon: IconSvgElement; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className="flex scroll-mt-32 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-1">
        <HugeiconsIcon icon={icon} size={19} className="shrink-0 text-[var(--accent)]" />
        <h2 className="shrink-0 whitespace-nowrap text-[19px] font-semibold">{title}</h2>
        {summary ? <span className="min-w-0 truncate text-[15px] opacity-60">{summary}</span> : null}
        {aside ? <div className="ml-auto flex items-center gap-2">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function Card({ title, icon, aside, className, children }: { title?: string; icon?: IconSvgElement; aside?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={cn('pro-surface flex min-w-0 flex-col gap-3 rounded-[26px] p-4 sm:p-5', className)}>
      {title ? (
        <div className="flex flex-wrap items-center gap-2">
          {icon ? <HugeiconsIcon icon={icon} size={16} className="shrink-0 opacity-70" /> : null}
          <span className="text-[15px] font-semibold">{title}</span>
          {aside ? <div className="ml-auto flex flex-wrap items-center gap-2">{aside}</div> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}

export function StatusChip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <Chip size="sm" variant="soft" color={tone}>
      <HugeiconsIcon icon={tone === 'success' ? CheckmarkCircle02Icon : Alert02Icon} size={13} />
      <Chip.Label>{children}</Chip.Label>
    </Chip>
  );
}

/** One fact: a small label over a value. */
export function Fact({ icon, label, value, sub }: { icon: IconSvgElement; label: string; value: string; sub?: string }) {
  return (
    <div className="pro-soft flex min-w-0 flex-col gap-1 rounded-[20px] px-4 py-3">
      <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
        <HugeiconsIcon icon={icon} size={14} className="shrink-0" />
        <span className="truncate">{label}</span>
      </span>
      <span className={cn("line-clamp-2 break-words font-semibold leading-tight tabular-nums", value.length > 10 ? "text-[16px]" : "text-[19px]")} title={value}>{value}</span>
      {sub ? <span className="truncate text-[12px] text-muted">{sub}</span> : null}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; value?: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
      {items.map((s) => (
        <span key={s.label} className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: s.color }} />
          <span className="text-muted">{s.label}</span>
          {s.value ? <span className="font-mono font-semibold tabular-nums">{s.value}</span> : null}
        </span>
      ))}
    </div>
  );
}

export function NoHistory({ loading, height = 168 }: { loading?: boolean; height?: number }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 text-center text-[13px] text-muted" style={{ height }}>
      <HugeiconsIcon icon={ChartLineData01Icon} size={20} className="opacity-60" />
      {loading ? 'Loading history…' : 'No history for this window. Home Assistant’s recorder hasn’t kept any yet.'}
    </div>
  );
}

/** A used / free gauge card (memory, disk): the gauge, then the two rows with their share. */
export function UsageCard({ title, icon, percent, range, used, free, total, warn, bad, words, chip, children }: { title: string; icon: IconSvgElement; percent: number; range?: [number, number] | null; used: string; free: string; total?: string; warn: number; bad: number; words: [string, string, string]; chip?: ReactNode; children?: ReactNode }) {
  const tone = toneOf(percent, warn, bad);
  const row = (label: string, value: string, share: number, color: string) => (
    <div className="flex items-center gap-2 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-2.5 text-[14px]">
      <span className="size-2 rounded-full" style={{ background: color }} />
      <span className="text-muted">{label}</span>
      <span className="ml-auto font-mono font-semibold tabular-nums">{value}</span>
      <span className="w-10 text-right font-mono text-[12px] text-muted tabular-nums">{Math.round(share)}%</span>
    </div>
  );
  return (
    <Card title={title} icon={icon} aside={chip ?? <StatusChip tone={tone}>{words[tone === 'success' ? 0 : tone === 'warning' ? 1 : 2]}</StatusChip>}>
      <div className="@container mx-auto w-full max-w-[220px]">
        <ArcGauge className="w-full" value={percent} centerText={`${percent.toFixed(0)}%`} label={total ? `of ${total}` : 'used'} icon={icon} zones={loadZones(warn, bad)} range={range} />
      </div>
      <div className="flex flex-col gap-2.5">
        {used ? row('Used', used, percent, TONE_COLOR[tone]) : null}
        {free ? row('Free', free, 100 - percent, 'var(--default)') : null}
      </div>
      {children}
    </Card>
  );
}

export const timeLabel = (d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/** A status word as a tone: good words green, failing ones red, anything else orange. */
export const wordTone = (s: string): Tone =>
  /^(normal|healthy|good|pass(ed)?|online|ok|running|active|idle|connected|on)\b/i.test(s.trim()) ? 'success' : /(fail|error|crit|offline|degrad|bad|disconnected)/i.test(s) ? 'danger' : 'warning';

/** A row with an icon, a label and a HeroUI switch (Wi-Fi radios, AdGuard policies). */
export function ToggleRow({ icon, label, sub, on, onChange, disabled }: { icon: IconSvgElement; label: string; sub?: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3 py-2">
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', on ? 'bg-[color-mix(in_oklab,var(--accent)_18%,transparent)] text-[var(--accent)]' : 'pro-soft text-muted')}>
        <HugeiconsIcon icon={icon} size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{label}</span>
        {sub ? <span className="block truncate text-[12px] text-muted">{sub}</span> : null}
      </span>
      <Switch size="sm" isSelected={on} isDisabled={disabled} onChange={onChange} aria-label={label}>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
        </Switch.Content>
      </Switch>
    </div>
  );
}

/** A percentage gauge (Live load dial) filling its column; zones default to load zones at warn / bad. */
export function UsageGauge({ value, label, icon, warn = 60, bad = 85, text, zones, range }: { value: number; label: string; icon: IconSvgElement; warn?: number; bad?: number; text?: string; zones?: readonly GaugeZone[]; range?: [number, number] | null }) {
  return (
    <div className="@container w-full min-w-0">
      <ArcGauge className="w-full" value={value} centerText={text ?? `${value.toFixed(0)}%`} label={label} icon={icon} zones={zones ?? loadZones(warn, bad)} range={range} />
    </div>
  );
}
