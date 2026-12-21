// Small step sets, ramps and handrails: the plans' stair-layer lines outside stair spaces (planProps/props.ts), and the boxes
// propMeshes.ts draws them with. Pure. The plans say neither which way a step or ramp climbs nor how far, so these
// lie on the flat floor: treads, a ramp deck and rails show where the level changes, not by how much.
import type { BoxProp, Point } from "../../../schema/floorplan";
import type { Piece } from "./stair.ts";
import { MIN_TOP } from "./authored.ts";

export type Seg = [Point, Point];
/** A stair-layer segment and the walls of the space it is in: its outline's edges with no space past them. `room`: that space is a room. */
export interface Line { s: Seg; walls: Seg[]; room?: boolean }
/** Box centred on (x, y, z), w x h x d, in the prop's frame (origin bottom centre, +z along d). */
export type Flat = Omit<Piece, "part"> & { part: "tread" | "tread_edge" | "ramp" | "ramp_end" | "handrail" };

const RUN = [0.2, 0.5]; // m, offset between neighbouring tread lines of a step set (scripts/nav_geometry.py TREAD_RUN)
const WIDE = 3.5; // m, tread lines longer than this are a rail or ramp edge pair unless 4+ run side by side (TREAD_WIDE)
const SAME = 0.15; // m, tread lines closer than this are one tread
const NARROW = 0.6; // m, a step set narrower than this is detail (a rail return), not drawn
const LONG = 1.5; // m, shortest rail or ramp end; shorter leftovers are rail returns, posts or ticks
const END = 0.4; // m, a line end this close to a wall or a crossing line is fixed there
const TIER = [0.6, 2.2]; // m, depth of a floor level in a tiered room
const SPAN = 5; // m, a line this long out in a room is the edge of a level too: a rail there would cut the room in two
const RAMP = [1.5, 15]; // m, run between a ramp's two end lines
const RAIL_H = 0.92, RAIL = 0.05, POSTS = 2; // m, handrail height, section, most post spacing (stair.ts)
const DECK = 0.02, BAND = 0.1; // m, ramp deck and tread thickness, contrast band at each ramp end and nosing depth
const DECK_Y = MIN_TOP - DECK / 2; // deck centre: its top just over the plan overlay, which buries anything lower

const r2 = (v: number) => Math.round(v * 100) / 100;
const len = ([a, b]: Seg) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const unit = (s: Seg): Point => [(s[1][0] - s[0][0]) / len(s), (s[1][1] - s[0][1]) / len(s)];
const cross = (u: Point, v: Point) => u[0] * v[1] - u[1] * v[0];
const dot = (p: Point, u: Point) => p[0] * u[0] + p[1] * u[1];

/** Distance from p to segment s. */
function dist(p: Point, [a, b]: Seg) {
  const ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
  const k = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - k * ex, p[1] - a[1] - k * ez);
}
const toWall = (p: Point, walls: Seg[]) => Math.min(Infinity, ...walls.map((w) => dist(p, w)));

/** Box with local +z along unit u around pts, as a prop. */
function boxProp(kind: BoxProp["kind"], pts: Point[], u: Point, extra: Partial<BoxProp> = {}): BoxProp {
  const v: Point = [u[1], -u[0]], a = pts.map((p) => dot(p, u)), b = pts.map((p) => dot(p, v));
  const cu = (Math.min(...a) + Math.max(...a)) / 2, cv = (Math.min(...b) + Math.max(...b)) / 2;
  return { kind, x: r2(cu * u[0] + cv * v[0]), z: r2(cu * u[1] + cv * v[1]), rot: Math.round(Math.atan2(u[0], u[1]) * 1000) / 1000,
    w: r2(Math.max(...b) - Math.min(...b)), d: r2(Math.max(...a) - Math.min(...a)), ...extra };
}

