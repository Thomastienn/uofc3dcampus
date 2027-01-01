// The stairs a walker can climb: each stair prop with the height of every flight and landing, the floor it leads to and the
// holes it needs in that floor and in the ceiling under it. Pure; metres above the floor it climbs from.
import type { BoxProp, NavGraph, Point, StairRun } from "../../../../schema/floorplan";
import { levels, stairWalk } from "../../interior/stair.ts";

/** A box one walks on: +z climbs from `foot` to `head`; a landing has both the same. */
export interface Slope { x: number; z: number; rot: number; w: number; d: number; foot: number; head: number }
/** `line`: the way up as [x, height, z], from the floor before the first flight to the floor after the last. `at`: metres along it at each point.
 * `holes`: convex outlines. */
export interface Well { prop: BoxProp; from: string; to: string; rise: number; slopes: Slope[]; line: [number, number, number][]; at: number[]; holes: Point[][] }

const LEAST = 3.4, STOREY = 4; // m: a storey lower than the walls and ceiling drawn (3.2 m) is walked as a usual one
/** Metres a storey is drawn and climbed as. A mezzanine, or a building whose storeys layout.json fits lower, would stand in the corridor below. */
export const drawnRise = (rise: number) => (rise < LEAST ? STOREY : rise);
const UNDER = 1.55; // m: the highest landing with room to stand under the ceiling drawn (3.2 m)
const LAP = 0.06; // m the boxes reach over each other, as their edges are whole centimetres

/** The box's corners in order, `more` metres larger all round. */
export function corners({ x, z, rot, w, d }: Pick<Slope, "x" | "z" | "rot" | "w" | "d">, more = 0): Point[] {
  const c = Math.cos(rot), s = Math.sin(rot), a = w / 2 + more, b = d / 2 + more;
  return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([v, u]): Point => [x + v * c + u * s, z - v * s + u * c]);
}

/** Which side of the line from p to q a point is on, metres. */
const side = ([px, pz]: Point, [qx, qz]: Point, [x, z]: Point) => ((qx - px) * (z - pz) - (qz - pz) * (x - px)) / (Math.hypot(qx - px, qz - pz) || 1);
/** The part of a convex outline on one side of the line p to q. */
function half(ring: Point[], p: Point, q: Point, sign: number): Point[] {
  const out: Point[] = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], da = sign * side(p, q, a), db = sign * side(p, q, b);
    if (da >= 0) out.push(a);
    if (da > 0 && db < 0 || da < 0 && db > 0) out.push([a[0] + (b[0] - a[0]) * da / (da - db), a[1] + (b[1] - a[1]) * da / (da - db)]);
  });
  return out;
}
const area = (r: Point[]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;

/** What is left of convex outlines once the convex ones of `holes` are cut out, in convex pieces. */
export function without(rings: Point[][], holes: Point[][]): Point[][] {
  let left = rings;
  for (const hole of holes) {
    const xs = hole.map((p) => p[0]), zs = hole.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const turn = Math.sign(hole.reduce((s, [x, z], i) => s + x * hole[(i + 1) % hole.length][1] - hole[(i + 1) % hole.length][0] * z, 0));
    left = left.flatMap((ring) => {
      if (ring.every((p) => p[0] <= x0) || ring.every((p) => p[0] >= x1) || ring.every((p) => p[1] <= z0) || ring.every((p) => p[1] >= z1)) return [ring];
      const out: Point[][] = [];
      let rest = ring;
      hole.forEach((p, i) => {
        const q = hole[(i + 1) % hole.length];
        out.push(half(rest, p, q, -turn));
        rest = half(rest, p, q, turn);
      });
      return area(rest) < 1e-4 ? [ring] : out.filter((r) => r.length > 2 && area(r) > 1e-4);
    });
  }
  return left;
}
/** Convex outlines as triangles, for the slabs (surfaces/slabs.ts). */
export const triangles = (rings: Point[][]) => rings.flatMap((r) => r.slice(2).map((p, i): Point[] => [r[0], r[i + 1], p]));

/** Its corners farthest apart, [x, z, x, z]. */
export const span = (r: Point[]) => [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))];

/** Whether (x, z) lies in a convex outline. */
export function within(ring: Point[], x: number, z: number) {
  let left = false, right = false;
  ring.forEach((p, i) => { const s = side(p, ring[(i + 1) % ring.length], [x, z]); if (s > 0) left = true; else if (s < 0) right = true; });
  return !(left && right);
}

/** The height of a slope at x, z, or null beside it. */
export function height(s: Slope, x: number, z: number): number | null {
  const c = Math.cos(s.rot), n = Math.sin(s.rot), dx = x - s.x, dz = z - s.z, v = dx * c - dz * n, u = dx * n + dz * c;
  if (Math.abs(v) > s.w / 2 + LAP || Math.abs(u) > s.d / 2 + LAP) return null;
  return s.foot + (s.head - s.foot) * Math.min(1, Math.max(0, u / s.d + 0.5));
}

