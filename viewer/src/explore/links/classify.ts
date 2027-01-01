// What stands where two buildings meet, worked out from the plans of both sides. bake/linkPlans.ts runs it over every link and bake.ts
// writes the answers to data/doors.json. The app only reads them.
import type { Area } from "../../campus/selection/underTap.ts";
import { inside } from "../../geometry.ts";
import type { Point } from "../motion";
import { kindOf } from "../indoor/surfaces/faces.ts";

/** `open`: one space, no door. `doors`: a doorway the plan draws, as wide as drawn. `shut`: joined on the graph, but not indoors: a pair of doors. */
export type Meeting = "open" | "doors" | "shut";
/** A stretch the two buildings share, in a way's own frame: `t` along the wall, `near` where this building's floor ends and `far` where
 *  the other's starts, metres out of this building. `near` > `far` where the plans overlap. `sides`: the same two at each end of `t`. */
export interface Stretch { t: [number, number]; near: number; far: number; sides: [[number, number], [number, number]] }
/** What takes up a step between two floors: `length` metres of one of them, back from the line where the walked floor changes. A gentle ramp, or `steps` where a plan has them. */
export interface Slope { on: "here" | "there"; length: number; steps?: true }
/** A floor of one of them that slopes, as surveyed (data/links_manual.json), in place of a slope that is guessed: level with the other building up to `from`,
 *  at its own height from `to` on, and evenly in between, for all that lies in `ring`. World metres. */
export interface Grade { on: "here" | "there"; from: [number, number]; to: [number, number]; ring: [number, number][] }
/** How far the sloping floor of `w` lies over its own height at x, z of its ring, metres. */
export function fall({ step, grade }: Way, x: number, z: number) {
  const { on, from: [ax, az], to: [bx, bz] } = grade!, dx = bx - ax, dz = bz - az;
  return (on === "here" ? step : -step) * (1 - Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))));
}
/** The way from one floor to the next building's. Its frame: `x`, `z` on the line where the walked floor changes, (ux, uz) out of this
 *  building, and along the wall (uz, -ux). `step`: how much higher the other floor is, metres.
 *  `trim`: metres past the line that this floor, and the other, leave to each other where both plans draw the same place at two heights,
 *  and `aside`: how far beyond each side of the way, in the order of `t`. `clear`: metres back from the line and past it to the last wall that either plan
 *  draws right across the way, though people walk on behind it: the second line of a thick wall, or an end that the other plan runs on through. */
export interface Way { grade?: Grade; kind: Meeting; x: number; z: number; ux: number; uz: number; step: number; stretches: Stretch[]; slope?: Slope; trim?: [number, number]; aside?: [number, number]; clear?: [number, number] }

/** A floor of one side: what the plan draws. `doors`: [x, z, rot, width] of the doorways drawn. */
export interface Side { areas: Area[]; walls: ArrayLike<number>; shell: number; doors: [number, number, number, number][] }

const SPAN = 24, DEEP = 30, NEAR = 3, COLUMN = 0.1, HAIR = 0.1; // m: how far along the wall and across it is looked at, how far a link's middle can be from its wall, the step along it, and what an outline can be off
const GAP = 3.4; // m, the widest gap between two floors that is one way (graph_manual.json has one of 3.3)
const LEAST = 0.9, PILLAR = 1.2; // m: the narrowest way, and the widest pillar that stands in one
const ROUGH = 3; // m, the widest way where a plan was traced off a picture: its spaces are too rough to say more
const STUB = 0.5, JAMB = 1.5; // m past the line and off the way's sides from where an outer wall is one across the other's corridor, and the depth of one that belongs to the opening
const THICK = 1.2, THROUGH = 2.5; // m: the thickest wall between two spaces, and how far from the line a wall can be one left standing across the way
const BESIDE = 0.5; // m each floor must go on past the other's end where the plans overlap: less, and they only lie side by side

/** Whether people walk there: a corridor, or open floor the plan gives no use or number. */
const walked = (a: Area) => { const k = kindOf(a); return k === "corridor" || k === "unknown" && !a.label; };

/** The spaces of one side near (x, z), smallest first as in the plan's list: the first one around a point is what is drawn there. */
function around({ areas }: Side, x: number, z: number, r: number) {
  return areas.flatMap(({ kind, ring, ...a }) => {
    if (!kind) return [];
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
    return Math.min(...xs) > x + r || Math.max(...xs) < x - r || Math.min(...zs) > z + r || Math.max(...zs) < z - r ? [] : [{ ring, open: walked({ kind, ring, ...a }) }];
  });
}
type Spaces = ReturnType<typeof around>;

