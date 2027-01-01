// The way to the next building as part of a floor's own plan: its half of the gap between the two plans becomes corridor, with walls at
// the sides, and its walls are left out where the two spaces are one. All from the way (classify.ts), without the other floor.
import type { Point as Pair } from "../../../../schema/floorplan";
import { SHELL_H } from "../../campus/building.ts";
import type { BuiltFloor } from "../../campus/scene";
import type { Area } from "../../campus/selection/underTap";
import type { Storey } from "../indoor/carve";
import type { High } from "../indoor/tallScene";
import { outerWalls, shellStart, opened, type Opening } from "../indoor/walking/partitions.ts";
import { mouths, sills, strays } from "../indoor/walking/strays.ts";
import type { Point } from "../motion";
import type { Door } from "../doors";
import { fall, local, world, type Stretch, type Way } from "./classify.ts";
import { inside } from "../../geometry.ts";

const EDGE = 0.08, PAST = 0.35; // m: what an outline can be off, and how far past the other plan's edge this one's outer wall can stand
const LEDGE = 0.35; // m: a step between two floors that nobody takes without a slope
const SHORT = 1.5; // m: how far before the end of a corridor its building's outline can end
/** Metres past the other building's edge that a walker may be before it is ready, and that the soft light there takes. */
export const LOBBY = 2;
const reach = ({ near, far }: Stretch) => Math.max(near, far, 0);

/** A floor's open ways to other buildings, with the door of the graph that leads there. Two links can lead through one opening (MSC to MH): one way. */
export interface Joint { way: Way; door: Door }
export const open = (d: Door) => !!d.way && d.way.kind !== "shut";
const same = (v: Way, w: Way) => v.x === w.x && v.z === w.z && v.ux === w.ux && v.uz === w.uz;
export const joints = (doors: Door[]) => doors.filter(open).map((door): Joint => ({ door, way: door.way! }))
  .filter((j, i, all) => all.findIndex((o) => o.door.to === j.door.to && same(o.way, j.way)) === i);
/** Whether `back` is the same way as `j`, from the other building. */
export const meets = (j: Joint, back: Joint) => j.door.to === back.door.floor && back.door.to === j.door.floor && j.way.x === back.way.x && j.way.z === back.way.z;

/** What is left out of this floor's walls. Where the plans overlap it keeps its walls up to the line, and the other's stand from there on. */
export const openings = (w: Way): Opening[] => {
  const high = w.slope?.on === "here" && Math.abs(w.step) > 0.35; // a frame drawn there would stand at the height of the floor
  const across = w.stretches.map((r) => {
    return { ...opening(w, r.t, [Math.min(r.near - EDGE, -EDGE, -(w.clear?.[0] ?? 0)), Math.max(reach(r) + PAST, w.clear?.[1] ?? 0)]), ...r.near > 0.5 && { wide: PAST }, ...high && { framed: true as const } };
  });
  return w.trim?.[0] ? [...across, opening(w, yielded(w), [PAST, w.trim[0] + EDGE])] : across;
};
/** A rectangle of a way's frame, [t0, t1] by [s0, s1], as an opening. */
function opening(w: Way, [t0, t1]: number[], [s0, s1]: number[]): Opening {
  const [x, z] = world(w, (t0 + t1) / 2, (s0 + s1) / 2);
  return { x, z, rot: Math.atan2(w.ux, w.uz), half: (t1 - t0) / 2, deep: (s1 - s0) / 2 };
}
/** From where to where along the wall this floor leaves the place past the line to the other. */
const yielded = (w: Way) => [w.stretches[0].t[0] - w.aside![0], w.stretches.at(-1)!.t[1] + w.aside![1]];

/** And out of its outer walls alone: an outline can end before the corridor in it does. Not quite as wide, for the walls along its sides. */
export const thresholds = (w: Way): Opening[] => w.stretches.map(({ t, near }) => opening(w, [t[0] + 0.1, t[1] - 0.1], [Math.min(near, 0) - SHORT, Math.min(near, 0)]));

