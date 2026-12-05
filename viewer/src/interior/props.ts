// Interior props of one floor (schema/floorplan.ts Prop) from its plan and NavGraph. Pure, run offline by bake.ts.
// Everything is computed on world points (toWorld), so a rotated page needs no extra care.
import type { BoxProp, Floor, NavGraph, PathCommand, Point, Prop } from "../../../schema/floorplan";
import { SHELL_H } from "../campus/building.ts";
import { inside, rings, toWorld, type Xform } from "../geometry.ts";
import { levelProps, type Line } from "./steps.ts";

const DOOR_W = 0.9, ENTRANCE_W = 1.8, LEAF = 0.1; // m
/** How far each leaf of a door stands from the middle of its opening, w m wide: 0 for a single door. */
export const pairOffset = (w = 0) => (w >= 2 * DOOR_W ? w / 4 : 0);
const SIGN_X = 0.8, SIGN_OFF = 0.03; // m, washroom sign centre beside its door, off the wall on the corridor side
const PILLAR_MIN = 0.2, PILLAR_MAX = 1.2; // m, side of a hole counted as a pillar
const VOID_MIN = 3; // m, side of a hole in a corridor counted as an open void
const SEAT = 0.54; // m, seat centres along a seating row (models/_interior/REFERENCE.md 10)
const ROW_MIN = 2; // m, shorter tread lines are aisle steps, seat dividers or ladder rungs, not seat rows
const ROW_GAP = 0.6; // m, a line this close behind a row's front line is part of it (a seat drawn front and back)
const PITCH = [0.7, 1.6]; // m, spacing of real seat rows (wider ones have desks)
const ROWS_MIN = 5; // seat rows that make a room tiered seating
const LINES_MIN = 0.35; // m, lines of seat rows are further apart than tread lines (0.28-0.3 m)
const STEP = 0.15; // m, rise per seating row at most
const TIER_MAX = SHELL_H - 2.1; // m, top row: door-height headroom under the storey's shell
const ROW = 0.8; // m, depth of a seating row
const SAME = 0.15; // m, lines (and pillars) closer than this are one: the plans draw many tread lines twice
const WALL_PROBE = 0.04; // m, a space this far past an outline edge makes it a split, not a wall (walls are 0.07+)
const STAIR_GAP = 0.5; // m, stair-layer lines this close to a stair space are its run drawn past the outline

type Seg = [Point, Point];
/** Oriented box: centre, local +z = unit (ux, uz), w across it, d along it. */
interface Box { x: number; z: number; ux: number; uz: number; w: number; d: number }

const r2 = (v: number) => Math.round(v * 100) / 100;
const area = (r: Point[]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;
/** Angle between two line directions, 0..pi/2. */
const angDiff = (a: number, b: number) => Math.abs(((((a - b) % Math.PI) + 1.5 * Math.PI) % Math.PI) - Math.PI / 2);
const mid = ([a, b]: Seg): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Box around pts with local +z along unit (ux, uz); local x is (uz, -ux). */
function box(pts: Point[], ux: number, uz: number): Box {
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const [x, z] of pts) {
    const u = x * ux + z * uz, v = x * uz - z * ux;
    (u0 = Math.min(u0, u)), (u1 = Math.max(u1, u)), (v0 = Math.min(v0, v)), (v1 = Math.max(v1, v));
  }
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  return { x: u * ux + v * uz, z: u * uz - v * ux, ux, uz, w: v1 - v0, d: u1 - u0 };
}

/** Smallest-area box aligned with one of the outline's edges. */
/** b shrunk about its centre until its corners (less a 0.1 m wall margin) are inside poly.
 * The largest of one or both sides shortened by up to half. */