/** Along the line from (x, z) out by (ux, uz): the stretches walked and those closed, metres from its start. */
function cross(spaces: Spaces, x: number, z: number, ux: number, uz: number) {
  const hits = spaces.map(({ ring }) => ring.flatMap(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length], p = (ax - x) * uz - (az - z) * ux, q = (bx - x) * uz - (bz - z) * ux;
    if (p > 0 === q > 0) return [];
    const k = p / (p - q);
    return [(ax + k * (bx - ax) - x) * ux + (az + k * (bz - az) - z) * uz];
  }).sort((a, b) => a - b));
  const cuts = [...new Set(hits.flat())].filter((s) => Math.abs(s) < DEEP).concat(-DEEP, DEEP).sort((a, b) => a - b);
  const open: [number, number][] = [], shut: [number, number][] = [];
  for (let i = 1; i < cuts.length; i++) {
    const mid = (cuts[i - 1] + cuts[i]) / 2, k = hits.findIndex((h) => h.filter((s) => s < mid).length % 2);
    if (k < 0) continue;
    const list = spaces[k].open ? open : shut, last = list.at(-1);
    if (last && cuts[i - 1] - last[1] < HAIR) last[1] = cuts[i];
    else list.push([cuts[i - 1], cuts[i]]);
  }
  return { open, shut };
}

/** `back` and `ahead`: how far each floor goes on from there. */
type Column = { near: number; far: number; back: number; ahead: number } | null;
/** Along one line across the wall: where the floor of `a` ends and that of `b` starts, if nothing else lies between. */
function column(a: Spaces, b: Spaces, x: number, z: number, ux: number, uz: number): Column {
  const p = cross(a, x, z, ux, uz), q = cross(b, x, z, ux, uz);
  let best: Column = null, off = Infinity;
  for (const [a0, near] of p.open) for (const [far, b1] of q.open) {
    const over = near > far + HAIR ? BESIDE : HAIR;
    if (a0 > far - over || near > b1 - over || far - near > GAP) continue;
    if ([...p.shut, ...q.shut].some(([s, e]) => Math.min(e, far) - Math.max(s, near) > HAIR)) continue;
    const mid = far < 0 && near > 0 ? 0 : Math.abs(near + far) / 2; // the link's middle lies in the overlap
    if (mid < off && Math.min(Math.abs(near), Math.abs(far), mid) < NEAR + 1) off = mid, best = { near, far, back: near - a0, ahead: b1 - far };
  }
  return best;
}

/** Directions a link could cross in: square to the outer walls round its middle, then along them (plans that overlap end to end). */
function directions(a: Side, b: Side, x: number, z: number) {
  const out: Point[] = [], along: Point[] = [];
  const add = (out: Point[], dx: number, dz: number) => {
    const l = Math.hypot(dx, dz);
    if (!l) return;
    if (!out.some((o) => Math.abs(o.x * dx + o.z * dz) > 0.997 * l)) out.push({ x: dx / l, z: dz / l });
  };
  for (const { walls, shell } of [a, b]) for (let i = shell < walls.length ? shell : 0; i < walls.length; i += 4) {
    const dx = walls[i + 2] - walls[i], dz = walls[i + 3] - walls[i + 1], l = Math.hypot(dx, dz);
    if (l < 1) continue;
    const k = Math.min(1, Math.max(0, ((x - walls[i]) * dx + (z - walls[i + 1]) * dz) / (l * l)));
    if (Math.hypot(walls[i] + k * dx - x, walls[i + 1] + k * dz - z) < NEAR) add(out, dz, -dx), add(along, dx, dz);
  }
  for (const o of along) add(out, o.x, o.z);
  return out.flatMap((o) => [o, { x: -o.x, z: -o.z }]);
}

/** What the plans cannot tell (data/links_manual.json). `width`: the widest the way is, m. `at`: where it is, if not halfway between the ends of the link. `stairs`: the floor whose plan has the stairs between the two. */
export interface Known { kind?: Meeting; width?: number; stairs?: "here" | "there"; at?: [number, number]; out?: [number, number]; near?: number; far?: number; trim?: [number, number]; aside?: [number, number]; clear?: [number, number]; grade?: Grade }
const LEVEL = 0.02, GENTLE = 0.35; // m: a step that is none, and the highest that a gentle slope takes
const middle = (list: number[]) => [...list].sort((p, q) => p - q)[list.length >> 1];
type Found = { t: number; c: NonNullable<Column> };

