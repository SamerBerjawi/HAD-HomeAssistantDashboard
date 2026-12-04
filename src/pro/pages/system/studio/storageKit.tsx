/**
 * Small shared pieces of the NAS storage concepts: words for the integration's raw values, the
 * temperature tone, size parsing for the capacity maths, a label / value row, the activity light
 * and the empty bay.
 */
import type { ReactNode } from 'react';
import { Button } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PlusSignCircleIcon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import type { NasDisk, NasModel } from '../../../lib/system/nas';
import type { Tone } from '../systemKit';

/** The integration reports sleep as "True" / "False". */
export const sleepWord = (raw: string) => (/^false$/i.test(raw) ? 'Awake' : /^true$/i.test(raw) ? 'Asleep' : raw);
export const asleep = (d: NasDisk) => /^true$/i.test(d.sleep);
/** Drive temperatures: fine below 45 °C, watch to 55 °C, hot from there. */
export const tempTone = (t: number): Tone => (t < 45 ? 'success' : t < 55 ? 'warning' : 'danger');

export function toTB(text: string): number | null {
  const m = /([\d.,]+)\s*([KMGTP]i?B)?/i.exec(text);
  if (!m) return null;
  const v = parseFloat(m[1].replace(/,/g, ''));
  if (!Number.isFinite(v)) return null;
  const unit = (m[2] ?? 'TB').toUpperCase()[0];
  return v * ({ K: 1e-9, M: 1e-6, G: 1e-3, T: 1, P: 1e3 } as Record<string, number>)[unit];
}
export const fmtTB = (tb: number) => (tb >= 1 ? `${tb.toFixed(tb >= 10 ? 1 : 2)} TB` : `${Math.round(tb * 1000)} GB`);

/** "16820 h" → "16,820 h", and how long that is. */
export function hoursWords(text: string) {
  const h = parseFloat(text.replace(/[^\d.]/g, ''));
  if (!Number.isFinite(h)) return { hours: text, span: '' };
  const years = h / 8766;
  return { hours: `${Math.round(h).toLocaleString()} h`, span: years >= 1 ? `${years.toFixed(1)} years` : `${Math.round(h / 730)} months` };
}

export function shortDate(text: string) {
  const t = Date.parse(text.replace(' ', 'T'));
  return Number.isFinite(t) ? new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short' }) : text;
}

/** Bays the model has that hold no disk. */
export function emptyBays(nas: NasModel): number[] {
  const n = Math.max(nas.bays ?? 0, ...nas.disks.map((d) => d.bay));
  return Array.from({ length: n }, (_, i) => i + 1).filter((b) => !nas.disks.some((d) => d.bay === b));
}

export const BAY_COLOR = ['oklch(0.68 0.15 250)', 'oklch(0.72 0.13 200)', 'oklch(0.68 0.16 300)', 'oklch(0.74 0.12 340)', 'oklch(0.7 0.12 220)', 'oklch(0.7 0.14 275)', 'oklch(0.72 0.1 180)', 'oklch(0.66 0.14 320)'];
export const bayColor = (bay: number) => BAY_COLOR[(bay - 1) % BAY_COLOR.length];

export function Row({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 items-baseline gap-3 py-1.5 text-[13px]', className)}>
      <span className="shrink-0 text-muted">{label}</span>
      <span className="ml-auto min-w-0 text-right font-semibold break-words tabular-nums">{children}</span>
    </div>
  );
}

/** The drive's activity light: blinks while it works, dim while it sleeps. */
export function Led({ d }: { d: NasDisk }) {
  const busy = !asleep(d) && (d.utilization ?? 0) > 0;
  return <span aria-hidden className={cn('inline-block size-2 rounded-full', busy ? 'animate-pulse bg-[var(--success)]' : asleep(d) ? 'bg-[var(--muted)] opacity-50' : 'bg-[var(--success)]')} style={busy ? { animationDuration: `${Math.max(0.4, 2 - (d.utilization ?? 0) / 60)}s` } : undefined} />;
}

export function EmptyBay({ bay, adopt, onAdopt, className }: { bay: number; adopt?: string; onAdopt?: () => void; className?: string }) {
  return (
    <div className={cn('flex min-h-[180px] min-w-0 flex-col items-center justify-center gap-2 rounded-[26px] border-2 border-dashed border-[color-mix(in_oklab,var(--foreground)_14%,transparent)] p-5 text-center', className)}>
      <HugeiconsIcon icon={PlusSignCircleIcon} size={26} className="opacity-50" />
      <span className="text-[15px] font-semibold">Bay {bay} is empty</span>
      <span className="max-w-[220px] text-[12px] text-muted">A 3.5″ or 2.5″ SATA drive here can grow the pool.</span>
      {adopt ? (
        <Button size="sm" variant="secondary" className="mt-1 gap-1.5 rounded-full" onPress={onAdopt}>
          <HugeiconsIcon icon={PlusSignCircleIcon} size={14} />
          Adopt a disk
        </Button>
      ) : null}
    </div>
  );
}
