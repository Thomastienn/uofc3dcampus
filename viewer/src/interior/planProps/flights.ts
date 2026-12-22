// Flights of stairs read off the lines a plan draws in a stairwell. Pure.
import type { Point } from "../../../../schema/floorplan";
import { angDiff, mid, SAME, type Seg } from "./shapes.ts";

/** One straight flight as drawn: centre, run axis (ux, uz), w across it, d from first to last tread line, n tread lines.
 * ragged: tread lines missing or cut short in it. Plans cut the flight that climbs from the floor with a break line, about
 * 1.2 m up, and draw the one that comes up from below whole. */
export interface Flight { x: number; z: number; ux: number; uz: number; w: number; d: number; n: number; ragged: number }

const TREAD = [0.7, 4.5]; // m, length of a tread line
const STEP = [0.2, 0.42]; // m, between neighbouring tread lines
const PAR = 0.06; // rad, treads of one flight
const LIKE = 0.6; // share of the longer of two neighbouring treads the other runs beside
const PIECE = 0.2; // m, shortest piece of a cut tread; shorter are rail ends and posts
const WHOLE = 0.85; // share of the width a whole tread covers
const BREAK = 1.3; // m, longest gap a break line leaves in a flight; a landing has none drawn on it
const LONGEST = 16; // tread lines, codes want a landing every 3.7 m up: two parts that would make more have a landing between
const DIAGONAL = [0.2, 1.36]; // rad off the treads, a break line's strokes

/** Offsets sorted, those closer than SAME once. */
const rows = (t: number[]) => [...t].sort((p, q) => p - q).filter((v, i, s) => !i || v - s[i - 1] > SAME);