/** The stretches of wall round `seed` that `col` finds open, over pillars, at most `most` m of them. */
function stretches(col: (t: number) => Column, seed: number, most: number) {
  const got: Found[] = [{ t: seed, c: col(seed)! }];
  for (const way of [1, -1]) for (let t = seed + way * COLUMN, last = seed; Math.abs(t - seed) < SPAN && Math.abs(t - last) <= PILLAR; t += way * COLUMN) {
    const c = col(t), before = way > 0 ? got.at(-1)! : got[0];
    if (!c || Math.abs(c.near - before.c.near) > 2 || Math.abs(c.far - before.c.far) > 2) continue;
    last = t;
    if (way > 0) got.push({ t, c });
    else got.unshift({ t, c });
  }
  const lo = Math.max(got[0].t, Math.min(seed - most / 2, got.at(-1)!.t - most)), list: Found[][] = [];
  for (const g of got) {
    if (g.t < lo - 1e-6 || g.t > lo + most) continue;
    if (list.length && g.t - list.at(-1)!.at(-1)!.t < 1.5 * COLUMN) list.at(-1)!.push(g);
    else list.push([g]);
  }
  return list.filter((l) => l.at(-1)!.t - l[0].t + COLUMN >= LEAST);
}

/** Where the floors of `a` and `b` meet round a link whose ends are `from` on a and `to` on b, or null. `step`: how much higher b is, m. */
export function meet(a: Side, b: Side, from: Point, to: Point, step = 0, known: Known = {}): Way | null {
  const [mx, mz] = known.at ?? [(from.x + to.x) / 2, (from.z + to.z) / 2], rough = [a, b].some(({ walls, shell }) => shell >= walls.length);
  const [p, q] = [a, b].map((s) => around(s, mx, mz, SPAN + DEEP)), most = known.width ?? (rough ? ROUGH : Infinity);
  let best: { score: number; ux: number; uz: number; list: Found[][] } | null = null;
  for (const { x: ux, z: uz } of known.out ? [] : directions(a, b, mx, mz)) {
    const col = (t: number) => column(p, q, mx + t * uz, mz - t * ux, ux, uz);
    let seed = NaN;
    for (let t = 0; t <= NEAR && Number.isNaN(seed); t += COLUMN) seed = col(t) ? t : col(-t) ? -t : NaN;
    if (Number.isNaN(seed)) continue;
    const list = stretches(col, seed, most), all = list.flat();
    if (!all.length) continue;
    const spread = (k: "near" | "far") => Math.max(...all.map((g) => g.c[k])) - Math.min(...all.map((g) => g.c[k]));
    const { near, far, back, ahead } = all[all.length >> 1].c, over = near - far;
    const score = Math.min(all.length * COLUMN, 6) - 2 * Math.min(spread("near"), spread("far")) - Math.abs(seed) - 0.5 * Math.min(Math.abs(over), 3) - 0.3 * Math.min(Math.abs(near + far) / 2, 3)
      - (over > 0.5 && Math.min(back, ahead) - over < 2 ? 4 : 0); // rather side by side than end to end
    if (!best || score > best.score) best = { score, ux, uz, list };
  }
  if (known.out) {
    const c = { near: known.near!, far: known.far!, back: DEEP, ahead: DEEP }, n = Math.round(known.width! / COLUMN / 2);
    best = { score: 0, ux: known.out[0], uz: known.out[1], list: [Array.from({ length: 2 * n }, (_, i) => ({ t: (i - n + 0.5) * COLUMN, c }))] };
  }
  if (!best) return null;
  const { ux, uz, list } = best, all = list.flat().map((g) => g.c), cm = (v: number) => Math.round(v * 100) / 100 || 0;
  const raw = list.map((l) => {
    const over = middle(l.map((g) => g.c.near - g.c.far)) > 0, pick = over ? [Math.max, Math.min] : [Math.min, Math.max];
    return { t: [l[0].t - COLUMN / 2, l.at(-1)!.t + COLUMN / 2] as const, near: pick[0](...l.map((g) => g.c.near)), far: pick[1](...l.map((g) => g.c.far)),
      sides: [l[0], l.at(-1)!].map((g) => [g.c.near, g.c.far]) };
  });
  // the walked floor changes halfway, or at the foot of the slope's building: the way between is level with the other
  const down = known.stairs ?? (step > 0 ? "here" : "there"), sloped = Math.abs(step) > LEVEL;
  const line = !sloped ? middle(all.map((c) => (c.near + c.far) / 2)) : middle(all.map((c) => c.near > c.far ? (c.near + c.far) / 2 : down === "here" ? c.near : c.far));
  const t0 = (raw[0].t[0] + raw.at(-1)!.t[1]) / 2;
  const way: Way = { kind: known.kind ?? "open", x: cm(mx + t0 * uz + line * ux), z: cm(mz - t0 * ux + line * uz), ux: Math.round(ux * 1e4) / 1e4 || 0, uz: Math.round(uz * 1e4) / 1e4 || 0, step: cm(step),
    stretches: raw.map((r) => ({ t: [cm(r.t[0] - t0), cm(r.t[1] - t0)], near: cm(r.near - line), far: cm(r.far - line), sides: r.sides.map((s) => s.map((v) => cm(v - line))) as Stretch["sides"] })) };
  if (sloped) {
    const own = known.stairs ? [] : (down === "here" ? a : b).doors, sign = down === "here" ? -1 : 1;
    // it ends before a door across it
    const gate = Math.min(Infinity, ...own.flatMap(([dx, dz]) => { const [t, s] = local(way, dx, dz); return s * sign > 1 && t > way.stretches[0].t[0] && t < way.stretches.at(-1)!.t[1] ? [s * sign - 0.4] : []; }));
    const room = middle(all.map((c) => down === "here" ? line - (c.near - c.back) : c.far + c.ahead - line)) - 0.3, h = Math.abs(step);
    const past = [Math.max(0, ...way.stretches.map((r) => r.near)), Math.max(0, ...way.stretches.map((r) => -r.far))] as [number, number];
    if (known.trim || past.some((v) => v > 0.2)) way.trim = known.trim ?? past, way.aside = known.aside ?? [0.6, 0.6];
    if (known.grade) way.grade = known.grade;
    else way.slope = { on: down, length: cm(Math.min(room, gate, Math.max(1, h * (known.stairs ? 1.75 : h > GENTLE ? 4 : 6)))), ...known.stairs && { steps: true } };
  }
  // the start of the other building's corridor, drawn on this one's plan as far as the sheet goes: its end is no wall
  const stubs = [stub(a, q, way), stub(b, p, turned(way))];
  if (!known.trim && stubs.some((v) => v > 0)) way.trim = stubs.map((v, i) => cm(Math.max(v, way.trim?.[i] ?? 0))) as [number, number], way.aside ??= [0.6, 0.6];
  const clear = known.clear ?? [-1, 1].map((sign) => leftover(a, b, p, q, way, sign)) as [number, number];
  if (way.kind === "open" && clear.some((v) => v > 0)) way.clear = clear;
  // a doorway one of the plans draws between the two floors
  const drawn = way.kind !== "open" ? [] : [a, b].flatMap((s) => s.shell >= s.walls.length ? [] : s.doors).flatMap(([dx, dz, rot, w]) => {
    const [t, s] = local(way, dx, dz), r = way.stretches.find((r) => t > r.t[0] && t < r.t[1]);
    return r && Math.abs(Math.sin(rot) * ux + Math.cos(rot) * uz) > 0.8 && s > Math.min(r.near, r.far) - 0.4 && s < Math.max(r.near, r.far) + 0.4 ? [{ t, w, r }] : [];
  });
  if (drawn.length) {
    way.kind = "doors";
    way.stretches = [];
    for (const { t, w, r } of drawn.sort((p, q) => p.t - p.w / 2 - q.t + q.w / 2)) {
      const from = cm(Math.max(r.t[0], t - w / 2)), to = cm(Math.min(r.t[1], t + w / 2)), last = way.stretches.at(-1);
      if (last && from - last.t[1] < PILLAR / 2) last.t[1] = Math.max(last.t[1], to); // two leaves of one doorway, or both plans draw it
      else way.stretches.push({ ...r, t: [from, to] });
    }
  }
  return way;
}

