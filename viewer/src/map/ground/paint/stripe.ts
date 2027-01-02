// Painted lines: a road's centre line shifted sideways, cut where it may not run, dashed, as thin quads. Pure.
import type { Point } from "../../../../../schema/floorplan";

/** One painted shape: its outline in world metres, its colour, the fill it lies on (osmGround.ts MAP_KINDS). */
export interface Mark { ring: Point[]; color: Tone; on: "road" | "parking" | "path" | "pitch" }
export type Tone = "white" | "yellow" | "blue" | "red" | "chalk" | "green" | "court";

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
export const unit = (a: Point, b: Point): Point => { const d = sub(b, a), l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l]; };

/** The line shifted off m to its right (x east, z south), corners mitred so parallel lines stay parallel. */
export function shift(pts: Point[], off: number): Point[] {
  return pts.map((p, i) => {
    const a = unit(pts[Math.max(0, i - 1)], pts[Math.max(1, i)]), b = unit(pts[Math.min(pts.length - 2, i)], pts[Math.min(pts.length - 1, i + 1)]);
    const n: Point = [-a[1] - b[1], a[0] + b[0]], k = (2 * off) / Math.max(1, n[0] ** 2 + n[1] ** 2); // at most twice the shift, at a hairpin
    return [p[0] + n[0] * k, p[1] + n[1] * k];
  });
}

/** Arc length at each point of a line. */
export function arcs(pts: Point[]) {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(...sub(pts[i], pts[i - 1])));
  return s;
}

/** The point s m along a line and the line's direction there. */
export function along(pts: Point[], s: number, at = arcs(pts)): { p: Point; u: Point } {
  let i = 1;
  while (i < pts.length - 1 && at[i] < s) i++;
  const u = unit(pts[i - 1], pts[i]), k = s - at[i - 1];
  return { p: [pts[i - 1][0] + u[0] * k, pts[i - 1][1] + u[1] * k], u };
}

const STEP = 0.5, SHORT = 2; // m: how finely a line is tried against keep; a shorter run is not painted
/** The runs [from, to] of a line where keep(p, u) holds all along. */
export function runs(pts: Point[], keep: (p: Point, u: Point) => boolean): [number, number][] {
  const at = arcs(pts), len = at[at.length - 1], n = Math.ceil(len / STEP), out: [number, number][] = [];
  let from = -1;
  for (let i = 0; i <= n + 1; i++) {
    const s = Math.min(len, i * STEP), { p, u } = along(pts, s, at), ok = i <= n && keep(p, u);
    if (ok && from < 0) from = s;
    if (!ok && from >= 0) {
      const to = i > n ? len : s - STEP;
      if (to - from >= SHORT) out.push([from, to]);
      from = -1;
    }
  }
  return out;
}

/** [dash, gap] m laid along a run, whole dashes only, the pattern counted from the line's start so parallel lines keep step. */
export function dashes([from, to]: [number, number], [dash, gap]: [number, number]): [number, number][] {
  const out: [number, number][] = [];
  for (let s = Math.ceil(from / (dash + gap)) * (dash + gap); s + dash <= to; s += dash + gap) out.push([s, s + dash]);
  return out;
}

/** The run [from, to] of a line as a strip w wide: one quad per bend. */
export function strip(pts: Point[], [from, to]: [number, number], w: number): Point[][] {
  const at = arcs(pts), mid = pts.filter((_, i) => at[i] > from + 0.05 && at[i] < to - 0.05);
  const line = [along(pts, from, at).p, ...mid, along(pts, to, at).p], l = shift(line, -w / 2), r = shift(line, w / 2);
  return line.slice(1).map((_, i) => [l[i], r[i], r[i + 1], l[i + 1]]);
}