/** Groups of parallel lines a step apart and side by side, each a flight, with the pieces its break line leaves. min: tread lines at least. */
export function flights(segs: Seg[], min = 3): Flight[] {
  const all = segs.map((s) => ({ s, l: Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), a: Math.atan2(s[1][1] - s[0][1], s[1][0] - s[0][0]) }));
  const whole = all.filter((t) => t.l >= TREAD[0] && t.l <= TREAD[1]);
  const span = (s: Seg, ux: number, uz: number) => {
    const v = s.map(([x, z]) => x * uz - z * ux);
    return [Math.min(...v), Math.max(...v)];
  };
  const group = whole.map((_, i) => i);
  const root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i])));
  whole.forEach((p, i) => whole.slice(0, i).forEach((q, j) => {
    if (angDiff(p.a, q.a) > PAR) return;
    const ux = -Math.sin(p.a), uz = Math.cos(p.a), mp = mid(p.s), mq = mid(q.s);
    const gap = Math.abs((mp[0] - mq[0]) * ux + (mp[1] - mq[1]) * uz);
    if (gap < STEP[0] || gap > STEP[1]) return;
    const [a0, a1] = span(p.s, ux, uz), [b0, b1] = span(q.s, ux, uz);
    if (Math.min(a1, b1) - Math.max(a0, b0) >= LIKE * Math.max(p.l, q.l)) group[root(i)] = root(j);
  }));
  const sets = new Map<number, typeof all>();
  whole.forEach((t, i) => sets.set(root(i), [...(sets.get(root(i)) ?? []), t]));
  const out: Flight[] = [];
  for (const g of [...sets.values()].sort((a, b) => b.length - a.length)) {
    const a = g[0].a, ux = -Math.sin(a), uz = Math.cos(a), along = ([x, z]: Point) => x * ux + z * uz;
    let t = rows(g.map(({ s }) => along(mid(s))));
    if (t.length < min) continue;
    // the middle tread's sides: a landing's edge line or a cut tread is longer or shorter than the flight is wide
    const side = (k: 0 | 1) => g.map(({ s }) => span(s, ux, uz)[k]).sort((p, q) => p - q)[g.length >> 1];
    const v0 = side(0), v1 = side(1), w = v1 - v0;
    // every tread and piece of one between the flight's sides, and the break line's strokes
    const lane = all.filter(({ s }) => { const [p, q] = span(s, ux, uz); return p > v0 - SAME && q < v1 + SAME; });
    const pieces = lane.filter((p) => p.l >= PIECE && angDiff(p.a, a) < PAR).map(({ s }) => ({ t: along(mid(s)), v: span(s, ux, uz) }));
    // a break line: strokes across the flight at a slant, or short ones clear of its sides
    const strokes = lane.filter(({ s, l, a: b }) => {
      const [p, q] = span(s, ux, uz), slant = angDiff(b, a);
      return l >= PIECE && slant > DIAGONAL[0] && (slant < DIAGONAL[1] || (l < BREAK && p > v0 + SAME && q < v1 - SAME));
    }).map(({ s }) => along(mid(s)));
    const every = rows(pieces.map((p) => p.t));
    const joined = (p: number, q: number) => q - p <= STEP[1] || (q - p <= BREAK && strokes.some((s) => s > p - 0.1 && s < q + 0.1));
    let lo = every.findIndex((v) => v >= t[0] - SAME), hi = every.length - 1 - [...every].reverse().findIndex((v) => v <= t[t.length - 1] + SAME);
    while (lo > 0 && joined(every[lo - 1], every[lo])) lo--;
    while (hi < every.length - 1 && joined(every[hi], every[hi + 1])) hi++;
    t = every.slice(lo, hi + 1);
    const steps = t.slice(1).map((v, i) => v - t[i]).sort((p, q) => p - q), step = Math.max(STEP[0], steps[steps.length >> 1]);
    if (step > STEP[1]) continue; // the rails round a well, each drawn double
    const d = t[t.length - 1] - t[0], n = Math.round(d / step) + 1;
    const cut = t.filter((v) => {
      const [p, q] = pieces.filter((p) => Math.abs(p.t - v) < SAME).reduce(([p, q], { v: [a, b] }) => [Math.max(p, b - a), q + b - a], [0, 0]);
      return Math.max(p, Math.min(q, p + 0.01)) < WHOLE * w;
    }).length;
    const u = (t[0] + t[t.length - 1]) / 2, v = (v0 + v1) / 2;
    const f = { x: u * ux + v * uz, z: u * uz - v * ux, ux, uz, w, d, n, ragged: cut + Math.max(0, n - t.length) };
    if (out.some((o) => overlap(o, f) > 0.5)) continue; // the other half of a cut flight
    // both halves of one cut with nothing drawn in the gap
    const k = f.ragged ? out.findIndex((o) => o.ragged && beside(o, f)) : -1;
    if (k < 0) out.push(f);
    else {
      const o = out[k], u = local(o, [f.x, f.z])[1], d0 = Math.min(-o.d / 2, u - f.d / 2), d1 = Math.max(o.d / 2, u + f.d / 2), m = (d0 + d1) / 2;
      const all = Math.round((d1 - d0) / (o.d / (o.n - 1))) + 1;
      if (all > LONGEST) out.push(f);
      else out[k] = { ...o, x: o.x + m * o.ux, z: o.z + m * o.uz, d: d1 - d0, n: all, ragged: all - o.n - f.n + o.ragged + f.ragged };
    }
  }
  return out;
}

/** Whether g goes on where f ends, a break line's gap away. */
function beside(f: Flight, g: Flight) {
  const [v, u] = local(f, [g.x, g.z]);
  return Math.abs(f.ux * g.ux + f.uz * g.uz) > Math.cos(2 * PAR) && Math.abs(v) < 0.2 * f.w && Math.abs(f.w - g.w) < 0.3 * f.w && Math.abs(u) - (f.d + g.d) / 2 < BREAK;
}

/** p in f's frame: across, along. */
export const local = (f: Pick<Flight, "x" | "z" | "ux" | "uz">, [x, z]: Point): Point => [(x - f.x) * f.uz - (z - f.z) * f.ux, (x - f.x) * f.ux + (z - f.z) * f.uz];

/** Share of the smaller of two parallel flights the other covers; 0 when they are not parallel. */
export function overlap(f: Omit<Flight, "ragged">, g: Omit<Flight, "ragged">) {
  if (Math.abs(f.ux * g.ux + f.uz * g.uz) < Math.cos(2 * PAR)) return 0;
  const [v, u] = local(f, [g.x, g.z]);
  const on = (o: number, a: number, b: number) => Math.max(0, Math.min(a / 2, o + b / 2) - Math.max(-a / 2, o - b / 2)) / Math.min(a, b);
  return on(v, f.w, g.w) * on(u, f.d, g.d);
}