/** This floor's half of the gap, with the strip where a wall across the way is left out: its outlines, and the walls at its sides. */
function half(w: Way) {
  const rings: Pair[][] = [], sides: number[] = [];
  for (const { t: [t0, t1], near, sides: [p, q] } of w.stretches) {
    const back = -(w.clear?.[0] ?? 0);
    if (Math.min(near, p[0], q[0], back) > -0.02) continue;
    const a = Math.min(near, p[0], back) - EDGE, b = Math.min(near, q[0], back) - EDGE;
    rings.push([world(w, t0, a), world(w, t1, b), world(w, t1, 0), world(w, t0, 0)]);
    for (const [t, s] of [[t0, p[0]], [t1, q[0]]]) if (s < -0.02) sides.push(...world(w, t, s), ...world(w, t, 0));
  }
  return { rings, sides };
}

/** An area that is a way's own, or a corridor past the outline: the plan's outline does not hold it, so the slab is widened by it (decor.ts). */
export interface PassageArea extends Area { passage: true }
export const passages = (f: BuiltFloor) => (f.areas ?? []).filter((a): a is PassageArea => "passage" in a).map((a) => a.ring);

/** Floor `f` with its half of every way, and its outer wall split where the next building's floor lies right behind it (`party`,
 *  [ax, az, bx, bz] each, that building to the (dz, -dx) of it): `solid(i)` is 1 or -1 on those stretches, as wall i runs with or against
 *  that, `from(i)` the wall of `f` that wall i was. */
export function extended(f: BuiltFloor, ways: Way[], party: number[] = []) {
  const walls = f.walls;
  const past = strays(f.areas, outerWalls(f)); // a bridge to the next building
  if (!walls || !ways.length && !party.length && !past.length) return { f, solid: () => 0, from: (i: number) => i };
  const start = shellStart(f), halves = ways.map(half), out: number[] = [], was: number[] = [], solid = new Map<number, number>();
  for (let i = 0; i < start; i++) out.push(walls[i]);
  for (let i = 0; i < start; i += 4) was.push(i);
  for (const { sides } of halves) for (let i = 0; i < sides.length; i += 4) out.push(...sides.slice(i, i + 4)), was.push(-1);
  const shell = out.length;
  for (let i = start; i < walls.length; i += 4) {
    const x = walls[i], z = walls[i + 1], dx = walls[i + 2] - x, dz = walls[i + 3] - z, l2 = dx * dx + dz * dz, cuts: number[][] = [];
    for (let j = 0; l2 && j < party.length; j += 4) {
      const [a, b] = [0, 2].map((k) => ((party[j + k] - x) * dx + (party[j + k + 1] - z) * dz) / l2);
      const off = Math.max(...[0, 2].map((k) => Math.abs((party[j + k] - x) * dz - (party[j + k + 1] - z) * dx))) / Math.sqrt(l2);
      if (off < 0.05 && Math.max(a, b) > 0.001 && Math.min(a, b) < 0.999) cuts.push([Math.min(a, b) < 0.001 ? 0 : Math.min(a, b), Math.max(a, b) > 0.999 ? 1 : Math.max(a, b), Math.sign(b - a)]);
    }
    let t = 0;
    const add = (to: number, behind: number) => {
      if (to - t < (to === 1 ? 1e-9 : 1e-4)) return;
      if (behind) solid.set(out.length, behind);
      const at = (k: number) => (k === 1 ? [walls[i + 2], walls[i + 3]] : [x + k * dx, z + k * dz]); // its end to the last bit: the slab is cut to closed outlines
      out.push(...at(t), ...at(to));
      was.push(i);
      t = to;
    };
    for (const [a, b, sign] of cuts.sort((p, q) => p[0] - q[0])) add(Math.max(a, t), 0), add(Math.max(b, t), sign);
    add(1, 0);
  }
  const rings = [...halves.flatMap((h) => h.rings), ...past.length ? sills(mouths(f.areas, outerWalls(f))) : []].map((ring): PassageArea => ({ kind: "corridor", ring, passage: true }));
  return { f: { ...f, walls: Float32Array.from(out), shell, areas: f.areas && [...rings, ...f.areas.map((a) => past.includes(a.ring) ? { ...a, passage: true } : a)] }, solid: (i: number) => solid.get(i) ?? 0, from: (i: number) => was[i >> 2] };
}

