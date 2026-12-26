// The rooms behind a building's panes: storeys at the heights that cross the fewest panes, and walls that meet the outside where a bar or
// the wall between two windows is, so no pane looks into two rooms. A guess for looks only: the real rooms are in the floor plans.
import type { Sheet, V3, Pane } from "./panes.ts";

/** The room behind a pane, on its sheet's own axes, m; `seed` and `storey`: 0..255, the same for all panes of the room and of the storey. */
export interface Room { u0: number; u1: number; v0: number; v1: number; seed: number; storey: number }

/** 0..1 out of whole numbers. */
export const hash = (...k: number[]) => {
  let h = 2166136261;
  for (const v of k) h = Math.imul(h ^ Math.round(v), 16777619), h ^= h >>> 13;
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
};

/** Storey height and the height of one floor, m: the pair whose floors cut the least glass. `rows`: [low, high, area] of panes. */
export function storeys(rows: [number, number, number][]): { h: number; at: number } {
  const seen = new Map<string, [number, number, number]>();
  for (const [a, b, s] of rows) {
    const k = `${a.toFixed(1)},${b.toFixed(1)}`, r = seen.get(k);
    r ? (r[2] += s) : seen.set(k, [a, b, s]);
  }
  let best = Infinity, out = { h: 4, at: 0 };
  for (let h = 3.2; h < 5.3; h += 0.1) for (let at = 0; at < h; at += 0.1) {
    let cost = 0;
    for (const [a, b, s] of seen.values()) {
      const f = at + Math.ceil((a - at) / h) * h; // the first floor over the pane's sill
      if (f < b) cost += s * Math.min(f - a, b - f, 1);
    }
    cost += 0.02 * Math.abs(h - 4) * rows.length; // none better: about 4 m
    if (cost < best - 1e-9) (best = cost), (out = { h, at });
  }
  return out;
}

const point = (s: Sheet, u: number): V3 => [0, 1, 2].map((k) => s.t[k] * u + s.n[k] * s.d) as V3;

/** How far along its wall each upright sheet's own `u` starts: sheets of one plane share a wall, and so do those of a curve, end to end. */
export function walls(sheets: Sheet[]): Map<Sheet, { wall: number; off: number }> {
  const planes: { s: Sheet; u0: number; u1: number; all: Sheet[] }[] = [];
  for (const s of sheets) {
    const p = planes.find((p) => Math.abs(p.s.d - s.d) < 0.3 && p.s.t[0] * s.t[0] + p.s.t[2] * s.t[2] > 0.9995 && s.u0 < p.u1 + 12 && s.u1 > p.u0 - 12);
    if (p) p.all.push(s), (p.u0 = Math.min(p.u0, s.u0)), (p.u1 = Math.max(p.u1, s.u1));
    else planes.push({ s, u0: s.u0, u1: s.u1, all: [s] });
  }
  const next = planes.map((p) => {
    const e = point(p.s, p.u1);
    return planes.findIndex((q) => {
      if (q === p || p.s.n[0] * q.s.n[0] + p.s.n[2] * q.s.n[2] < 0.88) return false;
      const b = point(q.s, q.u0);
      return Math.hypot(b[0] - e[0], b[2] - e[2]) < 0.6;
    });
  });
  const out = new Map<Sheet, { wall: number; off: number }>(), first = planes.map((_, i) => !next.includes(i)), done = new Set<number>();
  const run = (i: number) => {
    const wall = i;
    for (let s = 0; i >= 0 && !done.has(i); i = next[i]) {
      done.add(i);
      const p = planes[i];
      for (const q of p.all) out.set(q, { wall, off: s - p.u0 });
      s += p.u1 - p.u0;
    }
  };
  planes.forEach((_, i) => first[i] && run(i));
  planes.forEach((_, i) => run(i)); // a round tower has no first
  return out;
}

/** The room behind each upright pane. `seed`: the building's. */
export function rooms(sheets: Sheet[], seed: number): Map<Pane, Room> {
  const upright = sheets.filter((s) => Math.abs(s.n[1]) < 0.7), out = new Map<Pane, Room>();
  const floors = storeys(upright.flatMap((s) => s.panes.map((p) => [p.v0, p.v1, (p.u1 - p.u0) * (p.v1 - p.v0)] as [number, number, number])));
  const rows = new Map<string, { a: number; b: number; pane: Pane; off: number }[]>();
  for (const [s, { wall, off }] of walls(upright)) for (const pane of s.panes) {
    // a pane may reach half a metre past a floor: a hall behind taller ones
    const lo = Math.floor((pane.v0 + 0.5 - floors.at) / floors.h), hi = Math.max(lo, Math.floor((pane.v1 - 0.5 - floors.at) / floors.h));
    const k = `${wall},${lo},${hi}`, r = rows.get(k), e = { a: pane.u0 + off, b: pane.u1 + off, pane, off };
    r ? r.push(e) : rows.set(k, [e]);
  }
  for (const [key, row] of rows) {
    const [wall, lo, hi] = key.split(",").map(Number);
    // where a wall may stand: between two columns of panes
    row.sort((p, q) => p.a + p.b - q.a - q.b);
    const cuts = [row[0].a];
    let end = -Infinity;
    for (const { a, b } of row) {
      if (a > end + 0.02 && end > -Infinity) cuts.push((a + end) / 2);
      else if (Math.abs(a - end) <= 0.02) cuts.push(end);
      end = Math.max(end, b);
    }
    cuts.push(end);
    let u0 = cuts[0], n = 0;
    const spans: [number, number][] = [];
    for (const last = cuts.at(-1)!; !n || u0 < last - 0.01; n++) {
      const want = u0 + 4.5 + 5 * hash(seed, wall, lo, n), left = cuts.filter((c) => c > u0 + 0.5);
      let u1 = left.length ? left.reduce((m, c) => (Math.abs(c - want) < Math.abs(m - want) ? c : m)) : last;
      if (last - u1 < 2.5) u1 = last; // no closet at the end
      spans.push([u0, u1]);
      u0 = u1;
    }
    const v0 = floors.at + lo * floors.h, v1 = floors.at + (hi + 1) * floors.h;
    for (const { a, b, pane, off } of row) {
      const mid = (a + b) / 2, i = Math.max(0, spans.findIndex(([, e]) => mid < e)), [s, e] = spans[i];
      out.set(pane, { u0: Math.min(s, a) - off, u1: Math.max(e, b) - off, v0: Math.min(v0, pane.v0), v1: Math.max(v1, pane.v1), seed: Math.floor(256 * hash(seed, wall, lo, i, 7)), storey: Math.floor(256 * hash(seed, lo, 3)) });
    }
  }
  return out;
}
