import { curveCatmullRom, line } from 'd3-shape';
import { cn } from '@/lib/utils';

/** A tiny smooth line of the days given (a missing day is skipped, the line runs through), the last one as a dot. */
export function Sparkline({ values, color, height = 36, className }: { values: (number | null)[]; color: string; height?: number; className?: string }) {
  const xs = values.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] != null);
  if (xs.length < 2) return <div style={{ height }} className={className} />;
  const lo = Math.min(...xs.map((p) => p[1]));
  const hi = Math.max(...xs.map((p) => p[1]));
  const W = 100;
  const y = (v: number) => (hi === lo ? height / 2 : 4 + (1 - (v - lo) / (hi - lo)) * (height - 8));
  const x = (i: number) => (i / (values.length - 1)) * W;
  const d = line<readonly [number, number]>((p) => x(p[0]), (p) => y(p[1])).curve(curveCatmullRom.alpha(0.5))(xs) ?? '';
  const last = xs[xs.length - 1];
  return (
    <div className={cn('relative w-full', className)} style={{ height }}>
      <svg aria-hidden viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={d} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {/* The dot is HTML so the stretched viewBox can't squash it into an oval. */}
      <span aria-hidden className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${x(last[0])}%`, top: y(last[1]), background: color }} />
    </div>
  );
}