/** The outer walls with another building right behind them, to draw whole: a hair outside the plan's line, where an inner wall can lie. */
export const blind = ({ walls, shell, from }: { walls: Float32Array; shell: number; from: number[] }, solid: (i: number) => number) => from.flatMap((i, k): [Pair, Pair][] => {
  const on = 4 * k < shell ? 0 : solid(i), [ax, az, bx, bz] = walls.subarray(4 * k, 4 * k + 4), l = Math.hypot(bx - ax, bz - az);
  if (!on || !l) return [];
  const x = 0.03 * on * (bz - az) / l, z = -0.03 * on * (bx - ax) / l;
  return [[[ax + x, az + z], [bx + x, bz + z]]];
});

/** Whether x, z stands in what a way leaves out of the walls: a door leaf there gives way to it. */
export function inWay(w: Way, x: number, z: number) {
  const [t, s] = local(w, x, z);
  return w.stretches.some((r) => t > r.t[0] && t < r.t[1] && s > Math.min(r.near, 0) - PAST && s < reach(r) + PAST);
}

/** The outer walls as a walker meets them: open at the ways, which have walls at their sides and an end behind them until the other floor takes over. */
export function hull(outer: Float32Array, ways: Way[]) {
  const held = ways.flatMap((w, i) => [...opened(Float32Array.from(rails(w)), 0, ways.filter((_, j) => j !== i).flatMap(lobby)).walls]); // two ways can meet at a corner
  return Float32Array.of(...opened(outer, 0, ways.flatMap((w) => [...openings(w), ...thresholds(w)])).walls, ...held);
}
/** All the room a way takes, as openings. */
const lobby = (w: Way): Opening[] => w.stretches.map(({ t, near, far }) =>
  opening(w, [t[0] + 0.05, t[1] - 0.05], [Math.min(near, 0) - 0.45, Math.max(far, 0) + LOBBY - 0.05]));
/** The walls of one way. A slope is closed at its sides too, where it stands off the floor, and so is a place left to the other building at
 *  another height, all round but for the way: inside walls stop nobody, and this floor has no ground there. */
function rails(w: Way) {
  const out: number[] = [];
  const line = (t: number, a: number, u: number, b: number) => { if (Math.abs(b - a) + Math.abs(u - t) > 0.05) out.push(...world(w, t, a), ...world(w, u, b)); };
  for (const r of w.stretches) {
    const [t0, t1] = r.t, end = Math.max(r.far, 0) + LOBBY;
    line(t0, Math.min(0, r.sides[0][0]), t0, end);
    line(t1, Math.min(0, r.sides[1][0]), t1, end);
    line(t0, end, t1, end);
  }
  if (w.slope?.on === "here") {
    const t0 = w.stretches[0].t[0], t1 = w.stretches.at(-1)!.t[1], from = -w.slope.length * (1 - Math.min(1, 0.3 / Math.abs(w.step)));
    line(t0, from, t0, 0);
    line(t1, from, t1, 0);
  }
  if (w.trim?.[0] && Math.abs(w.step) > LEDGE) {
    const [a, b] = yielded(w), deep = w.trim[0], ends = [a, ...w.stretches.flatMap((r) => r.t), b];
    for (const s of [0, deep]) for (let i = 0; i < ends.length; i += 2) line(ends[i], s, ends[i + 1], s);
    line(a, 0, a, deep), line(b, 0, b, deep);
  }
  return out;
}

