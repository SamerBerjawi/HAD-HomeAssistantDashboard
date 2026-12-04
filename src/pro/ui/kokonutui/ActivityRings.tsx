/**
 * ActivityRings: Kokonut UI "Apple Activity Card" rings (https://kokonutui.com/docs/cards/apple-activity-card, MIT),
 * adapted for pro: concentric rings in one SVG, sized by the caller, each track a wash of its own colour (so it
 * works on light and dark surfaces), laps past the goal drawn on top with a shadowed end cap, and the draw
 * animated with motion (still with reduced motion). The legend is the caller's.
 */
import { animate, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef } from 'react';
import { cn } from '@/lib/utils';

export interface Ring {
  label: string;
  value: number;
  goal: number;
  color: string;
  unit: string;
}

const MAX_LAPS = 3;
const lapsOf = (r: Ring) => (r.goal > 0 ? Math.min(Math.max(r.value / r.goal, 0), MAX_LAPS) : 0);

export function ActivityRings({ rings, size = 200, stroke, gap = 4, className }: { rings: Ring[]; size?: number; stroke?: number; gap?: number; className?: string }) {
  const sw = stroke ?? Math.max(10, Math.round(size / 10.5));
  const box = useRef<SVGSVGElement>(null);
  const inView = useInView(box, { once: true, margin: '-20px' });
  const still = useReducedMotion() ?? false;
  const shadow = useId();
  const label = rings.map((r) => `${r.label} ${Math.round(r.value)} of ${r.goal} ${r.unit}`).join(', ');
  return (
    <svg ref={box} role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={cn('shrink-0 -rotate-90 overflow-visible', className)}>
      <defs>
        <filter id={shadow} x="-100%" y="-100%" width="300%" height="300%">
          <feDropShadow dx="0" dy="-2" stdDeviation="1.6" floodColor="#000" floodOpacity="0.45" />
        </filter>
      </defs>
      {rings.map((r, i) => (
        <RingArc key={r.label} ring={r} r={size / 2 - sw / 2 - i * (sw + gap)} c={size / 2} sw={sw} index={i} run={inView} still={still} shadow={shadow} />
      ))}
    </svg>
  );
}

function RingArc({ ring, r, c, sw, index, run, still, shadow }: { ring: Ring; r: number; c: number; sw: number; index: number; run: boolean; still: boolean; shadow: string }) {
  const circ = 2 * Math.PI * r;
  const laps = lapsOf(ring);
  const base = useRef<SVGCircleElement>(null);
  const lap = useRef<SVGCircleElement>(null);
  const cap = useRef<SVGGElement>(null);
  const shown = useRef<number | null>(null);

  useEffect(() => {
    if (!run) return;
    const paint = (p: number) => {
      base.current?.setAttribute('stroke-dashoffset', `${(1 - Math.min(p, 1)) * circ}`);
      const over = p > 1;
      const rest = over ? p - Math.floor(p) || 1 : 0;
      if (lap.current) {
        lap.current.setAttribute('stroke-dashoffset', `${(1 - rest) * circ}`);
        lap.current.style.opacity = over ? '1' : '0';
      }
      if (cap.current) {
        cap.current.style.transform = `rotate(${rest * 360}deg)`;
        cap.current.style.opacity = over ? '1' : '0';
      }
    };
    if (still || laps === 0) {
      paint(laps);
      shown.current = laps;
      return;
    }
    const from = shown.current;
    const ctl = animate(from ?? 0, laps, {
      duration: 1.1 + 0.5 * Math.min(Math.max(laps - 1, 0), 1),
      delay: from === null ? index * 0.16 : 0,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (p) => {
        shown.current = p;
        paint(p);
      }
    });
    return () => ctl.stop();
  }, [run, still, laps, circ, index]);

  return (
    <g>
      <circle cx={c} cy={c} r={r} fill="none" strokeWidth={sw} style={{ stroke: `color-mix(in oklab, ${ring.color} 18%, transparent)` }} />
      <circle ref={base} cx={c} cy={c} r={r} fill="none" strokeWidth={sw} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ} style={{ stroke: ring.color }} />
      <circle ref={lap} cx={c} cy={c} r={r} fill="none" strokeWidth={sw} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ} style={{ stroke: ring.color, opacity: 0 }} />
      {/* The end of the extra lap, its shadow showing it passing over the ring's start. */}
      <g ref={cap} style={{ opacity: 0, transformBox: 'view-box', transformOrigin: 'center' }}>
        <circle cx={c + r} cy={c} r={sw / 2} filter={`url(#${shadow})`} style={{ fill: ring.color }} />
      </g>
    </g>
  );
}
