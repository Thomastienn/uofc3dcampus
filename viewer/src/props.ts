// Interior props of one floor (schema/floorplan.ts Prop) from its plan and NavGraph. Pure, run offline by bake.ts.
// Everything is computed on world points (toWorld), so a rotated page needs no extra care.
import type { BoxProp, Floor, NavGraph, PathCommand, Point, Prop } from "../../schema/floorplan";
import { inside, rings, toWorld, type Xform } from "./geometry.ts";

const DOOR_W = 0.9, ENTRANCE_W = 1.8, LEAF = 0.1; // m
const SIGN_X = 0.8, SIGN_OFF = 0.03; // m, washroom sign centre beside its door, off the wall on the corridor side
const PILLAR_MIN = 0.2, PILLAR_MAX = 1.2; // m, side of a hole counted as a pillar
const VOID_MIN = 3; // m, side of a hole in a corridor counted as an open void
const SEATS_MIN = 10; // tread lines that make a room tiered seating
const STEP = 0.15; // m, rise per seating row
const ROW = 0.8; // m, depth of a seating row
const SAME = 0.15; // m, lines (and pillars) closer than this are one: the plans draw many tread lines twice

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

/** Tiered seating from a room's tread lines. Curved rows rise away from their common centre (the stage);
 * straight rows rise away from the room's corridor door, if known. */
export function seating(segs: Seg[], door: Point | null): BoxProp[] {
  const dir = segs.map((s) => {
    const l = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
    return { s, l, m: mid(s), dx: (s[1][0] - s[0][0]) / l, dz: (s[1][1] - s[0][1]) / l };
  });
  /** Least-squares point on every segment's normal line: sum (d d^T) f = sum d (d . m); null if all are parallel. */
  const centre = (ds: typeof dir): Point | null => {
    let a = 0, b = 0, c = 0, ex = 0, ez = 0;
    for (const { m, dx, dz } of ds) {
      const k = dx * m[0] + dz * m[1];
      (a += dx * dx), (b += dx * dz), (c += dz * dz), (ex += dx * k), (ez += dz * k);
    }
    const det = a * c - b * b;
    return det > 1e-6 * (a + c) ** 2 ? [(c * ex - b * ez) / det, (a * ez - b * ex) / det] : null;
  };
  const tangent = (f: Point) => dir.filter(({ m, dx, dz }) => Math.abs(dx * (m[0] - f[0]) + dz * (m[1] - f[1])) < 0.25 * Math.hypot(m[0] - f[0], m[1] - f[1]));
  let f = centre(dir);
  if (f) f = centre(tangent(f)); // refit without the radial aisle steps
  const rows = f ? tangent(f) : [];
  if (f && rows.length >= 0.7 * segs.length) {
    const r = rows.map(({ m }) => Math.hypot(m[0] - f[0], m[1] - f[1]));
    const { rows: row } = rank(r);
    return rows.map(({ m, l }, i) => prop("seating", { x: m[0], z: m[1], ux: (m[0] - f[0]) / r[i], uz: (m[1] - f[1]) / r[i], w: l, d: ROW }, { y: r2(row[i] * STEP) }));
  }
  let t = treads(segs);
  if (door && door[0] * t.ux + door[1] * t.uz > t.t.reduce((p, q) => p + q, 0) / t.t.length)
    t = treads(segs.map(([p, q]) => [q, p])); // reversed lines: the run axis flips
  return t.along.map((l, i) => {
    const m = mid(l);
    return prop("seating", { x: m[0], z: m[1], ux: t.ux, uz: t.uz, w: Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]), d: ROW }, { y: r2(t.rows[i] * STEP) });
  });
}

export function floorProps(floor: Floor, x: Xform, graph: NavGraph | null): Prop[] {
  const W = (p: Point) => toWorld(x, p[0], p[1]);
  const prims = new Map(floor.primitives.map((p) => [p.id, p]));
  const spaces = floor.spaces.filter((s) => s.polygon.length > 2).map((s) => {
    const poly = s.polygon.map(W);
    return { s, poly, a: area(poly) };
  });
  const smallest = (p: Point) => spaces.filter((o) => inside(p, o.poly)).sort((a, b) => a.a - b.a)[0];
  const nodes = graph?.nodes.filter((n) => n.floorId === floor.id) ?? [];
  /** The room -> corridor door of a space (only those carry rot). */
  const corridorDoor = (id: string) =>
    graph?.edges.filter((e) => e.from === id).map((e) => nodes.find((n) => n.id === e.to && n.rot !== undefined)).find((n) => n);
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
  const lines = new Map<string, Seg[]>(), drawn = new Map<string, Set<string>>(); // drawn: source lines (a curve is many segments)
  segs.forEach((s, i) => {
    const o = smallest(mid(s));
    if (o) lines.set(o.s.id, [...(lines.get(o.s.id) ?? []), s]), drawn.set(o.s.id, (drawn.get(o.s.id) ?? new Set()).add(src[i]));
  });

  const pillars: Point[] = [];
  for (const { s, poly } of spaces) {
    const own = lines.get(s.id) ?? [];
    if (s.kind === "stair") {
      const t = own.length >= 3 ? treads(own) : null;
      if (t && t.along.length >= 3) out.push(prop("stair", box(poly, t.ux, t.uz), { treads: t.count }));
      else {
        const b = obb(poly);
        out.push(prop("stair", b.w > b.d ? box(poly, b.uz, -b.ux) : b)); // long axis = run
      }
    }
    if (s.kind === "elevator") {
      const b = obb(poly);
      // its own corridor door, else the nearest corridor or door node
      const n = corridorDoor(s.id) ?? nodes.filter((n) => n.kind === "corridor" || n.kind === "door")
        .sort((p, q) => Math.hypot(p.point[0] - b.x, p.point[1] - b.z) - Math.hypot(q.point[0] - b.x, q.point[1] - b.z))[0];
      if (!n) out.push(prop("elevator", b));
      else {
        // face the box side nearest the direction to that node
        const dx = n.point[0] - b.x, dz = n.point[1] - b.z;
        const [fx, fz] = ([[b.ux, b.uz], [-b.ux, -b.uz], [b.uz, -b.ux], [-b.uz, b.ux]] as Point[])
          .sort((p, q) => q[0] * dx + q[1] * dz - (p[0] * dx + p[1] * dz))[0];
        out.push(prop("elevator", box(poly, fx, fz)));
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
    if (s.kind === "room" && !/V$/.test(s.label ?? "") && (drawn.get(s.id)?.size ?? 0) >= SEATS_MIN) {
      const rows = seating(own, corridorDoor(s.id)?.point ?? null)
        .filter((p, i, a) => !a.slice(0, i).some((q) => q.y === p.y && Math.hypot(q.x - p.x, q.z - p.z) < SAME)); // a row drawn twice
      if (rows.length >= SEATS_MIN) out.push(...rows); // fewer: lines along walls or a few steps, not a theatre
    }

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

  const entrances: Point[] = [];
  for (const n of nodes) {
    if (n.kind === "door" && n.rot !== undefined)
      out.push({ kind: "door", x: n.point[0], z: n.point[1], rot: n.rot, w: DOOR_W, d: LEAF });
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
