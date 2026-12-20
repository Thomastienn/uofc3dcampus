// Tiered seating of a lecture theatre, from the tread lines its plan draws. Pure.
import type { BoxProp, Point } from "../../../../schema/floorplan";
import { SHELL_H } from "../../campus/building.ts";
import { angDiff, dist, mid, prop, r2, SAME } from "./shapes.ts";

const SEAT = 0.54; // m, seat centres along a seating row (models/_interior/REFERENCE.md 10)
const ROW_MIN = 2; // m, shorter tread lines are aisle steps, seat dividers or ladder rungs, not seat rows
const ROW_GAP = 0.6; // m, a line this close behind a row's front line is part of it (a seat drawn front and back)
const PITCH = [0.7, 1.6]; // m, spacing of real seat rows (wider ones have desks)
const ROWS_MIN = 5; // seat rows that make a room tiered seating
const LINES_MIN = 0.35; // m, lines of seat rows are further apart than tread lines (0.28-0.3 m)
const STEP = 0.15; // m, rise per seating row at most
const TIER_MAX = SHELL_H - 2.1; // m, top row: door-height headroom under the storey's shell
const ROW = 0.8; // m, depth of a seating row

const median = (v: number[]) => [...v].sort((p, q) => p - q)[v.length >> 1];
const len = (l: Point[]) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);

/** Point at distance s along polyline l. */
function at(l: Point[], s: number): Point {
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]], k = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= k || i === l.length - 1) return [a[0] + ((b[0] - a[0]) * s) / k, a[1] + ((b[1] - a[1]) * s) / k];
    s -= k;
  }
  return l[0];
}

/**
 * Tiered seating from a room's tread lines (polylines), one prop per seat, or none if they are not seat
 * rows: real rows are long, concentric (curved) or parallel (straight), ROWS_MIN or more, about a seat
 * row apart. Curved rows rise away from their common centre (the stage); straight rows rise away from
 * the room's corridor door, if known.
 */