/** Metres past the line to where the outer walls of `side` end in the other building's corridors, 0 if none do. */
function stub({ walls, shell }: Side, other: Spaces, w: Way) {
  const [t0, t1] = [w.stretches[0].t[0], w.stretches.at(-1)!.t[1]];
  let far = 0;
  for (let i = shell; i < walls.length; i += 4) {
    const [ax, az, bx, bz] = [walls[i], walls[i + 1], walls[i + 2], walls[i + 3]], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
    for (let k = 0; k <= n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, [t, s] = local(w, x, z);
      if (s > STUB && s < DEEP && t > t0 + STUB && t < t1 - STUB && other.find(({ ring }) => inside([x, z], ring))?.open) far = Math.max(far, local(w, ax, az)[1], local(w, bx, bz)[1]);
    }
  }
  return far > JAMB ? far + HAIR : 0;
}

/** Metres from the line, ahead (`sign` 1) or back, to the last wall past the way's own end across a third of it or more with walked floor behind: 0 for none.
 *  A doorway or a room across the way ends the search. */
function leftover(a: Side, b: Side, p: Spaces, q: Spaces, w: Way, sign: number) {
  const depths: number[] = [], sides = [w.stretches[0].t[0], w.stretches.at(-1)!.t[1]];
  const door = Math.min(THROUGH, ...[a, b].flatMap(({ doors }) => doors.flatMap(([x, z]) => {
    const [t, s] = local(w, x, z);
    return s * sign > HAIR && t > sides[0] && t < sides[1] ? [s * sign - HAIR] : [];
  })));
  let columns = 0;
  for (const { t: [t0, t1], near, far } of w.stretches) for (let t = t0 + COLUMN; t < t1 - COLUMN / 2; t += COLUMN) {
    columns++;
    const [x, z] = world(w, t, 0), ux = sign * w.ux, uz = sign * w.uz, end = Math.max(0, sign > 0 ? far : -near) + HAIR / 2, { open, shut } = merged(cross(p, x, z, ux, uz), cross(q, x, z, ux, uz));
    const gate = Math.min(door, ...shut.flatMap(([s, e]) => (e > 0 ? [s - HAIR] : [])));
    depths.push(Math.max(0, ...[a, b].flatMap((side) => hits(side.walls, x, z, ux, uz)).filter((s) => s > end && s < gate && open.some(([from, to]) => from < s + THICK && to > s + 1))));
  }
  const across = depths.filter((d) => d > 0);
  return across.length > columns / 3 ? Math.round((Math.max(...across) + HAIR) * 100) / 100 : 0;
}
/** Both plans' spaces: a room of one can be the other's corridor. */
function merged(p: ReturnType<typeof cross>, q: ReturnType<typeof cross>) {
  const open = [...p.open, ...q.open];
  return { open, shut: [...p.shut, ...q.shut].filter(([s, e]) => !open.some(([from, to]) => from < s + HAIR && to > e - HAIR)) };
}

