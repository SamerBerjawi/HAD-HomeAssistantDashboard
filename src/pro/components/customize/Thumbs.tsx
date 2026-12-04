/**
 * Customize hub pictures and the show/hide eye (Decision log 2026-12-03): flat SVG schematics in the page's
 * pastel accent, and a thumbnail card with an eye toggle in its corner. Hidden items fade.
 */
import type { ReactNode } from 'react';
import { Button, ToggleButton } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';

export type SchematicKind =
  | 'grid' | 'rooms' | 'chart' | 'security' | 'media' | 'car' | 'rings' | 'robot' | 'flow' | 'puzzle' | 'list' | 'card' | 'look' | 'devices' | 'gauges';

const A = 'var(--accent)';
const r = (x: number, y: number, w: number, h: number, o = 0.28, rx = 5) => <rect key={`${x},${y},${w}`} x={x} y={y} width={w} height={h} rx={rx} fill={A} fillOpacity={o} />;

const SHAPES: Record<SchematicKind, ReactNode> = {
  grid: [r(8, 8, 50, 30, 0.45), r(62, 8, 50, 30), r(8, 42, 32, 30), r(44, 42, 32, 30, 0.2), r(80, 42, 32, 30, 0.35)],
  rooms: [r(8, 8, 50, 30, 0.4), r(62, 8, 50, 30, 0.25), r(8, 42, 50, 30, 0.25), r(62, 42, 50, 30, 0.4), <circle key="d1" cx={18} cy={18} r={3} fill={A} />, <circle key="d2" cx={72} cy={52} r={3} fill={A} />],
  chart: [r(8, 8, 104, 64, 0.15), <path key="l" d="M14 58 L32 44 L48 50 L66 30 L84 36 L106 18" fill="none" stroke={A} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />, <path key="a" d="M14 58 L32 44 L48 50 L66 30 L84 36 L106 18 L106 66 L14 66 Z" fill={A} fillOpacity={0.15} />],
  security: [r(8, 8, 66, 42, 0.4), <circle key="c" cx={41} cy={29} r={8} fill="none" stroke={A} strokeWidth={3} />, r(78, 8, 34, 19, 0.25), r(78, 31, 34, 19, 0.25), r(8, 54, 104, 18, 0.2)],
  media: [r(8, 8, 46, 46, 0.45, 8), r(60, 12, 52, 8, 0.4, 4), r(60, 26, 36, 6, 0.25, 3), r(8, 62, 104, 6, 0.2, 3), r(8, 62, 60, 6, 0.5, 3)],
  car: [r(8, 8, 104, 40, 0.18), <path key="g" d="M30 66 A30 30 0 0 1 90 66" fill="none" stroke={A} strokeOpacity={0.25} strokeWidth={8} strokeLinecap="round" />, <path key="v" d="M30 66 A30 30 0 0 1 72 39" fill="none" stroke={A} strokeWidth={8} strokeLinecap="round" />, r(24, 22, 72, 14, 0.45, 7)],
  rings: [0, 1, 2].map((i) => <circle key={i} cx={60} cy={40} r={30 - i * 9} fill="none" stroke={A} strokeOpacity={0.3 + i * 0.25} strokeWidth={6} strokeDasharray={`${120 - i * 30} 200`} strokeLinecap="round" />),
  robot: [r(8, 8, 104, 64, 0.12), <path key="p" d="M20 60 H50 V22 H100" fill="none" stroke={A} strokeOpacity={0.4} strokeWidth={3} strokeDasharray="4 4" />, <circle key="b" cx={100} cy={22} r={9} fill={A} fillOpacity={0.6} />],
  flow: [r(8, 30, 26, 20, 0.45), r(48, 10, 26, 20, 0.3), r(48, 50, 26, 20, 0.3), r(88, 30, 24, 20, 0.45), <path key="f" d="M34 40 H41 V20 H48 M41 40 V60 H48 M74 20 H81 V40 H88 M81 60 V40" fill="none" stroke={A} strokeWidth={2} />],
  puzzle: [0, 1, 2].flatMap((row) => [0, 1, 2, 3].map((col) => r(8 + col * 27, 8 + row * 22, 23, 18, (row + col) % 3 === 0 ? 0.45 : 0.22))),
  list: [0, 1, 2, 3].map((i) => [r(8, 8 + i * 17, 14, 13, 0.4, 4), r(26, 11 + i * 17, 60 - i * 6, 7, 0.25, 3), r(94, 10 + i * 17, 18, 9, 0.45, 5)]),
  card: [r(8, 8, 104, 64, 0.16, 10), r(16, 16, 40, 6, 0.4, 3)],
  look: [<rect key="l" x={8} y={8} width={52} height={64} rx={8} fill="#fff" fillOpacity={0.85} />, <rect key="d" x={60} y={8} width={52} height={64} rx={8} fill="#1b1d22" />, r(16, 18, 36, 10, 0.45, 4), r(68, 18, 36, 10, 0.6, 4), r(16, 34, 36, 28, 0.25), r(68, 34, 36, 28, 0.35)],
  devices: [
    <rect key="desk" x={6} y={10} width={64} height={44} rx={5} fill="none" stroke={A} strokeWidth={3} />, r(30, 58, 16, 6, 0.4, 2),
    <rect key="tab" x={72} y={20} width={30} height={42} rx={5} fill="none" stroke={A} strokeWidth={3} />,
    <rect key="ph" x={98} y={34} width={16} height={30} rx={4} fill={A} fillOpacity={0.5} stroke={A} strokeWidth={2} />
  ],
  gauges: [0, 1, 2].map((i) => <path key={i} d={`M${14 + i * 34} 52 A14 14 0 0 1 ${42 + i * 34} 52`} fill="none" stroke={A} strokeOpacity={0.35 + i * 0.2} strokeWidth={6} strokeLinecap="round" />)
};