export function seating(lines: Point[][], door: Point | null): BoxProp[] {
  const long = lines.filter((l) => len(l) >= ROW_MIN);
  const dir = long.flatMap((l, k) => l.slice(1).map((q, i) => {
    const p = l[i], n = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { k, l: n, m: mid([p, q]), dx: (q[0] - p[0]) / n, dz: (q[1] - p[1]) / n };
  })).filter((d) => d.l > 1e-6);
  /** Least-squares point on every segment's normal line: sum (d d^T) f = sum d (d . m); null if all are parallel. */
  const centre = (ds: typeof dir): Point | null => {
    let a = 0, b = 0, c = 0, ex = 0, ez = 0;
    for (const { m, dx, dz, l } of ds) {
      const k = dx * m[0] + dz * m[1];
      (a += l * dx * dx), (b += l * dx * dz), (c += l * dz * dz), (ex += l * dx * k), (ez += l * dz * k);
    }
    const det = a * c - b * b;
    return det > 1e-6 * (a + c) ** 2 ? [(c * ex - b * ez) / det, (a * ez - b * ex) / det] : null;
  };
  const tangent = (f: Point) => dir.filter(({ m, dx, dz }) => Math.abs(dx * (m[0] - f[0]) + dz * (m[1] - f[1])) < 0.25 * Math.hypot(m[0] - f[0], m[1] - f[1]));
  const total = dir.reduce((s, d) => s + d.l, 0);
  // each curved line's own centre; the rows' common one is their median (robust to aisle and stage lines)
  const cs = long.map((l, k) => [centre(dir.filter((d) => d.k === k)), len(l)] as const)
    .filter(([c, n], k) => c && Math.hypot(c[0] - long[k][0][0], c[1] - long[k][0][1]) < 10 * n).map(([c]) => c!);
  const f: Point | null = cs.length ? [median(cs.map((c) => c[0])), median(cs.map((c) => c[1]))] : null;
  const tan = f ? tangent(f) : [];
  let rows: Point[][], off: (l: Point[]) => number, face: (p: Point) => Point;
  if (f && tan.reduce((s, d) => s + d.l, 0) >= 0.7 * total) {
    const c = f, on = new Map<number, number>();
    for (const d of tan) on.set(d.k, (on.get(d.k) ?? 0) + d.l);
    rows = long.filter((l, k) => (on.get(k) ?? 0) >= 0.8 * len(l));
    off = (l) => l.reduce((s, p) => s + Math.hypot(p[0] - c[0], p[1] - c[1]), 0) / l.length;
    face = (p) => {
      const r = Math.hypot(p[0] - c[0], p[1] - c[1]);
      return [(p[0] - c[0]) / r, (p[1] - c[1]) / r];
    };
  } else {
    // straight: the direction most of the line length runs along
    const ang = long.map((l) => Math.atan2(l.at(-1)![1] - l[0][1], l.at(-1)![0] - l[0][0]));
    const votes = ang.map((a) => long.reduce((s, l, j) => s + (angDiff(a, ang[j]) < 0.09 ? len(l) : 0), 0));
    const a = ang[votes.indexOf(Math.max(...votes))];
    let ux = -Math.sin(a), uz = Math.cos(a);
    rows = long.filter((l, k) => angDiff(ang[k], a) < 0.1 && Math.hypot(l.at(-1)![0] - l[0][0], l.at(-1)![1] - l[0][1]) > 0.95 * len(l));
    const t = (l: Point[]) => (l[0][0] + l.at(-1)![0]) / 2 * ux + (l[0][1] + l.at(-1)![1]) / 2 * uz;
    if (door && rows.length && door[0] * ux + door[1] * uz > rows.reduce((s, l) => s + t(l), 0) / rows.length) (ux = -ux), (uz = -uz);
    off = t;
    face = () => [ux, uz];
  }
  // rows: each line joins the row of the nearest front line within ROW_GAP before it
  const o = rows.map(off), order = rows.map((_, i) => i).sort((p, q) => o[p] - o[q]);
  const starts: number[] = [];
  for (const i of order) if (!starts.length || o[i] - starts.at(-1)! > ROW_GAP) starts.push(o[i]);
  const gaps = (v: number[]) => median(v.slice(1).map((x, i) => x - v[i]));
  const lines1 = order.map((i) => o[i]).filter((v, j, a) => j === 0 || v - a[j - 1] > SAME); // lines drawn twice once
  // a seat row is drawn as one line or as a seat's front and back; tread lines are closer
  if (starts.length < ROWS_MIN || gaps(starts) < PITCH[0] || gaps(starts) > PITCH[1] || gaps(lines1) < LINES_MIN) return [];
  const rise = Math.min(STEP, TIER_MAX / (starts.length - 1));
  const kept: Point[][] = [], out: BoxProp[] = [];
  // front lines first, the longest of lines drawn twice first
  for (const i of order.sort((p, q) => (Math.abs(o[p] - o[q]) > SAME ? o[p] - o[q] : len(rows[q]) - len(rows[p])))) {
    const l = rows[i], L = len(l), row = starts.filter((s) => s <= o[i] + 1e-9).length - 1;
    if (kept.some((k) => dist(at(l, L / 2), k) < ROW_GAP)) continue; // the same row drawn twice, or a seat's back edge
    kept.push(l);
    const n = Math.floor(L / SEAT + 1e-9);
    for (let j = 0; j < n; j++) {
      const p = at(l, (L - (n - 1) * SEAT) / 2 + j * SEAT), [ux, uz] = face(p);
      if (out.some((q) => q.y === r2(row * rise) && Math.hypot(q.x - p[0], q.z - p[1]) < SEAT / 2)) continue; // where two lines of a row overlap
      out.push(prop("seating", { x: p[0], z: p[1], ux, uz, w: SEAT, d: ROW }, { y: r2(row * rise) }));
    }
  }
  return out;
}
