// The panes of a building model, worked out from its shape: each connected flat piece of glass, cut where the bars of its frame cross it,
// or at about a pane's width and a storey's height where the model has no bars. No scene and no DOM: windows/cut.ts gives them to the shader.
import type { Steps } from "../../../paced.ts";

/** The materials that are window glass; a spandrel hides a floor's edge. */
export const GLASS = /^cf_glass_(?!spandrel)/;

export type V3 = [number, number, number];
/** A mesh in the building's metres, y up. */
export interface Part { pos: ArrayLike<number>; index: ArrayLike<number>; mat: string }
/** Edges, as bits of Pane.bars: the model has a bar or a pane's cut there, so none is to be drawn. */
export const LEFT = 1, RIGHT = 2, LOW = 4, HIGH = 8;
/** A rectangle on a sheet, m along its `t` and `b`. */
export interface Pane { u0: number; u1: number; v0: number; v1: number; bars: number }
/** A flat piece of glass: `n` out of it, `t` to the right as seen from outside, `b` up; a point's place on it is its dot product with them. */
export interface Sheet { part: number; tris: number[]; n: V3; t: V3; b: V3; d: number; u0: number; u1: number; v0: number; v1: number; panes: Pane[] }

/** What a pane may measure before it is cut without a bar, and what it is then cut to, m. */
const WIDE = 2.6, WIDTH = 1.6, TALL = 4.6, HEIGHT = 3.8;
/** The narrowest pane two bars leave: less is a double frame. */
const SLIVER = 0.22;
/** A bar's front lies this far out of the glass at most, and is this wide at most. */
const OUT = 0.45, BAR = 0.5;

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const at = (p: ArrayLike<number>, i: number): V3 => [p[3 * i], p[3 * i + 1], p[3 * i + 2]];
const less = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** The flat connected pieces of one glass mesh. */
function sheets({ pos, index }: Part, part: number): Sheet[] {
  const n = index.length / 3, group = Int32Array.from({ length: n }, (_, i) => i);
  const find = (i: number) => { while (group[i] !== i) i = group[i] = group[group[i]]; return i; };
  const ids = new Map<string, number>(), id = (i: number) => {
    const k = `${Math.round(pos[3 * i] * 100)},${Math.round(pos[3 * i + 1] * 100)},${Math.round(pos[3 * i + 2] * 100)}`;
    return ids.get(k) ?? (ids.set(k, ids.size), ids.size - 1);
  };
  const normal: V3[] = [], size: number[] = [], edges = new Map<number, number[]>();
  for (let t = 0; t < n; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => at(pos, index[3 * t + k])), x = cross(less(b, a), less(c, a));
    normal.push(unit(x)), size.push(Math.hypot(...x));
    if (size[t] < 1e-6) continue;
    const v = [0, 1, 2].map((k) => id(index[3 * t + k]));
    for (let k = 0; k < 3; k++) {
      const p = v[k], q = v[(k + 1) % 3], e = Math.min(p, q) * 1e6 + Math.max(p, q), l = edges.get(e);
      if (!l) edges.set(e, [t]);
      else {
        for (const o of l) if (dot(normal[o], normal[t]) > 0.9998) group[find(o)] = find(t);
        l.push(t);
      }
    }
  }
  const all = new Map<number, number[]>();
  for (let t = 0; t < n; t++) if (size[t] >= 1e-6) { const g = find(t), l = all.get(g); l ? l.push(t) : all.set(g, [t]); }
  return [...all.values()].map((tris) => {
    const big = tris.reduce((m, t) => (size[t] > size[m] ? t : m)), nn = normal[big];
    let t: V3;
    if (Math.abs(nn[1]) < 0.9) t = unit([nn[2], 0, -nn[0]]);
    else { // a skylight: along its longest side
      const p = [0, 1, 2].map((k) => at(pos, index[3 * big + k])), sides = [less(p[1], p[0]), less(p[2], p[1]), less(p[0], p[2])].sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
      const s = sides[1]; // the longest is the diagonal of its rectangle
      t = unit(less(s, nn.map((c) => c * dot(s, nn)) as V3));
    }
    const s: Sheet = { part, tris, n: nn, t, b: cross(nn, t), d: dot(nn, at(pos, index[3 * big])), u0: Infinity, u1: -Infinity, v0: Infinity, v1: -Infinity, panes: [] };
    for (const i of tris) for (let k = 0; k < 3; k++) {
      const p = at(pos, index[3 * i + k]), u = dot(p, s.t), v = dot(p, s.b);
      s.u0 = Math.min(s.u0, u), s.u1 = Math.max(s.u1, u), s.v0 = Math.min(s.v0, v), s.v1 = Math.max(s.v1, v);
    }
    return s;
  });
}

/** A line of bars: where it crosses the sheet, and the stretches along it that they cover. */
export interface Line { at: number; runs: [number, number][] }
/** Bars [across0, across1, along0, along1] as lines. */
export function lines(bars: [number, number, number, number][]): Line[] {
  const out: (Line & { n: number })[] = [];
  for (const [a0, a1, l0, l1] of bars.sort((p, q) => p[0] + p[1] - q[0] - q[1])) {
    const mid = (a0 + a1) / 2, last = out.at(-1);
    if (last && mid - last.at < 0.06) (last.at = (last.at * last.n + mid) / ++last.n), last.runs.push([l0, l1]);
    else out.push({ at: mid, runs: [[l0, l1]], n: 1 });
  }
  for (const l of out) {
    const runs: [number, number][] = [];
    for (const r of l.runs.sort((p, q) => p[0] - q[0])) {
      const last = runs.at(-1);
      if (last && r[0] < last[1] + 0.15) last[1] = Math.max(last[1], r[1]);
      else runs.push([...r]);
    }
    l.runs = runs;
  }
  return out;
}
/** The share of a..b that l covers. */
const covers = (l: Line, a: number, b: number) => l.runs.reduce((s, r) => s + Math.max(0, Math.min(b, r[1]) - Math.max(a, r[0])), 0) / Math.max(b - a, 1e-3);

