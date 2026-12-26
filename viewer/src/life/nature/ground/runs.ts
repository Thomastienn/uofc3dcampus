// A paved line as pieces with joints of their own (frames.ts): lines that run on into each other are one run; round a gentle bend the
// joints fan out, so each still crosses the whole path; a sharp bend ends the run, and one arm goes through the corner. Pure.
import type { Strip } from "./laid.ts";

type P = [number, number];
/** m from one joint to the next, about: a path is cut into whole slabs. */
export const SLAB = 1.5;
/** One piece: u = (A.p + b) / (C.p + d) along it, v = q.p + r across it from 0 at its left edge to n; it is where u0 <= u <= u1.
 *  nums: A, b, C, d, q, r, n, u0, u1. soft: the run goes on beyond u0, u1. quad: its corners. */
export interface Piece { nums: number[]; soft: [boolean, boolean]; quad: P[] }

const HARD = Math.cos((35 * Math.PI) / 180);
const FAN = 0.6; // most a joint's gap may shrink or grow at the edge of a bend
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]], dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1];
const unit = (a: P): P => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; };
const dist = (a: P, b: P) => Math.hypot(...sub(a, b));

/** pts without the points less than tol m off the line through the others (Douglas-Peucker). */
export function simple(pts: P[], tol: number): P[] {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1], t = unit(sub(b, a));
  let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = sub(pts[i], a), d = dist(a, b) < 0.01 ? Math.hypot(...p) : Math.abs(p[0] * t[1] - p[1] * t[0]);
    if (d > far) (far = d), (at = i);
  }
  return far <= tol ? [a, b] : [...simple(pts.slice(0, at + 1), tol).slice(0, -1), ...simple(pts.slice(at), tol)];
}

/** Lines of one width and colour that meet end to end and run on nearly straight, as one line each. */
export function joined(strips: Strip[]): Strip[] {
  const ends = new Map<string, number[]>(), used = new Set<number>(), at = (s: Strip, end: boolean) => (end ? s.pts.slice(-2) : s.pts.slice(0, 2)).join();
  strips.forEach((s, i) => [false, true].forEach((e) => (ends.get(at(s, e)) ?? ends.set(at(s, e), []).get(at(s, e))!).push(i)));
  const turned = (pts: number[]) => Array.from({ length: pts.length / 2 }, (_, i) => pts.slice(pts.length - 2 * i - 2, pts.length - 2 * i)).flat();
  const heading = (p: number[], i: number) => unit([p[i + 2] - p[i], p[i + 3] - p[i + 1]]);
  return strips.flatMap((s, i) => {
    if (used.has(i)) return [];
    used.add(i);
    let pts = s.pts;
    for (let side = 0; side < 2; side++, pts = turned(pts))
      for (;;) {
        const d = heading(pts, pts.length - 4);
        let best = HARD, next: { j: number; pts: number[] } | undefined;
        for (const j of ends.get(pts.slice(-2).join()) ?? []) {
          const o = strips[j];
          if (used.has(j) || o.w !== s.w || o.c !== s.c) continue;
          const q = at(o, false) === pts.slice(-2).join() ? o.pts : turned(o.pts), k = dot(d, heading(q, 0));
          if (k > best) (best = k), (next = { j, pts: q });
        }
        if (!next) break;
        used.add(next.j);
        pts = [...pts, ...next.pts.slice(2)];
      }
    return [{ ...s, pts }];
  });
}