/** Pieces of one drawn line: nearly parallel and sharing an end (a curve is drawn in pieces). */
const joined = (s: Seg, c: Seg) => Math.abs(cross(unit(s), unit(c))) < 0.5 && s.some((p) => c.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3));

/** Treads of segs g across unit u: one offset per drawn line (its pieces' mean), offsets closer than SAME are one. */
function rows(segs: Seg[], g: number[], u: Point) {
  const lines: number[][] = [];
  for (const i of g) {
    const hit = lines.filter((l) => l.some((j) => joined(segs[i], segs[j])));
    lines.splice(0, lines.length, ...lines.filter((l) => !hit.includes(l)), [i, ...hit.flat()]);
  }
  const t = lines.map((l) => l.reduce((a, i) => a + dot([(segs[i][0][0] + segs[i][1][0]) / 2, (segs[i][0][1] + segs[i][1][1]) / 2], u), 0) / l.length);
  return t.sort((p, q) => p - q).filter((v, k, a) => k === 0 || v - a[k - 1] > SAME).length;
}

/** Index sets of segs that are step sets: tread lines with a parallel neighbour RUN away overlapping half the shorter,
 * joined with the pieces of their own line (a curved tread is drawn in pieces), 4+ rows of them or spanning up to
 * WIDE along the treads. Same rule as scripts/nav_geometry.py step_lines. */