/** Which picture a page gets. */
export const PAGE_SCHEMATIC: Record<string, SchematicKind> = {
  overview: 'grid', rooms: 'rooms', energy: 'chart', security: 'security', media: 'media', mobility: 'car', health: 'rings',
  vacuums: 'robot', system: 'gauges', network: 'chart', automations: 'flow', integrations: 'puzzle'
};

/** A flat schematic on the page's pastel, optionally with an icon in the middle (widgets, cards, entities). */
export function Schematic({ kind, page = 'overview', icon, className }: { kind: SchematicKind; page?: string; icon?: IconSvgElement; className?: string }) {
  return (
    <span className={cn('pro relative grid aspect-[3/2] w-full place-items-center overflow-hidden rounded-xl', className)} data-page={page} style={{ background: 'var(--pro-accent-soft)' }} aria-hidden>
      <svg viewBox="0 0 120 80" className="absolute inset-0 size-full">{SHAPES[kind]}</svg>
      {icon ? <HugeiconsIcon icon={icon} size={22} className="relative text-[var(--pro-accent-soft-fg)]" /> : null}
    </span>
  );
}

/** The eye in a thumbnail's corner: selected = shown. */
export function EyeToggle({ label, shown, onChange, isDisabled }: { label: string; shown: boolean; onChange: (shown: boolean) => void; isDisabled?: boolean }) {
  return (
    <ToggleButton
      isIconOnly
      size="sm"
      isSelected={shown}
      isDisabled={isDisabled}
      onChange={onChange}
      aria-label={shown ? `Hide ${label}` : `Show ${label}`}
      className="size-8 min-w-0 shrink-0 rounded-full bg-[var(--surface)]/90 shadow-sm backdrop-blur"
    >
      <HugeiconsIcon icon={shown ? ViewIcon : ViewOffSlashIcon} size={16} />
    </ToggleButton>
  );
}

interface ThumbCardProps {
  title: string;
  sub?: string;
  thumb: ReactNode;
  /** Absent: no eye (it can't be hidden). */
  shown?: boolean;
  onToggle?: (shown: boolean) => void;
  onPress?: () => void;
  /** Extra corner control (a drag handle). */
  corner?: ReactNode;
}

/** A picture with its name under it, an eye in the corner, faded while hidden. */
export function ThumbCard({ title, sub, thumb, shown, onToggle, onPress, corner }: ThumbCardProps) {
  const hidden = shown === false;
  const body = (
    <>
      <span className={cn('block w-full transition-opacity', hidden && 'opacity-35 grayscale')}>{thumb}</span>
      <span className="flex w-full min-w-0 flex-col items-start px-0.5 text-left">
        <span className={cn('w-full truncate text-[13px] font-semibold', hidden && 'text-muted')}>{title}</span>
        {sub || hidden ? <span className="w-full truncate text-[11px] font-normal text-muted">{hidden ? 'Hidden' : sub}</span> : null}
      </span>
    </>
  );
  return (
    <div className="relative min-w-0">
      {onPress ? (
        <Button variant="ghost" onPress={onPress} aria-label={`${title} options`} className="flex h-auto w-full min-w-0 flex-col items-stretch gap-1.5 rounded-2xl p-1.5">
          {body}
        </Button>
      ) : (
        <div className="flex w-full min-w-0 flex-col gap-1.5 p-1.5">{body}</div>
      )}
      <div className="absolute right-3 top-3 flex items-center gap-1">
        {corner}
        {onToggle && shown !== undefined ? <EyeToggle label={title} shown={shown} onChange={onToggle} /> : null}
      </div>
    </div>
  );
}

/** A tappable row on the hub's home: a schematic, a title and what it holds. */
export function HubRow({ title, sub, thumb, onPress }: { title: string; sub: string; thumb: ReactNode; onPress: () => void }) {
  return (
    <Button variant="ghost" onPress={onPress} className="flex h-auto w-full min-w-0 items-center justify-start gap-3 rounded-2xl p-2 text-left">
      <span className="w-20 shrink-0">{thumb}</span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold">{title}</span>
        <span className="line-clamp-2 whitespace-normal text-xs font-normal text-muted">{sub}</span>
      </span>
    </Button>
  );
}

export const THUMB_GRID = 'grid grid-cols-2 gap-1 @[28rem]:grid-cols-3';
