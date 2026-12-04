/**
 * The standard Pro gauge dial (owner, 2026-11-28: "the ones you designed for Areas > Reading >
 * A · Gauge … the standard gauges for every page"). A half-dial on a faint track with the range the
 * value actually took (its low to its high over the page's history, owner 2026-11-29) filled in the
 * needle's colour, and a needle with a knob at the value, in the colour of how good it is. No history, no fill.
 * The needle turns to a new value (still under reduced motion). Areas' Reading tile and every
 * `ArcGauge` draw through this.
 */
import { arcPath } from '../areas/gestures';

export const GOOD_HUE = 'hsl(152 55% 42%)';

/** The low and high of a value's history (and its value now), or null with fewer than two readings. */
export function spanOf(values: readonly (number | null | undefined)[]): [number, number] | null {
  const xs = values.filter((v): v is number => v != null && Number.isFinite(v));
  return xs.length < 2 ? null : [Math.min(...xs), Math.max(...xs)];
}

export interface BandDialProps {
  /** The value on `scale`, or null for no needle. */
  value: number | null;
  /** The scale the dial draws. Default 0–100. */
  scale?: [number, number];
  /** The low and high the value took over its history (`spanOf`), filled faintly in `hue`. */
  range?: [number, number] | null;
  /** The needle's colour: how good the value is. */
  hue: string;
  /** Drawing size in px (also the width unless `fluid`). */
  px: number;
  /** The scale's ends under the dial. */
  labels?: boolean;
  /** Fill the parent's width instead of `px`. */
  fluid?: boolean;
}

export function BandDial({ value, scale = [0, 100], range, hue, px, labels, fluid }: BandDialProps) {
  const stroke = Math.max(3, Math.round(px * 0.062));
  const rad = px / 2 - stroke / 2 - 1;
  const cx = px / 2;
  const cy = px / 2;
  const [lo, hi] = scale;
  const ang = (v: number) => 180 + Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * 180;
  const needle = rad - stroke * 1.4;
  const h = px / 2 + stroke / 2 + 2;
  const full = h + (labels ? 14 : 0);
  return (
    <svg aria-hidden viewBox={`0 0 ${px} ${full}`} width={fluid ? '100%' : px} height={fluid ? undefined : full} className="block shrink-0 overflow-visible">
      <path d={arcPath(cx, cy, rad, 180, 360)} fill="none" stroke="currentColor" strokeOpacity={0.1} strokeWidth={stroke} strokeLinecap="round" />
      {range ? <path d={arcPath(cx, cy, rad, ang(range[0]), Math.max(ang(range[0]) + 0.5, ang(range[1])))} fill="none" stroke={hue} strokeOpacity={0.35} strokeWidth={stroke} strokeLinecap="round" /> : null}
      {value !== null ? (
        // Drawn pointing left (180°) and turned to the value, so a new value sweeps.
        <g className="transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `rotate(${ang(value) - 180}deg)`, transformOrigin: `${cx}px ${cy}px` }}>
          <line x1={cx - rad * 0.5} y1={cy} x2={cx - needle} y2={cy} stroke={hue} strokeWidth={Math.max(2, stroke * 0.45)} strokeLinecap="round" />
          <circle cx={cx - rad} cy={cy} r={stroke * 0.7} fill="white" stroke={hue} strokeWidth={Math.max(2, stroke * 0.4)} />
        </g>
      ) : null}
      {labels ? (
        <>
          <text x={stroke / 2} y={h + 10} fontSize={10} fill="currentColor" fillOpacity={0.5} textAnchor="start">
            {lo}
          </text>
          <text x={px - stroke / 2} y={h + 10} fontSize={10} fill="currentColor" fillOpacity={0.5} textAnchor="end">
            {hi}
          </text>
        </>
      ) : null}
    </svg>
  );
}