export function stepSets(segs: Seg[]): number[][] {
  const root = segs.map((_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  const pairs: [number, number][] = [];
  segs.forEach((s, i) => segs.forEach((c, j) => {
    if (j <= i) return;
    const u = unit(s);
    if (joined(s, c)) return void (root[find(i)] = find(j));
    if (Math.abs(cross(u, unit(c))) > 0.17) return;
    const m: Point = [(c[0][0] + c[1][0]) / 2 - s[0][0], (c[0][1] + c[1][1]) / 2 - s[0][1]], off = Math.abs(cross(u, m));
    const [s0, s1] = c.map((p) => dot([p[0] - s[0][0], p[1] - s[0][1]], u)).sort((p, q) => p - q);
    if (off >= RUN[0] && off <= RUN[1] && Math.min(len(s), s1) - Math.max(0, s0) >= 0.5 * Math.min(len(s), len(c))) pairs.push([i, j]);
  }));
  for (const [i, j] of pairs) root[find(i)] = find(j);
  const sets = new Map<number, number[]>();
  segs.forEach((_, i) => sets.set(find(i), [...(sets.get(find(i)) ?? []), i]));
  const paired = new Set(pairs.flat());
  return [...sets.values()].filter((g) => {
    if (!g.some((i) => paired.has(i))) return false; // one line, however many pieces
    const u0 = unit(segs[g[0]]), u: Point = [-u0[1], u0[0]];
    const along = g.flatMap((i) => segs[i].map((p) => dot(p, u0)));
    return rows(segs, g, u) >= 4 || Math.max(...along) - Math.min(...along) <= WIDE;
  });
}

const same = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.1; // m: pieces of a line do not always meet to the mm
const middle = ([a, b]: Seg): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

const meet = (s: Seg, c: Seg) => s.some((p) => c.some((q) => same(p, q)));

/** Indices `on`, in groups of lines that meet end to end, bending less than 60 degrees unless `any` bend will do. */
function chains(lines: Line[], on: number[], any = false) {
  const left = new Set(on), out: number[][] = [];
  for (const first of on) {
    if (!left.delete(first)) continue;
    const own = [first];
    for (const i of own) for (const j of left) // grows as pieces join
      if (meet(lines[i].s, lines[j].s) && (any || Math.abs(dot(unit(lines[i].s), unit(lines[j].s))) > 0.5)) left.delete(j), own.push(j);
    out.push(own);
  }
  return out;
}

/** Lines (indices `on`) that cross their space from wall to wall, however many pieces they are drawn in, or run SPAN or more through
 * a room off its walls: the edge of a floor level (MS 211, EDC 57), as a rail would bar the way. */
const crossings = (lines: Line[], on: number[]) => chains(lines, on).filter((own) => {
  const { walls } = lines[own[0]];
  const loose = own.filter((i) => toWall(middle(lines[i].s), walls) >= END);
  if (lines[own[0]].room && loose.reduce((l, i) => l + len(lines[i].s), 0) >= SPAN) return true;
  const free = own.flatMap((i) => lines[i].s.filter((p) => !own.some((j) => j !== i && lines[j].s.some((q) => same(p, q)))));
  return free.length === 2 && free.every((p) => toWall(p, walls) < END) && loose.length > 0;
}).flat();

/** Lines (indices `on`) of a room's floor levels: three or more side by side, TIER apart (BI 561), with what is drawn on to their ends. */
function tiers(lines: Line[], on: number[]) {
  const long = on.filter((i) => lines[i].room && len(lines[i].s) >= LONG);
  const rows = new Set(long.filter((i) => {
    const s = lines[i].s, u = unit(s), rel = (p: Point): Point => [p[0] - s[0][0], p[1] - s[0][1]];
    const at = long.filter((j) => {
      const [s0, s1] = lines[j].s.map((p) => dot(rel(p), u)).sort((p, q) => p - q);
      return Math.abs(cross(u, unit(lines[j].s))) < 0.17 && Math.min(len(s), s1) - Math.max(0, s0) >= 0.5 * Math.min(len(s), len(lines[j].s));
    }).map((j) => cross(u, rel(middle(lines[j].s))));
    const next = (t: number, way: number) => at.filter((o) => way * (o - t) >= TIER[0] && way * (o - t) <= TIER[1]).sort((p, q) => way * (p - q))[0];
    const up = next(0, 1), down = next(0, -1);
    return up !== undefined && (down !== undefined || next(up, 1) !== undefined) || down !== undefined && next(down, -1) !== undefined;
  }));
  return chains(lines, on, true).filter((own) => own.some((i) => rows.has(i))).flat();
}

/**
 * Props of the stair-layer lines outside stair spaces: a `steps` box per step set (+z across its treads) and per floor level's
 * edge (one tread, no depth), a `ramp` box between each pair of facing ramp end lines, and a `rail` (d long, +z along it) for every other line LONG or longer.
 * A ramp end line has an end fixed (at a wall or a crossing line), touches a longer line across it (the ramp's rail
 * or edge) and has its middle off the wall; a rail along a wall touches it all along, so it stays a rail.
 */
export function levelProps(lines: Line[]): BoxProp[] {
  const segs = lines.map((l) => l.s), out: BoxProp[] = [], used = new Set<number>();
  for (const g of stepSets(segs)) {
    g.forEach((i) => used.add(i));
    const u0 = unit(segs[g[0]]), u: Point = [-u0[1], u0[0]]; // across the treads
    const p = boxProp("steps", g.flatMap((i) => segs[i]), u, { treads: rows(segs, g, u) });
    if (p.w! >= NARROW) out.push(p);
  }
  const unused = () => lines.map((_, i) => i).filter((i) => !used.has(i));
  const edge = (i: number) => {
    const u0 = unit(segs[i]);
    used.add(i);
    out.push(boxProp("steps", segs[i], [-u0[1], u0[0]], { treads: 1 }));
  };
  tiers(lines, unused()).forEach(edge);
  const rest = unused().filter((i) => len(segs[i]) >= LONG);
  const across = (i: number, j: number) => Math.abs(cross(unit(segs[i]), unit(segs[j]))) > 0.5;
  // longer lines across each line that it touches (its ramp's rails or edges)
  const sides = new Map(rest.map((i) => {
    const s = segs[i], touch = (j: number) => s.some((p) => dist(p, segs[j]) < END) || segs[j].some((p) => dist(p, s) < END);
    return [i, rest.filter((j) => across(i, j) && len(segs[j]) > len(s) && touch(j))];
  }));
  const ends = rest.filter((i) => {
    const s = segs[i], walls = lines[i].walls;
    const fixed = (p: Point) => toWall(p, walls) < END || rest.some((j) => j !== i && across(i, j) && dist(p, segs[j]) < END);
    const mid: Point = [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2];
    return (fixed(s[0]) || fixed(s[1])) && sides.get(i)!.length && toWall(mid, walls) >= END;
  });
  // each end line with its nearest facing partner: parallel, RAMP apart, overlapping half the shorter or on the same
  // rail (a skewed ramp, its ends offset along them)
  const paired = new Set<number>();
  for (const i of ends) {
    if (paired.has(i)) continue;
    const s = segs[i], u = unit(s), n: Point = [-u[1], u[0]];
    const gap = (j: number) => Math.abs(dot([segs[j][0][0] - s[0][0], segs[j][0][1] - s[0][1]], n));
    const rail = (j: number) => sides.get(i)!.find((k) => sides.get(j)!.includes(k));
    const j = ends.filter((j) => {
      if (j === i || paired.has(j) || Math.abs(cross(u, unit(segs[j]))) > 0.2 || gap(j) < RAMP[0] || gap(j) > RAMP[1]) return false;
      const [s0, s1] = segs[j].map((p) => dot([p[0] - s[0][0], p[1] - s[0][1]], u)).sort((p, q) => p - q);
      return Math.min(len(s), s1) - Math.max(0, s0) >= 0.5 * Math.min(len(s), len(segs[j])) || rail(j) !== undefined;
    }).sort((p, q) => Number(rail(p) === undefined) - Number(rail(q) === undefined) || gap(p) - gap(q))[0]; // same rail first: the nearest may face it across a flat gap between two ramps
    if (j === undefined) continue;
    paired.add(i).add(j);
    const k = rail(j), v = k === undefined ? n : unit(segs[k]); // +z from one end line to the other, up or down unknown
    out.push(boxProp("ramp", [...s, ...segs[j]], v));
  }
  const rails = new Set([...paired].flatMap((i) => sides.get(i)!));
  crossings(lines, unused().filter((i) => !ends.includes(i) && !rails.has(i))).forEach(edge);
  for (const i of rest) if (!used.has(i) && !ends.includes(i)) out.push(boxProp("rail", segs[i], unit(segs[i]), { w: RAIL }));
  return out;
}

/** Boxes of a steps (`treads` lines across d), ramp or rail prop of w x d. */
export function levelPieces(kind: "steps" | "ramp" | "rail", w: number, d: number, treads = 2): Flat[] {
  if (kind === "rail") {
    const n = Math.ceil(d / POSTS) + 1;
    return [{ part: "handrail", x: 0, y: RAIL_H, z: 0, w: RAIL, h: RAIL, d: d + RAIL },
      ...Array.from({ length: n }, (_, i): Flat => ({ part: "handrail", x: 0, y: RAIL_H / 2, z: -d / 2 + (i * d) / (n - 1), w: RAIL, h: RAIL_H, d: RAIL }))];
  }
  if (kind === "ramp") return [{ part: "ramp", x: 0, y: DECK_Y, z: 0, w, h: DECK, d },
    ...[-1, 1].map((k): Flat => ({ part: "ramp_end", x: 0, y: MIN_TOP + 0.003, z: k * (d / 2 - BAND / 2), w, h: 0.006, d: BAND }))];
  // a tread line marks a nosing: the deck spans first to last, a contrast band at each line
  return [{ part: "tread", x: 0, y: DECK_Y, z: 0, w, h: DECK, d: d + BAND },
    ...Array.from({ length: treads }, (_, i): Flat => ({ part: "tread_edge", x: 0, y: MIN_TOP + 0.003, z: treads > 1 ? -d / 2 + (i * d) / (treads - 1) : 0, w, h: 0.006, d: BAND / 2 }))];
}