const OVER = 0.12; // m past the line from where the next building's floor is walked
/** Whether p is past the line where the next building's floor is walked. */
export function across(w: Way, { x, z }: Point) {
  const [t, s] = local(w, x, z);
  return s > OVER && s < Math.max(w.stretches[0].far, 0) + LOBBY && w.stretches.some((r) => t > r.t[0] - 0.1 && t < r.t[1] + 0.1);
}

const TOUCH = 0.3; // m from a wall to whoever pushes against it
/** Whether p stands at the end of a scan's plan, its box `outer`, where the rooms of the next building go on (`past`, the stretches
 *  not drawn): nothing is seen there, so whoever goes on walks that building. */
export function atEnd(outer: ArrayLike<number>, past: ArrayLike<number>, { x, z }: Point) {
  const touches = (walls: ArrayLike<number>) => {
    for (let i = 0; i < walls.length; i += 4) {
      const ax = walls[i], az = walls[i + 1], dx = walls[i + 2] - ax, dz = walls[i + 3] - az;
      const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - k * dx, z - az - k * dz) < TOUCH) return true;
    }
    return false;
  };
  return past.length > 0 && touches(outer) && touches(past);
}

/** Whether an outside door of the floor stands in a way: whoever goes that way does not go out by it. */
export function bars({ way, door: { to } }: Joint, { at, out }: Door) {
  const [t, s] = local(way, at.x, at.z);
  return !!to && s > -1.5 && s < 4 && out.x * way.ux + out.z * way.uz > 0.5 && way.stretches.some((r) => t > r.t[0] - 0.8 && t < r.t[1] + 0.8);
}

const AHEAD = 4, JAMB = 0.5; // m: how far before a way a walker already heads for it, and how far beside it one still slips round its corner
/** Whether a step by (dx, dz) from p leads into the way, or past its corner but closer to that than to the door at `door`. */
function into(w: Way, door: Point, p: Point, dx: number, dz: number) {
  const [t, s] = local(w, p.x, p.z), l = Math.hypot(dx, dz), on = (dx * w.ux + dz * w.uz) / l;
  if (!(on > 0) || s > OVER || -s / on > AHEAD) return false;
  const at = t + Math.max(0, -s / on) * (dx * w.uz - dz * w.ux) / l;
  const miss = ([x, z]: number[]) => { // how far the step goes past a spot: one that lies behind is as far off as it is away
    const u = x - p.x, v = z - p.z;
    return u * dx + v * dz > 0 ? Math.abs(u * dz - v * dx) / l : Math.hypot(u, v);
  };
  return w.stretches.some(({ t: [a, b] }) => at > a && at < b || at > a - JAMB && at < b + JAMB && miss(world(w, at < a ? a : b, 0)) < miss([door.x, door.z]));
}

/** Whether a walker who pushes at an outside door of the floor by a step (dx, dz) from p goes out by it, and not on into a way beside it. */
export const leaves = (ways: Joint[], door: Door, p: Point, dx: number, dz: number) => !ways.some((w) => bars(w, door) || into(w.way, door.at, p, dx, dz));

/** Height over this floor at p that a way's slope gives. */
export function rise(ways: Way[], { x, z }: Point) {
  for (const w of ways) {
    if (w.grade?.on === "here" && inside([x, z], w.grade.ring)) return fall(w, x, z);
    if (!w.slope && !w.grade) continue;
    const [t, s] = local(w, x, z);
    if (t < w.stretches[0].t[0] - 0.05 || t > w.stretches.at(-1)!.t[1] + 0.05) continue;
    if (w.grade?.on === "there" && s > 0) return w.step + fall(w, x, z);
    if (!w.slope) continue;
    const { on, length } = w.slope;
    if (on === "here" ? s > -length && s < LOBBY : s > 0 && s < length) return w.step * Math.min(1, on === "here" ? (s + length) / length : s / length);
  }
  return 0;
}