function inscribed(b: Box, poly: Point[]): Box {
  const fits = (w: number, d: number) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([sx, sz]) => {
    const hx = sx * (w / 2 - 0.1), hz = sz * (d / 2 - 0.1);
    return inside([b.x + hx * b.uz + hz * b.ux, b.z - hx * b.ux + hz * b.uz], poly);
  });
  const ks = Array.from({ length: 11 }, (_, i) => 1 - 0.05 * i);
  const sizes = ks.flatMap((k) => [[b.w, b.d * k], [b.w * k, b.d], [b.w * k, b.d * k]]).sort((p, q) => q[0] * q[1] - p[0] * p[1]);
  const [w, d] = sizes.find(([w, d]) => fits(w, d)) ?? [b.w, b.d]; // none: centre outside, an L-shaped or spiral stair
  return { ...b, w, d };
}

export function obb(pts: Point[]): Box {
  let best = box(pts, 0, 1);
  pts.forEach(([x, z], i) => {
    const [x2, z2] = pts[(i + 1) % pts.length], l = Math.hypot(x2 - x, z2 - z);
    if (l < 1e-6) return;
    const b = box(pts, (x2 - x) / l, (z2 - z) / l);
    if (b.w * b.d < best.w * best.d - 1e-9) best = b;
  });
  return best;
}

const prop = (kind: BoxProp["kind"], b: Box, extra: Partial<BoxProp> = {}): BoxProp =>
  ({ kind, x: r2(b.x), z: r2(b.z), rot: Math.round(Math.atan2(b.ux, b.uz) * 1000) / 1000, w: r2(b.w), d: r2(b.d), ...extra });

/** Tread lines (those along the most common direction) and the run axis across them, rows counted along it. */
export function treads(segs: Seg[]) {
  const ang = segs.map(([a, b]) => Math.atan2(b[1] - a[1], b[0] - a[0]));
  const votes = ang.map((a) => ang.filter((b) => angDiff(a, b) < 0.09).length); // by count: rails are long but few
  const a = ang[votes.indexOf(Math.max(...votes))];
  const along = segs.filter((_, i) => angDiff(ang[i], a) < 0.17);
  const ux = -Math.sin(a), uz = Math.cos(a);
  const t = along.map((s) => mid(s)[0] * ux + mid(s)[1] * uz);
  return { along, ux, uz, t, ...rank(t) };
}

/** Row of each offset: offsets closer than SAME are one row. */
function rank(t: number[]) {
  const starts = [...t].sort((p, q) => p - q).filter((v, i, s) => i === 0 || v - s[i - 1] > SAME);
  return { rows: t.map((v) => starts.filter((s) => s <= v + 1e-9).length - 1), count: starts.length };
}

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

/** Distance from p to polyline l. */
function dist(p: Point, l: Point[]) {
  let d = Infinity;
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]], ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
    const k = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / l2)) : 0;
    d = Math.min(d, Math.hypot(p[0] - a[0] - k * ex, p[1] - a[1] - k * ez));
  }
  return d;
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

