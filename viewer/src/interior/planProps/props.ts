// Interior props of one floor (schema/floorplan.ts Prop) from its plan and NavGraph. Pure, run offline by bake.ts.
// Everything is computed on world points (toWorld), so a rotated page needs no extra care.
import type { Floor, NavGraph, PathCommand, Point, Prop } from "../../../../schema/floorplan";
import { PILLAR_MAX, VOID_MIN } from "../../campus/building.ts";
import { inside, rings, toWorld, type Xform } from "../../geometry.ts";
import { levelProps, type Line } from "../steps.ts";
import { seating } from "./seating.ts";
import { angDiff, area, box, dist, inscribed, mid, obb, prop, r2, SAME, type Box, type Seg } from "./shapes.ts";

const DOOR_W = 0.9, ENTRANCE_W = 1.8, LEAF = 0.1; // m
/** How far each leaf of a door stands from the middle of its opening, w m wide: 0 for a single door. */
export const pairOffset = (w = 0) => (w >= 2 * DOOR_W ? w / 4 : 0);
/** Half the clear width of a doorway w m wide: door.glb's leaf (0.915 m) or pair, kept off the jambs (outlines count as touching up to 0.03 m apart). */
export const doorHalf = (w = 1) => Math.min(0.46 + pairOffset(w), w / 2 - 0.03);
const SIGN_X = 0.8, SIGN_OFF = 0.03; // m, washroom sign centre beside its door, off the wall on the corridor side
const PILLAR_MIN = 0.2; // m, side of a hole counted as a pillar
const WALL_PROBE = 0.04; // m, a space this far past an outline edge makes it a split, not a wall (walls are 0.07+)
const STAIR_GAP = 0.5; // m, stair-layer lines this close to a stair space are its run drawn past the outline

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

/** Props of a floor; ground: it is at ground level, so its stair-layer lines outside the footprint are outdoor steps. */
export function floorProps(floor: Floor, x: Xform, graph: NavGraph | null, ground = false): Prop[] {
  const W = (p: Point) => toWorld(x, p[0], p[1]);
  const prims = new Map(floor.primitives.map((p) => [p.id, p]));
  const spaces = floor.spaces.filter((s) => s.polygon.length > 2).map((s) => {
    const poly = s.polygon.map(W);
    const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
    return { s, poly, a: area(poly), x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  /** p is in space o; its box first, as a floor has hundreds of spaces and long outlines. */
  const within = (p: Point, o: (typeof spaces)[number]) => p[0] >= o.x0 && p[0] <= o.x1 && p[1] >= o.z0 && p[1] <= o.z1 && inside(p, o.poly);
  const smallest = (p: Point) => spaces.filter((o) => within(p, o)).sort((a, b) => a.a - b.a)[0];
  /** Edges of poly with no space past them (not a split between two spaces), probed WALL_PROBE out from their middle. */
  const walls = (poly: Point[]) => poly.map((p, i): Seg => [p, poly[(i + 1) % poly.length]]).filter(([a, b]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = mid([a, b]), n: Point = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
    return !l || ![1, -1].every((k) => spaces.some((o) => within([m[0] + k * WALL_PROBE * n[0], m[1] + k * WALL_PROBE * n[1]], o)));
  });
  const nodes = graph?.nodes.filter((n) => n.floorId === floor.id) ?? [];
  /** The room -> corridor door of a space drawn in the plan (rot), not one into the next room. */
  const corridorDoor = (id: string) =>
    graph?.edges.filter((e) => e.from === id && !e.room).map((e) => nodes.find((n) => n.id === e.to && n.rot !== undefined)).find((n) => n);
  /** Has a doorway drawn in the plan: a V space with one is a closet one walks into, not a shaft. */
  const entered = (id: string) => !!graph?.edges.some((e) => e.from === id && nodes.some((n) => n.id === e.to && n.rot !== undefined));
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
    if (s.kind === "elevator" || /V$/.test(s.label ?? "") && !entered(s.id)) out.push({ kind: "shaft", ring: poly.map(([a, b]) => [r2(a), r2(b)]) });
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
      level.push(...own.map((l) => ({ s: l, walls: walls(poly), room: s.kind === "room" })));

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