/** A rectangle of a way's frame, [t0, t1] by [s0, s1]. */
export const patch = (w: Way, [t0, t1]: number[], [s0, s1]: number[]): Pair[] => [world(w, t0, s0), world(w, t1, s0), world(w, t1, s1), world(w, t0, s1)];
/** All of a way's stretches with what stands between them. */
export const breadth = (w: Way) => [w.stretches[0].t[0], w.stretches.at(-1)!.t[1]];

/** Where the ceiling is lifted over a slope that climbs more than a little: to the last of the floor's outline. */
export const lifted = (w: Way) => (w.slope?.on === "here" && w.step > 0.35 ? patch(w, breadth(w), [-w.slope.length, PAST]) : null);

/** What walked floor `f`, at world height y, takes out of the outside models (carve.ts): its storey, its spaces open over several, and its ways, as low and high as a slope goes. */
export function storeys({ f, pit, ways, high: spaces }: { f: BuiltFloor; pit: Pair[][]; ways: Joint[]; high: High[] }, y: number): Storey[] {
  const tall = spaces.map((s, i): Storey => ({ id: `${f.id} high ${i}`, pit: [], outline: Float32Array.from(s.ring.flatMap((p, k) => [...p, ...s.ring[(k + 1) % s.ring.length]])), low: y + s.low, high: y + s.high }));
  const outline = ways.flatMap(({ way: w }) => w.stretches.flatMap(({ t, near, far }) => {
    const ring = patch(w, t, [Math.min(near, w.slope?.on === "here" ? -w.slope.length : 0), Math.max(far, 0) + EDGE]);
    return ring.flatMap((p, i) => [...p, ...ring[(i + 1) % 4]]);
  })), rises = ways.map(({ way: w }) => ((w.slope ?? w.grade)?.on === "here" ? w.step : 0)), low = y - 0.3, high = y + SHELL_H;
  const graded = ways.flatMap(({ way: w }) => (w.grade?.on === "here" ? [w.step] : []));
  const outer = outerWalls(f), past = strays(f.areas, outer).map((r) => r.flatMap((p, i) => [...p, ...r[(i + 1) % r.length]]));
  const own = { id: f.id, pit, outline: past.length ? Float32Array.of(...outer, ...past.flat()) : outer, low: low + Math.min(0, ...graded), high: high + Math.max(0, ...graded) };
  return outline.length ? [own, ...tall, { id: `${f.id} ways`, pit: [], outline: Float32Array.from(outline), low: low + Math.min(0, ...rises), high: high + Math.max(0, ...rises) }] : [own, ...tall];
}

/** What the ways take out of a floor's slab and out of its ceiling, as outlines: a flight down, a ceiling lifted over a climb, and what the other building draws past the line: two rough edges over each other look torn. */
export function gone(ways: Way[]) {
  const pits = ways.filter((w) => w.slope?.on === "here" && w.step < 0).map((w) => patch(w, breadth(w), [-w.slope!.length, PAST]));
  const over = ways.flatMap((w) => {
    const past = Math.max(w.clear?.[1] ?? 0, ...w.stretches.map((r) => r.near));
    return w.trim?.[0] ? [patch(w, yielded(w), [0, w.trim[0] + 0.1])] : past > 0.02 ? [patch(w, breadth(w), [0, past + 0.1])] : [];
  });
  return { floor: [...pits, ...over], ceiling: [...ways.map(lifted).filter((r) => r != null), ...over] };
}

/** Metres a building's walked floors are drawn aside, so that walls and floors two buildings draw in one place do not flicker. Never the same for two that are linked. */
export function nudge(code: string) {
  const k = [...code].reduce((h, c) => (34 * h + c.charCodeAt(0)) % 997, 0) % 7;
  return { x: 0.003 * k, y: 0.002 * k, z: 0.0017 * k };
}
