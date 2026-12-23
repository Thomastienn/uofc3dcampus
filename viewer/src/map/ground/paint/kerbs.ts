// Paint across and beside the roads and paths: speed bumps, hatched and red kerbs, the pathways' centre line. Pure.
import type { Point } from "../../../../../schema/floorplan";
import type { Way } from "./lanes.ts";
import { KERBS, SEEN } from "./seen.ts";
import { along, arcs, runs, shift, strip } from "./stripe.ts";
import { put, word } from "./symbols.ts";

const BUMP = 0.9, SHORT = 0.35; // m: a bump along the road; its paint short of the kerbs
const RUNG = 1.05, THIN = 0.13, GAP = 5.5, TALL = 0.75; // m: between the bars of a hatched kerb; a line; the gap for a word, its height
const EDGE = 0.2; // m: a red kerb's top, inside the road's edge

/** The point of a line nearest p: how far along, how far off, on its right or its left. */
export function onLine(pts: Point[], p: Point) {
  const at = arcs(pts);
  let best = { s: 0, d: Infinity, right: true };
  for (let i = 1; i < pts.length; i++) {
    const l = at[i] - at[i - 1], [a, b] = [pts[i - 1], pts[i]];
    if (!l) continue;
    const u: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e: Point = [p[0] - a[0], p[1] - a[1]], k = Math.max(0, Math.min(l, e[0] * u[0] + e[1] * u[1]));
    const d = Math.hypot(e[0] - u[0] * k, e[1] - u[1] * k);
    if (d < best.d) best = { s: at[i - 1] + k, d, right: e[1] * u[0] - e[0] * u[1] > 0 };
  }
  return best;
}

/** A speed bump at p: a bar painted across the whole road (OSM traffic_calming=bump). */
export function bump(p: Point, ways: Way[]): Point[] | null {
  const w = ways.map((w) => ({ w, n: onLine(w.pts, p) })).sort((a, b) => a.n.d - b.n.d)[0];
  if (!w || w.n.d > 1.5) return null;
  const { p: q, u } = along(w.w.pts, w.n.s), h = w.w.h - SHORT;
  return put([[[-h, -BUMP / 2], [h, -BUMP / 2], [h, BUMP / 2], [-h, BUMP / 2]]], q, u)[0];
}

/** The hatched kerbs (KERBS): a line off the kerb, bars to the kerb between, a gap for each word, which reads from the road. */
export function hatchedKerbs(ways: Way[]): Point[][] {
  return KERBS.flatMap(({ way, a, b, wide, words }) => {
    const w = ways.find((w) => w.id === way);
    if (!w) return [];
    const na = onLine(w.pts, a), side = na.right ? 1 : -1, [from, to] = [na.s, onLine(w.pts, b).s].sort((x, y) => x - y);
    const inner = shift(w.pts, side * (w.h - 0.2 - wide)), outer = shift(w.pts, side * (w.h - 0.2)), text = words.map((t) => ({ ...t, s: onLine(w.pts, t.at).s })), out: Point[][] = [];
    const k = arcs(inner).at(-1)! / arcs(w.pts).at(-1)!, m = arcs(outer).at(-1)! / arcs(w.pts).at(-1)!; // the sides are longer or shorter than the middle in a bend
    out.push(...strip(inner, [from * k, to * k], THIN), ...strip(outer, [from * m, to * m], THIN));
    for (let s = from; s <= to; s += RUNG) if (!text.some((t) => Math.abs(t.s - s) < GAP / 2)) out.push(...strip([along(inner, s * k).p, along(outer, s * m).p], [0, wide], THIN));
    for (const { s, text: t } of text) {
      const { p, u } = along(shift(w.pts, side * (w.h - 0.2 - wide / 2)), s * (k + m) / 2);
      out.push(...put(word(t, TALL, 0.1), p, [side * u[1], -side * u[0]]));
    }
    return out;
  });
}

/** Red kerbs (SEEN red): the road's edge, off every other road. */
export function redKerbs(ways: Way[], clear: (w: Way, p: Point, u: Point) => boolean): Point[][] {
  return ways.flatMap((w) => (SEEN[w.id]?.red ?? []).flatMap(({ side, from, to }) => {
    const l = shift(w.pts, (side === "right" ? 1 : -1) * (w.h - EDGE / 2)), [a, b] = [from ? onLine(l, from).s : 0, to ? onLine(l, to).s : Infinity].sort((x, y) => x - y);
    return runs(l, (p, u) => clear(w, p, u)).flatMap(([s, e]) => (Math.min(e, b) - Math.max(s, a) > 1 ? strip(l, [Math.max(s, a), Math.min(e, b)], EDGE) : []));
  }));
}

/** The yellow line down the middle of the city's pathways. */
export const pathLine = (pts: Point[]) => runs(pts, () => true).flatMap(([a, b]) => (b - a > 3 ? strip(pts, [a + 0.75, b - 0.75], 0.1) : []));