/** The flights, two that go the same way side by side cut back where the next is drawn to start before the last one ends. */
function apart(runs: StairRun[]) {
  const out = runs.map((r) => ({ ...r }));
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1], b = out[i], sx = Math.sin(a.rot), cz = Math.cos(a.rot);
    if (sx * Math.sin(b.rot) + cz * Math.cos(b.rot) < 0.9) continue;
    const over = a.d / 2 + b.d / 2 - ((b.x - a.x) * sx + (b.z - a.z) * cz);
    if (over <= 0 || over > Math.min(a.d, b.d)) continue;
    a.d -= over / 2, a.x -= over / 4 * sx, a.z -= over / 4 * cz;
    b.d -= over / 2, b.x += over / 4 * sx, b.z += over / 4 * cz;
  }
  return out;
}

/** One stair rising `rise` metres. */
export function well(prop: BoxProp, from: string, to: string, rise: number): Well {
  const runs = apart(prop.runs ?? []), flights = levels(runs, rise), line = stairWalk({ runs }, rise).map(([x, t, z]): [number, number, number] => [x, t * rise, z]);
  const pads = (prop.pads ?? []).map((p): Slope => ({ ...p, foot: flights[p.after].head, head: flights[p.after].head }));
  // where the plan leaves a gap between two landings, the walking line still has a floor
  const joins = line.slice(1).flatMap(([x, y, z], i): Slope[] => {
    const [px, py, pz] = line[i], d = Math.hypot(x - px, z - pz);
    return py === y && y > 0.01 && y < rise - 0.01 && d > 0.01 ? [{ x: (x + px) / 2, z: (z + pz) / 2, rot: Math.atan2(x - px, z - pz), w: 0.7, d, foot: y, head: y }] : [];
  });
  const beside = (prop.tiers ?? []).map((t) => ({ ...flights[t.beside], r: t }));
  const slopes = [...[...flights, ...beside].map(({ r, foot, head }): Slope => ({ x: r.x, z: r.z, rot: r.rot, w: r.w, d: r.d, foot, head })), ...pads.filter((p) => p.head < rise - 0.01), ...joins];
  // the floor it comes out on also goes on over a low landing there, one of three flights: the next stair up starts from it
  const last = runs.at(-1), past = (p: Slope) => last && (p.x - last.x) * Math.sin(last.rot) + (p.z - last.z) * Math.cos(last.rot) > last.d / 2;
  const top = pads.filter((p) => p.head >= rise - 0.01 || p.head <= UNDER && past(p)).map((p) => corners(p, 0.02));
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2]));
  return { prop, from, to, rise, slopes, line, at, holes: without(slopes.map((s) => corners(s, 0.02)), top) };
}

/** Whether (x, z) lies in the box of a stair, `more` metres larger. */
export function inBox(b: BoxProp, x: number, z: number, more = 0) {
  const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot);
  return Math.abs(dx * c - dz * s) <= (b.w ?? 0) / 2 + more && Math.abs(dx * s + dz * c) <= (b.d ?? 0) / 2 + more;
}

/** Every stair of a building, by the graph's own hops between its floors: they say which floor a stair leads to. */
export function wellsOf(graph: NavGraph, stairs: (floorId: string) => BoxProp[]): Well[] {
  const nodes = new Map(graph.nodes.map((n) => [n.id, n])), out = new Map<BoxProp, Well>();
  for (const e of graph.edges) {
    if (e.kind !== "stair" || !e.rise) continue;
    const [a, b] = [nodes.get(e.from), nodes.get(e.to)], [lo, hi] = e.rise > 0 ? [a, b] : [b, a];
    const prop = lo && stairs(lo.floorId).find((p) => p.runs?.length && inBox(p, ...lo.point, 0.02));
    if (prop && hi && !out.has(prop)) out.set(prop, well(prop, lo.floorId, hi.floorId, drawnRise(Math.abs(e.rise))));
  }
  return [...out.values()];
}

/** Whether a prop is a flat tread over a hole: the map draws the flights that come up to a top floor so, here they would lie over the open stairwell. */
export const lid = (kind: string, x: number, z: number, holes: Point[][]) => kind.startsWith("tread") && holes.some((h) => within(h, x, z));

const THICK = 0.25; // m, a step with its waist
/** How high the walls of the floor may stand at x, z: they end under the stairs `up` from it that go over its rooms. Undefined without one. */
export function wallTop(up: Well[]) {
  const over = up.filter((w) => w.prop.tiers);
  return over.length ? (x: number, z: number) => Math.min(...over.filter((w) => inBox(w.prop, x, z)).flatMap((w) => w.slopes.map((s) => (height(s, x, z) ?? Infinity) - THICK))) : undefined;
}

const APRON = 0.65; // m of floor kept before the foot of a stair that starts over the one below
/** The holes in floor `id` over the stairs that come up to it (from floor `from` only, if given), but for the floor before the ones that go on up. */
export const holesIn = (all: Well[], id: string, from?: string) => without(all.filter((w) => w.to === id && (!from || w.from === from)).flatMap((w) => w.holes),
  all.filter((w) => w.from === id).map(({ slopes: [{ x, z, rot, w, d }] }) => {
    const back = (d + APRON) / 2;
    return corners({ x: x - back * Math.sin(rot), z: z - back * Math.cos(rot), rot, w, d: APRON }, 0.01);
  }));