/** Props of a floor; ground: it is at ground level, so its stair-layer lines outside the footprint are outdoor steps. */
export function floorProps(floor: Floor, x: Xform, graph: NavGraph | null, ground = false): Prop[] {
  const W = (p: Point) => toWorld(x, p[0], p[1]);
  const prims = new Map(floor.primitives.map((p) => [p.id, p]));
  const spaces = floor.spaces.filter((s) => s.polygon.length > 2).map((s) => {
    const poly = s.polygon.map(W);
    return { s, poly, a: area(poly) };
  });
  const smallest = (p: Point) => spaces.filter((o) => inside(p, o.poly)).sort((a, b) => a.a - b.a)[0];
  /** Edges of poly with no space past them (not a split between two spaces), probed WALL_PROBE out from their middle. */
  const walls = (poly: Point[]) => poly.map((p, i): Seg => [p, poly[(i + 1) % poly.length]]).filter(([a, b]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = mid([a, b]), n: Point = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
    return !l || ![1, -1].every((k) => spaces.some((o) => inside([m[0] + k * WALL_PROBE * n[0], m[1] + k * WALL_PROBE * n[1]], o.poly)));
  });
  const nodes = graph?.nodes.filter((n) => n.floorId === floor.id) ?? [];
  /** The room -> corridor door of a space drawn in the plan (rot), not one into the next room. */
  const corridorDoor = (id: string) =>
    graph?.edges.filter((e) => e.from === id && !e.room).map((e) => nodes.find((n) => n.id === e.to && n.rot !== undefined)).find((n) => n);
  const shafts = spaces.filter((o) => o.s.kind === "elevator" || /V$/.test(o.s.label ?? "")); // see shaft below
  const halls = nodes.filter((n) => n.kind === "corridor").map((n) => n.point);
  const out: Prop[] = [];

  // tread lines, deduped, per smallest space containing their middle
  const segs: Seg[] = [], src: string[] = [];
  for (const id of floor.features.filter((f) => f.kind === "stair_lines").flatMap((f) => f.shapeIds)) {
    const p = prims.get(id);
    if (p?.kind !== "path") continue;
    for (const r of rings(p.commands)) {
      if (r.length > 3 && Math.hypot(r[0][0] - r.at(-1)![0], r[0][1] - r.at(-1)![1]) < 1e-3) continue; // closed: a newel post, not a tread
      for (let i = 1; i < r.length; i++) {
        const s: Seg = [W(r[i - 1]), W(r[i])];
        const near = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]) < SAME;
        if (!segs.some(([a, b]) => (near(a, s[0]) && near(b, s[1])) || (near(a, s[1]) && near(b, s[0])))) segs.push(s), src.push(id);
      }
    }
  }
  // per space: its segments, and its source lines rejoined as polylines (seating rows)
  const lines = new Map<string, Seg[]>(), chains = new Map<string, { id: string; pts: Point[] }[]>();
  const outdoors: Seg[] = [];
  const footprint = floor.features.filter((f) => f.kind === "building_footprint").flatMap((f) => f.shapeIds)
    .flatMap((id) => { const p = prims.get(id); return p?.kind === "path" ? rings(p.commands).map((r) => r.map(W)) : []; });
  segs.forEach((s, i) => {
    const o = smallest(mid(s));
    // in the footprint but no space: in a wall gap between spaces, or an unmapped plant area (ICT's high bay catwalks)
    if (!o) {
      const gap = spaces.some(({ poly }) => dist(mid(s), [...poly, poly[0]]) < STAIR_GAP);
      if (gap || (ground && !footprint.some((r) => r.length > 2 && inside(mid(s), r)))) outdoors.push(s);
      return;
    }
    lines.set(o.s.id, [...(lines.get(o.s.id) ?? []), s]);
    const cs = chains.get(o.s.id) ?? chains.set(o.s.id, []).get(o.s.id)!, c = cs.at(-1);
    if (c?.id === src[i] && Math.hypot(c.pts.at(-1)![0] - s[0][0], c.pts.at(-1)![1] - s[0][1]) < 1e-9) c.pts.push(s[1]);
    else cs.push({ id: src[i], pts: [...s] });
  });

  const pillars: Point[] = [], level: Line[] = outdoors.map((l) => ({ s: l, walls: [] }));
  for (const { s, poly } of spaces) {
    const own = lines.get(s.id) ?? [];
    if (s.kind === "stair") {
      // curved walls (a round stair tower): the box would poke through them
      const round = s.shapeIds.map((id) => prims.get(id)).some((p) => p?.kind === "path" && p.commands.some((c) => c[0] === "C"));
      const fit = (b: Box) => (round ? inscribed(b, poly) : b);
      const t = own.length >= 3 ? treads(own) : null;
      if (t && t.along.length >= 3) {
        // a switchback shows two flights side by side: short treads on both sides of the centre line
        const b = fit(box(poly, t.ux, t.uz)), vc = b.x * t.uz - b.z * t.ux;
        const side = t.along.filter(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.6 * b.w).map((l) => Math.sign(mid(l)[0] * t.uz - mid(l)[1] * t.ux - vc));
        const two = side.filter((v) => v < 0).length >= 2 && side.filter((v) => v > 0).length >= 2;
        out.push(prop("stair", b, { treads: t.count, flights: two ? 2 : 1 }));
      }
      else {
        const b = obb(poly);
        out.push(prop("stair", fit(b.w > b.d ? box(poly, b.uz, -b.ux) : b))); // long axis = run
      }
    }
    if (s.kind === "elevator") {
      const b = obb(poly);
      // its own corridor door, else the nearest corridor or door node
      const n = corridorDoor(s.id) ?? nodes.filter((n) => n.kind === "corridor" || n.kind === "door")
        .sort((p, q) => Math.hypot(p.point[0] - b.x, p.point[1] - b.z) - Math.hypot(q.point[0] - b.x, q.point[1] - b.z))[0];
      if (!n) out.push(prop("elevator", b));
      else {
        // face the box side nearest the direction to that node, but not one onto another shaft (its wall would hide the front)
        const dx = n.point[0] - b.x, dz = n.point[1] - b.z;
        const sides = ([[b.ux, b.uz], [-b.ux, -b.uz], [b.uz, -b.ux], [-b.uz, b.ux]] as Point[]).map(([fx, fz]) => {
          const c = box(poly, fx, fz), k = c.d / 2 + 0.5;
          return { c, dot: fx * dx + fz * dz, open: !shafts.some((o) => o.s !== s && inside([c.x + fx * k, c.z + fz * k], o.poly)) };
        });
        out.push(prop("elevator", sides.sort((p, q) => +q.open - +p.open || q.dot - p.dot)[0].c));
      }
    }
    if (s.kind === "elevator" || /V$/.test(s.label ?? "")) out.push({ kind: "shaft", ring: poly.map(([a, b]) => [r2(a), r2(b)]) });
    if (s.kind === "washroom") {
      // on the corridor side of the wall beside its corridor door, else outside its edge nearest a corridor node
      const n = corridorDoor(s.id);
      let at: [number, number, number, number] | null = null; // x, z, facing
      if (n) {
        const fx = Math.sin(n.rot!), fz = Math.cos(n.rot!);
        at = [n.point[0] + fz * SIGN_X + fx * SIGN_OFF, n.point[1] - fx * SIGN_X + fz * SIGN_OFF, fx, fz];
      } else {
        let best = Infinity;
        poly.forEach((a, i) => {
          const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = mid([a, b]);
          if (l < DOOR_W) return;
          let fx = (a[1] - b[1]) / l, fz = (b[0] - a[0]) / l;
          if (inside([m[0] + 0.1 * fx, m[1] + 0.1 * fz], poly)) (fx = -fx), (fz = -fz);
          const d = Math.min(...halls.map(([hx, hz]) => Math.hypot(m[0] + 0.5 * fx - hx, m[1] + 0.5 * fz - hz)));
          if (d < best) (best = d), (at = [m[0] + fx * SIGN_OFF, m[1] + fz * SIGN_OFF, fx, fz]);
        });
      }
      const [x, z, fx, fz] = at ?? [...W(s.centroid), 0, 1];
      out.push({ kind: "washroom", x: r2(x), z: r2(z), rot: Math.round(Math.atan2(fx, fz) * 1000) / 1000 });
    }
    // a V space is a shaft or plant space (see shaft above): its line sets are ladders and catwalk stairs, not rows
    const seats = s.kind === "room" && !/V$/.test(s.label ?? "")
      ? seating((chains.get(s.id) ?? []).map((c) => c.pts), corridorDoor(s.id)?.point ?? null).filter((p) => inside([p.x, p.z], poly)) : [];
    out.push(...seats);
    // steps, ramps and rails: walked floor's lines off any stair (a stair's run is often drawn past its outline); not a
    // tiered room's (its aisle steps), nor a V space's (ladders, catwalk stairs)
    if (["corridor", "entrance", "unknown", "room"].includes(s.kind) && !/V$/.test(s.label ?? "") && !seats.length)
      level.push(...own.map((l) => ({ s: l, walls: walls(poly) })));

    // holes: the parser kept only the largest ring of each shape as the polygon
    for (const id of s.shapeIds) {
      const p = prims.get(id);
      if (p?.kind !== "path") continue;
      const parts: PathCommand[][] = [];
      for (const c of p.commands) c[0] === "M" ? parts.push([c]) : parts.at(-1)?.push(c);
      const rs = parts.map((cmds) => ({ curved: cmds.some((c) => c[0] === "C"), ring: (rings(cmds)[0] ?? []).map(W) })).filter((r) => r.ring.length > 2);
      if (rs.length < 2) continue;
      const outer = rs.reduce((a, b) => (area(b.ring) > area(a.ring) ? b : a));
      for (const { curved, ring } of rs) {
        if (ring === outer.ring) continue;
        const b = obb(ring), big = Math.max(b.w, b.d);
        if (big >= PILLAR_MIN && big <= PILLAR_MAX && Math.min(b.w, b.d) / big >= 0.8) {
          if (pillars.some(([px, pz]) => Math.hypot(px - b.x, pz - b.z) < 0.1)) continue; // also a hole of the space next door
          pillars.push([b.x, b.z]);
          out.push(prop("pillar", { ...b, w: big, d: big }, curved ? { round: true } : {}));
        } else if (s.kind === "corridor" && big >= VOID_MIN && !spaces.some((o) => o.s !== s && inside([b.x, b.z], o.poly)))
          out.push({ kind: "void", ring: ring.map(([a, c]) => [r2(a), r2(c)]) }); // not a room drawn inside the corridor
      }
    }
  }

  const stairs = spaces.filter((o) => o.s.kind === "stair");
  const offStair = (l: Seg) => !stairs.some(({ poly }) => [...l, mid(l)].some((p) => inside(p, poly) || dist(p, [...poly, poly[0]]) < STAIR_GAP));
  out.push(...levelProps(level.filter((l) => offStair(l.s))));

  const entrances: Point[] = [];
  for (const n of nodes) {
    if (n.kind === "door" && n.rot !== undefined) {
      // an opening two leaves wide is a door pair (the plans draw double doors 1.9-2.2 m): side by side on the wall line
      const off = pairOffset(n.w), ux = Math.cos(n.rot), uz = -Math.sin(n.rot);
      for (const s of off ? [-1, 1] : [0]) out.push({ kind: "door", x: n.point[0] + s * off * ux, z: n.point[1] + s * off * uz, rot: n.rot, w: DOOR_W, d: LEAF });
    }
    if (n.kind !== "exit") continue;
    // nearest space edge: the door stands on it, facing away from the space behind it
    let best: { d: number; q: Point; ex: number; ez: number } | null = null;
    for (const { poly } of spaces)
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
        if (!l2) continue;
        const k = Math.max(0, Math.min(1, ((n.point[0] - a[0]) * ex + (n.point[1] - a[1]) * ez) / l2));
        const q: Point = [a[0] + k * ex, a[1] + k * ez], d = Math.hypot(n.point[0] - q[0], n.point[1] - q[1]);
        if (!best || d < best.d) best = { d, q, ex, ez };
      }
    if (!best) continue;
    const { q, ex, ez } = best;
    if (entrances.some(([a, b]) => Math.hypot(a - q[0], b - q[1]) < ENTRANCE_W)) continue; // two exit nodes at one door
    entrances.push(q);
    const l = Math.hypot(ex, ez);
    let [fx, fz] = [-ez / l, ex / l];
    if (spaces.some((o) => inside([q[0] + 0.5 * fx, q[1] + 0.5 * fz], o.poly))) [fx, fz] = [-fx, -fz];
    out.push(prop("entrance", { x: q[0], z: q[1], ux: fx, uz: fz, w: ENTRANCE_W, d: LEAF }));
  }
  return out;
}
