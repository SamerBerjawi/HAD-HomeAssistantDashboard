/**
 * Pro-UI GaugeChart & GridBalanceBar. Every arc gauge is the standard Pro dial (`BandDial`, the
 * Areas Reading "Gauge", owner 2026-11-28): a half-dial with the good range in green and a needle
 * at the value in the colour of the zone it is in; the value under it and the label below in that
 * colour. Zones are on 0–100; the good range is the zone(s) coloured `GOOD`.
 */
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { PlugSocketIcon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { BandDial } from '../BandDial';

export interface GaugeZone {
  from: number;
  to: number;
  color: string;
}
const GOOD = 'var(--success)';

/** Load zones on 0–100: good to `warn`, orange to `bad`, red beyond. */
export function loadZones(warn = 60, bad = 85): GaugeZone[] {
  return [
    { from: 0, to: warn, color: GOOD },
    { from: warn, to: bad, color: 'var(--warning)' },
    { from: bad, to: 100, color: 'var(--danger)' }
  ];
}
/** The same, for values where higher is better (a speed against the plan): red low, good high. */
export function goodZones(bad = 50, warn = 80): GaugeZone[] {
  return [
    { from: 0, to: bad, color: 'var(--danger)' },
    { from: bad, to: warn, color: 'var(--warning)' },
    { from: warn, to: 100, color: GOOD }
  ];
}
/** One colour, no good range, for gauges that measure a share, not a load. */
export const solidZone = (color: string): GaugeZone[] => [{ from: 0, to: 100, color }];

interface ArcGaugeProps {
  mode?: 'percent' | 'bipolar';
  /** Percentage 0–100 when `mode="percent"`, or signed ratio -1..+1 when `mode="bipolar"`. */
  value: number;
  centerText: string;
  label: string;
  icon: IconSvgElement;
  /** Zones on 0–100 (percent mode). Default: load zones 60 / 85. */
  zones?: readonly GaugeZone[];
  compact?: boolean;
  className?: string;
}

const BIPOLAR_ZONES: GaugeZone[] = [
  { from: 0, to: 50, color: 'var(--energy-export)' },
  { from: 50, to: 100, color: 'var(--accent)' }
];

/** The colour of the zone a value sits in. */
const zoneColor = (zones: readonly GaugeZone[], v: number) => (zones.find((z) => v >= z.from && v <= z.to) ?? zones[zones.length - 1]).color;
/** The good range: the span of the zones coloured GOOD. */
function goodBand(zones: readonly GaugeZone[]): [number, number] | null {
  const good = zones.filter((z) => z.color === GOOD);
  return good.length && good.length < zones.length ? [Math.min(...good.map((z) => z.from)), Math.max(...good.map((z) => z.to))] : null;
}

export function ArcGauge({ mode = 'percent', value, centerText, label, icon, zones, compact = false, className }: ArcGaugeProps) {
  const bipolar = mode === 'bipolar';
  const dial = bipolar ? (Math.max(-1, Math.min(1, value)) + 1) * 50 : Math.max(0, Math.min(100, value));
  const z = bipolar ? BIPOLAR_ZONES : (zones ?? loadZones());
  const hue = zoneColor(z, dial);
  const kwhMatch = /^(.*?\d)\s*(kWh|MWh|Wh)$/i.exec(centerText.trim());

  return (
    <div role="img" aria-label={`${label}: ${centerText}`} className={cn('flex min-w-0 flex-col items-center text-center', className)}>
      <div className={cn('flex w-full flex-col items-center', compact ? 'max-w-[150px]' : 'max-w-[200px]')}>
        <BandDial value={dial} band={bipolar ? null : goodBand(z)} hue={hue} px={120} fluid />
        <span className={cn('-mt-[18%] font-semibold tracking-tight text-foreground tabular-nums leading-none', compact ? 'text-[18px]' : 'text-[24px]')}>
          {kwhMatch ? kwhMatch[1] : centerText}
          {kwhMatch ? <span className="ml-0.5 text-[11px] font-medium text-muted">{kwhMatch[2]}</span> : null}
        </span>
        <span className="mt-1.5 inline-flex max-w-full items-center justify-center gap-1 text-[12px] leading-tight font-semibold" style={{ color: hue }}>
          <HugeiconsIcon icon={icon} size={13} className="shrink-0" />
          <span className="truncate">{label}</span>
        </span>
      </div>
    </div>
  );
}

/** The recipe's card: title with a note on the right, the dial, then now / average / peak. */
export function GaugeCard({ title, icon, meta, stats, className, children }: { title: string; icon: IconSvgElement; meta?: React.ReactNode; stats: { label: string; value: string }[]; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('pro-surface flex w-full min-w-0 flex-col gap-3 rounded-[26px] p-4 sm:p-5', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[15px] font-semibold">
          <HugeiconsIcon icon={icon} size={16} className="shrink-0 self-center opacity-70" />
          {title}
        </span>
        {meta ? <span className="shrink-0 text-xs text-muted">{meta}</span> : null}
      </div>
      <div className="@container mx-auto w-full max-w-[280px]">{children}</div>
      <dl className="grid grid-cols-3 gap-2 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-3">
        {stats.map((s) => (
          <div key={s.label} className="flex min-w-0 flex-col gap-0.5">
            <dt className="truncate text-xs text-muted">{s.label}</dt>
            <dd className="text-sm font-medium tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

interface GridBalanceBarProps {
  importKwh: number;
  exportKwh: number;
  netKwh: number;
  className?: string;
}

export function GridBalanceBar({ importKwh, exportKwh, netKwh, className }: GridBalanceBarProps) {
  const maxSide = Math.max(0.5, importKwh, exportKwh);
  const exportPct = Math.min(100, Math.round((exportKwh / maxSide) * 100));
  const importPct = Math.min(100, Math.round((importKwh / maxSide) * 100));

  return (
    <div className={cn('flex flex-col gap-2 py-0.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <span className="pro-soft grid size-5 place-items-center rounded-lg">
            <HugeiconsIcon icon={PlugSocketIcon} size={12} />
          </span>
          Grid energy balance
        </span>
        <span className="font-mono text-[11px] font-semibold">
          <span className="text-[var(--accent)]">{importKwh.toFixed(1)}</span>
          <span className="mx-1 text-muted">-</span>
          <span className="text-[var(--energy-export)]">{exportKwh.toFixed(1)}</span>
          <span className="mx-1 text-muted">=</span>
          <span className={netKwh < 0 ? 'text-success' : 'text-foreground'}>
            {netKwh.toFixed(1)} kWh
          </span>
        </span>
      </div>

      <div className="relative flex h-2.5 w-full items-center overflow-hidden rounded-full bg-default/65">
        <div className="flex h-full w-1/2 justify-end border-r border-foreground/45">
          {exportPct > 0 ? (
            <div
              className="h-full rounded-l-full bg-[var(--energy-export)] transition-all duration-300"
              style={{ width: `${exportPct}%` }}
            />
          ) : null}
        </div>
        <div className="flex h-full w-1/2 justify-start">
          {importPct > 0 ? (
            <div
              className="h-full rounded-r-full bg-[var(--accent)]/85 transition-all duration-300"
              style={{ width: `${importPct}%` }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