/** Metres from (x, z) along (ux, uz) to each wall crossed. */
function hits(walls: ArrayLike<number>, x: number, z: number, ux: number, uz: number) {
  const out: number[] = [];
  for (let i = 0; i < walls.length; i += 4) {
    const ax = walls[i] - x, az = walls[i + 1] - z, dx = walls[i + 2] - walls[i], dz = walls[i + 3] - walls[i + 1], c = ux * dz - uz * dx;
    if (Math.abs(c) < 0.5 * Math.hypot(dx, dz)) continue; // along the way, not across it
    const k = (ax * uz - az * ux) / c;
    if (k >= 0 && k <= 1) out.push((ax * dz - az * dx) / c);
  }
  return out;
}

/** A point in a way's frame: metres along the wall, metres out. */
export function local(w: Pick<Way, "x" | "z" | "ux" | "uz">, x: number, z: number): [number, number] {
  const dx = x - w.x, dz = z - w.z;
  return [dx * w.uz - dz * w.ux, dx * w.ux + dz * w.uz];
}
/** And back. */
export const world = (w: Pick<Way, "x" | "z" | "ux" | "uz">, t: number, s: number): [number, number] => [w.x + t * w.uz + s * w.ux, w.z - t * w.ux + s * w.uz];
/** The same way from the other building. */
export const turned = ({ slope, grade, trim, aside, clear, ...w }: Way): Way => ({ ...w, ux: -w.ux || 0, uz: -w.uz || 0, step: -w.step || 0,
  stretches: w.stretches.map(({ t, near, far, sides: [p, q] }): Stretch => ({ t: [t[0], t[1]], near: -far, far: -near, sides: [[-p[1], -p[0]], [-q[1], -q[0]]] })).map(mirror).reverse(),
  ...slope && { slope: { ...slope, on: slope.on === "here" ? "there" : "here" } }, ...grade && { grade: { ...grade, on: grade.on === "here" ? "there" : "here" } }, ...trim && { trim: [trim[1], trim[0]] }, ...aside && { aside: [aside[1], aside[0]] }, ...clear && { clear: [clear[1], clear[0]] } });
const mirror = ({ t, sides, ...r }: Stretch): Stretch => ({ ...r, t: [-t[1], -t[0]], sides: [sides[1], sides[0]] });
