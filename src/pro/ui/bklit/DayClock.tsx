/**
 * DayClock: bklit UI "Radial Chart" as a 24-hour clock (https://bklit.com/docs/components/radial-chart, MIT),
 * drawn for pro with d3-shape: a bar per hour growing outward from an inner ring, midnight at the top, the
 * hour now marked, hours still to come as faint ticks. The centre is the caller's (a total, a word).
 */
import { arc as d3Arc } from 'd3-shape';
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function DayClock({ values, nowHour, size = 240, color = 'var(--accent)', label, format = (v) => `${v}`, children, className }: { values: (number | null)[]; nowHour: number; size?: number; color?: string; label: string; format?: (v: number) => string; children?: ReactNode; className?: string }) {
  const still = useReducedMotion() ?? false;
  const R = size / 2;
  const inner = R * 0.52;
  const outer = R - 16;
  const max = Math.max(1, ...values.map((v) => v ?? 0));
  const step = (2 * Math.PI) / 24;
  const pad = step * 0.16;
  const bar = d3Arc<{ a: number; r: number }>()
    .innerRadius(inner)
    .outerRadius((d) => d.r)
    .startAngle((d) => d.a + pad)
    .endAngle((d) => d.a + step - pad)
    .cornerRadius(2.5);
  const hourMark = (h: number) => {
    const a = h * step - Math.PI / 2;
    return { x: R + Math.cos(a) * (R - 6), y: R + Math.sin(a) * (R - 6) };
  };
  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }}>
      <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <g transform={`translate(${R} ${R})`}>
          <circle r={inner - 4} fill="none" strokeWidth={1} style={{ stroke: 'color-mix(in oklab, var(--foreground) 10%, transparent)' }} />
          {values.map((v, h) => {
            const future = v == null;
            const r = future ? inner + 3 : inner + Math.max(3, ((v ?? 0) / max) * (outer - inner));
            return (
              <motion.path
                key={h}
                d={bar({ a: h * step, r }) ?? ''}
                initial={still ? false : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, delay: still ? 0 : h * 0.018, ease: [0.23, 1, 0.32, 1] }}
                style={{ fill: future ? 'color-mix(in oklab, var(--foreground) 10%, transparent)' : h === nowHour ? color : `color-mix(in oklab, ${color} 72%, transparent)` }}
              >
                {future ? null : <title>{`${String(h).padStart(2, '0')}:00 · ${format(v ?? 0)}`}</title>}
              </motion.path>
            );
          })}
        </g>
        {[0, 6, 12, 18].map((h) => {
          const p = hourMark(h);
          return (
            <text key={h} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" className="fill-[var(--muted)] text-[10px] font-medium tabular-nums">
              {String(h).padStart(2, '0')}
            </text>
          );
        })}
      </svg>
      {children ? <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">{children}</div> : null}
    </div>
  );
}