/** One run's pieces, or where it has to be cut in two first. slabs: u and v count slabs, else metres. */
function run(pts: P[], w: number, slabs: boolean): Piece[] | number {
  const h = w / 2, reach = Math.max(2, h), line: P[] = [], from: number[] = []; // from: the corner of pts a point is, -1: none
  const way = pts.slice(1).map((p, i) => unit(sub(p, pts[i])));
  for (let i = 1; i < way.length; i++) if (dot(way[i - 1], way[i]) < HARD) return i;
  // the fan of a bend stays near it, and between two bends the joints lie square to the path
  pts.forEach((p, i) => {
    line.push(p), from.push(i);
    if (i === way.length) return;
    const l = dist(p, pts[i + 1]), a = i ? reach : 0, b = i + 1 < way.length ? reach : 0;
    if (a + b === 0 || l < a + b + 1) return;
    for (const d of [a, l - b]) if (d > 0 && d < l) line.push([p[0] + way[i][0] * d, p[1] + way[i][1] * d]), from.push(-1);
  });
  const dir = line.slice(1).map((p, i) => unit(sub(p, line[i]))), long = dir.map((_, i) => dist(line[i], line[i + 1])), len = long.reduce((s, l) => s + l, 0);
  /** Per point, how far the joint there leans off square, as m along the path per m across it, seen from the piece i. */
  const lean = (k: number, i: number) => {
    const f = k > 0 && k < dir.length ? unit([dir[k - 1][0] + dir[k][0], dir[k - 1][1] + dir[k][1]]) : dir[i];
    return dot(f, [-dir[i][1], dir[i][0]]) / dot(f, dir[i]);
  };
  const per = slabs ? Math.max(1, Math.round(len / SLAB)) / len : 1, across = slabs ? Math.max(1, Math.round(w / SLAB)) / w : 1;
  const past = slabs ? Math.ceil(h * per - 0.01) : h; // whole slabs over the round end
  const out: Piece[] = [];
  for (let i = 0, u = 0; i < dir.length; u += long[i] * per, i++) {
    // x along the piece and y across it from its first point: the joints at its ends are x = -y k0 and x = l - y k1
    const l = long[i], k0 = lean(i, i), k1 = lean(i + 1, i), t = dir[i], n: P = [-t[1], t[0]], o = line[i];
    if (h * Math.abs(k0 - k1) > FAN * l && dir.length > 1) {
      const c = [i, i + 1].filter((k) => from[k] > 0 && from[k] < pts.length - 1).sort((a, b) => Math.abs(lean(b, i)) - Math.abs(lean(a, i)))[0];
      if (c !== undefined) return from[c];
    }
    // s = 1 + y (k0 - k1) / l, u = u0 + per (x + y k0) / s
    const du = per * l, s = (k0 - k1) / l, C: P = [n[0] * s, n[1] * s], d = 1 - dot(C, o);
    const G: P = [per * (t[0] + n[0] * k0) + u * C[0], per * (t[1] + n[1] * k0) + u * C[1]], b = u * d - per * (dot(t, o) + k0 * dot(n, o));
    const ends = [i ? u : u - past, i < dir.length - 1 ? u + du : u + du + past];
    const at = (e: number, y: number): P => { const x = ((e - u) / per) * (1 + y * s) - y * k0; return [o[0] + t[0] * x + n[0] * y, o[1] + t[1] * x + n[1] * y]; };
    out.push({ nums: [...G, b, ...C, d, n[0] * across, n[1] * across, across * (h - dot(n, o)), w * across, ...ends],
      soft: [i > 0, i < dir.length - 1], quad: [at(ends[0], -h), at(ends[1], -h), at(ends[1], h), at(ends[0], h)] });
  }
  return out;
}

/** A line's runs, each with its length and its pieces. */
export function runs({ w, pts }: Strip, slabs = true): { long: number; pieces: Piece[] }[] {
  const line = simple(Array.from({ length: pts.length / 2 }, (_, i): P => [pts[2 * i], pts[2 * i + 1]]), 0.1).filter((p, i, a) => !i || i === a.length - 1 || (dist(p, a[i - 1]) > 0.5 && dist(p, a[a.length - 1]) > 0.5));
  const cut = (l: P[]): { long: number; pieces: Piece[] }[] => {
    const got = run(l, w, slabs);
    return typeof got === "number" ? [...cut(l.slice(0, got + 1)), ...cut(l.slice(got))] : [{ long: l.reduce((s, p, i) => s + (i ? dist(p, l[i - 1]) : 0), 0), pieces: got }];
  };
  return line.length > 1 && dist(line[0], line[line.length - 1]) + line.length > 2.05 ? cut(line) : [];
}