/** One rectangle cut at the bars that cross all of it, again and again, then what is still too big for a pane. */
export function cutRect(r: Pane, up: Line[], level: Line[]): Pane[] {
  const split = (at: number[], lo: number, hi: number) => {
    const c = [lo];
    for (const x of at) if (x - c.at(-1)! > SLIVER && hi - x > SLIVER) c.push(x);
    return [...c, hi];
  };
  const cross = (ls: Line[], a: number, b: number) => ls.filter((l) => covers(l, a + 0.08, b - 0.08) > 0.9).map((l) => l.at);
  const us = split(cross(up, r.v0, r.v1), r.u0, r.u1);
  if (us.length > 2) return us.slice(1).flatMap((u, i) => cutRect({ ...r, u0: us[i], u1: u }, up, level));
  const vs = split(cross(level, r.u0, r.u1), r.v0, r.v1);
  if (vs.length > 2) return vs.slice(1).flatMap((v, i) => cutRect({ ...r, v0: vs[i], v1: v }, up, level));
  const w = r.u1 - r.u0, h = r.v1 - r.v0, nu = w > WIDE ? Math.round(w / WIDTH) : 1, nv = h > TALL ? Math.max(2, Math.round(h / HEIGHT)) : 1;
  const beside = (ls: Line[], x: number, a: number, b: number) => ls.some((l) => Math.abs(l.at - x) < 0.13 && covers(l, a, b) > 0.5);
  const bars = (beside(up, r.u0, r.v0, r.v1) ? LEFT : 0) | (beside(up, r.u1, r.v0, r.v1) ? RIGHT : 0) | (beside(level, r.v0, r.u0, r.u1) ? LOW : 0) | (beside(level, r.v1, r.u0, r.u1) ? HIGH : 0);
  return Array.from({ length: nu * nv }, (_, k) => {
    const i = k % nu, j = Math.floor(k / nu);
    return {
      u0: r.u0 + (w * i) / nu, u1: r.u0 + (w * (i + 1)) / nu, v0: r.v0 + (h * j) / nv, v1: r.v0 + (h * (j + 1)) / nv,
      bars: (i === 0 ? bars & LEFT : 0) | (i === nu - 1 ? bars & RIGHT : 0) | (j === 0 ? bars & LOW : 0) | (j === nv - 1 ? bars & HIGH : 0),
    };
  });
}

/** Every sheet of glass in `parts`, with its panes; pauses now and then. */
export function* findPanes(parts: Part[]): Steps<Sheet[]> {
  const found: Sheet[] = [];
  for (let i = 0; i < parts.length; i++) if (GLASS.test(parts[i].mat)) found.push(...sheets(parts[i], i)), yield;
  // sheets in one plane look for their bars together
  const planes: { n: V3; t: V3; b: V3; d: number; sheets: Sheet[]; up: [number, number, number, number][]; level: [number, number, number, number][] }[] = [];
  for (const s of found) {
    const p = planes.find((p) => Math.abs(p.d - s.d) < 0.02 && dot(p.n, s.n) > 0.9999);
    if (p && dot(p.t, s.t) > 0.9999) p.sheets.push(s);
    else planes.push({ n: s.n, t: s.t, b: s.b, d: s.d, sheets: [s], up: [], level: [] });
  }
  const ways: { n: V3; planes: typeof planes }[] = []; // most of a building faces a few ways: ask for the way first
  for (const p of planes) {
    const w = ways.find((w) => dot(w.n, p.n) > 0.9999);
    w ? w.planes.push(p) : ways.push({ n: p.n, planes: [p] });
  }
  let done = 0;
  for (const { pos, index, mat } of parts) {
    if (GLASS.test(mat)) continue;
    for (let i = 0; i < index.length; i += 3) {
      if (++done % 1000 === 0) yield;
      const a = at(pos, index[i]), b = at(pos, index[i + 1]), c = at(pos, index[i + 2]), x = cross(less(b, a), less(c, a)), l = Math.hypot(...x);
      if (l < 1e-6) continue;
      for (const w of ways) if (dot(w.n, x) > 0.995 * l) for (const p of w.planes) {
        const o = dot(p.n, a) - p.d;
        if (o < -0.02 || o > OUT) continue;
        const u = [a, b, c].map((q) => dot(q, p.t)), v = [a, b, c].map((q) => dot(q, p.b));
        const u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v);
        if (u1 - u0 < BAR && v1 - v0 > 2 * (u1 - u0)) p.up.push([u0, u1, v0, v1]);
        else if (v1 - v0 < BAR && u1 - u0 > 2 * (v1 - v0)) p.level.push([v0, v1, u0, u1]);
      }
    }
  }
  for (const p of planes) {
    for (const s of p.sheets) {
      const near = (b: [number, number, number, number][], a0: number, a1: number, l0: number, l1: number) => lines(b.filter((q) => q[1] > a0 - 0.13 && q[0] < a1 + 0.13 && q[3] > l0 && q[2] < l1));
      s.panes = cutRect({ u0: s.u0, u1: s.u1, v0: s.v0, v1: s.v1, bars: 0 }, near(p.up, s.u0, s.u1, s.v0, s.v1), near(p.level, s.v0, s.v1, s.u0, s.u1));
    }
    yield;
  }
  return found;
}
