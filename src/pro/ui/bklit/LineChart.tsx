/**
 * LineChart: bklit UI "Line Chart" (https://ui.bklit.com/docs/components/line-chart, MIT) for
 * pro, drawn like the pro AreaChart (HeroUI tokens, d3-shape, the same scrub pill): several
 * series on one time axis. A missing value (null) breaks its line instead of inventing one.
 */
import { curveMonotoneX, line as d3Line } from 'd3-shape';
import { useMemo, useState, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { niceTicks, tickLabel } from './chartTicks';
import { evenlySpacedIndices, useMeasuredWidth } from './useBklitChartBox';

export interface LineSeries {
  key: string;
  label: string;
  color: string;
}
export interface LineDatum {
  label: string;
  values: Record<string, number | null>;
}

const M = { top: 26, right: 12, bottom: 22, left: 34 };

export function LineChart({
  data,
  series,
  height = 168,
  formatValue = (v) => v.toFixed(1),
  ariaLabel,
  className,
  fit = false
}: {
  data: LineDatum[];
  series: LineSeries[];
  height?: number;
  formatValue?: (v: number) => string;
  ariaLabel: string;
  className?: string;
  /** Fit the axis to the data (as Home Assistant's charts do) instead of starting at 0. */
  fit?: boolean;
}) {
  const { ref, nodeRef, width: measured } = useMeasuredWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const width = measured || 320;
  const iw = Math.max(40, width - M.left - M.right);
  const ih = Math.max(40, height - M.top - M.bottom);

  const drawn = useMemo(() => {
    const all = data.flatMap((d) => series.map((s) => d.values[s.key])).filter((v): v is number => v != null && Number.isFinite(v));
    if (!all.length) return null;
    const min = Math.min(...all);
    const max = Math.max(...all);
    const ticks = niceTicks(fit && max > min ? Math.max(min >= 0 ? 0 : -Infinity, min - (max - min) * 0.1) : Math.min(0, min), max, 3);
    const lo = ticks[0];
    const hi = ticks[ticks.length - 1];
    const step = ticks.length > 1 ? ticks[1] - ticks[0] : 1;
    const x = (i: number) => (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
    const y = (v: number) => ih - ((v - lo) / Math.max(1e-9, hi - lo)) * ih;
    const paths = series.map((s) => {
      const gen = d3Line<number | null>()
        .defined((v) => v != null && Number.isFinite(v))
        .x((_, i) => x(i))
        .y((v) => y(v as number))
        .curve(curveMonotoneX);
      return { s, d: gen(data.map((p) => p.values[s.key])) ?? '' };
    });
    const xTicks = evenlySpacedIndices(data.length, Math.max(2, Math.min(5, Math.floor(iw / 72)))).map((i) => ({ i, x: x(i), label: data[i].label }));
    return { ticks, step, x, y, paths, xTicks };
  }, [data, series, iw, ih, fit]);

  if (!drawn) return null;
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const el = nodeRef.current;
    if (!el || data.length < 2) return;
    const rel = e.clientX - el.getBoundingClientRect().left - M.left;
    setActive(Math.round(Math.max(0, Math.min(1, rel / iw)) * (data.length - 1)));
  };
  const a = active != null ? data[active] : null;
  const ax = active != null ? drawn.x(active) : 0;

  return (
    <div
      ref={ref}
      role="img"
      aria-label={ariaLabel}
      onPointerMove={pick}
      onPointerDown={pick}
      onPointerLeave={() => setActive(null)}
      className={cn('relative w-full select-none touch-pan-y', className)}
      style={{ height }}
    >
      {a ? (
        <div
          className="pro-surface pointer-events-none absolute top-0 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shadow-sm"
          style={{ left: `${Math.max(18, Math.min(82, ((M.left + ax) / width) * 100))}%` }}
        >
          <span className="text-muted">{a.label}</span>
          {series.map((s) =>
            a.values[s.key] != null ? (
              <span key={s.key} className="font-mono font-bold" style={{ color: s.color }}>
                {formatValue(a.values[s.key] as number)}
              </span>
            ) : null
          )}
        </div>
      ) : null}
      <svg width={width} height={height} className="block overflow-visible">
        <g transform={`translate(${M.left},${M.top})`}>
          {drawn.ticks.map((t) => (
            <g key={t}>
              <line x1={0} x2={iw} y1={drawn.y(t)} y2={drawn.y(t)} stroke="var(--separator)" strokeOpacity={0.55} strokeDasharray={t === drawn.ticks[0] ? undefined : '3 4'} />
              <text x={-6} y={drawn.y(t)} dy="0.32em" textAnchor="end" fill="var(--muted)" className="font-mono text-[10px]">
                {tickLabel(t, drawn.step)}
              </text>
            </g>
          ))}
          {drawn.xTicks.map((t, k) => (
            <text key={t.i} x={t.x} y={ih + 16} textAnchor={k === 0 ? 'start' : k === drawn.xTicks.length - 1 ? 'end' : 'middle'} fill="var(--muted)" className="text-[10px]">
              {t.label}
            </text>
          ))}
          {drawn.paths.map(({ s, d }) => (
            <path key={s.key} d={d} fill="none" stroke={s.color} strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {a ? (
            <g>
              <line x1={ax} x2={ax} y1={0} y2={ih} stroke="var(--foreground)" strokeOpacity={0.3} strokeDasharray="3 3" />
              {series.map((s) =>
                a.values[s.key] != null ? <circle key={s.key} cx={ax} cy={drawn.y(a.values[s.key] as number)} r={3.5} fill={s.color} stroke="var(--surface)" strokeWidth={1.5} /> : null
              )}
            </g>
          ) : null}
        </g>
      </svg>
    </div>
  );
}
