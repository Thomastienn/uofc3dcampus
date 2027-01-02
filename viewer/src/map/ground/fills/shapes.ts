// The map's fills as few triangles: pieces of one height and colour that lie over each other or side by side become one shape, cut
// into map squares and along the facets of the ground, so each still lies exactly on it. Pure, run offline by bake/ground.ts.
import { booleanOp, ClipType, FillRule, type Paths64 } from "clipper2-ts";
import { ShapeUtils, Vector2 } from "three";
import { Batch } from "../../../geometry.ts";
import type { Terrain } from "../terrain.ts";
import { RISE, type Square } from "./code.ts";
import { thin } from "./thin.ts";

/** m: the grid the fills' corners lie on. The ground's own corners are on it too. */
export const GRID = 0.05;
/** m: a map square, drawn as one mesh the camera can skip. The ground's facets never cross its sides (terrain.ts: a power of two steps). */
export const SQUARE = 256;
/** Steps in one of GRID. Shapes are put together and cut in steps and rounded last: on GRID each cut moved an edge by up to half of it, and slits opened. */
export const FINE = 256;
const STEP = GRID / FINE; // m
const TOL = 0.05 / STEP; // how far an outline may move to lose a corner
const CRUMB = 0.03 / STEP ** 2; // 0.03 m²: a smaller hole or island is a rounding gap

type V = [number, number];
/** Flat triangles: xyz with y the height over the ground, a colour per corner. */
type Soup = Pick<Batch, "fillPos" | "fillCol">;

const union = (a: Paths64, b: Paths64 | null = null) => booleanOp(ClipType.Union, a, b, FillRule.NonZero);
const minus = (a: Paths64, b: Paths64) => (a.length && b.length && touch(a, b) ? booleanOp(ClipType.Difference, a, b, FillRule.NonZero) : a);
const both = (a: Paths64, b: Paths64) => (a.length && touch(a, b) ? booleanOp(ClipType.Intersection, a, b, FillRule.NonZero) : []);
const size = (r: { x: number; y: number }[]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p.x * q.y - q.x * p.y; }, 0) / 2;

function box(p: Paths64) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of p) for (const { x, y } of r) (b[0] = Math.min(b[0], x)), (b[1] = Math.min(b[1], y)), (b[2] = Math.max(b[2], x)), (b[3] = Math.max(b[3], y));
  return b;
}
function touch(a: Paths64, b: Paths64) {
  const p = box(a), q = box(b);
  return p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
}

/** What shows of triangles of one height, by colour, all in steps: each lies over those before it, as the map is drawn. */
export function layer(tris: { ring: Paths64[number]; color: string }[]): Map<string, Paths64> {
  const out = new Map<string, Paths64>();
  for (let i = 0; i < tris.length; ) {
    const { color } = tris[i], run: Paths64 = [];
    for (; i < tris.length && tris[i].color === color; i++) run.push(size(tris[i].ring) < 0 ? [...tris[i].ring].reverse() : tris[i].ring);
    const shape = union(run);
    for (const [c, p] of out) if (c !== color) out.set(c, minus(p, shape));
    out.set(color, union(out.get(color) ?? [], shape));
  }
  for (const [c, p] of out) out.set(c, p.filter((r) => Math.abs(size(r)) > CRUMB));
  return out;
}

/** The fills of `flat` (bakeOsmGround fills, their y over the ground) on the ground, by map square "i,j". */
export function squares(flat: Soup, ground: Terrain): Map<string, Square> {
  const [ox, oz] = ground.tree ? [ground.tree.x0, ground.tree.z0] : [0, 0], cells = SQUARE / STEP;
  const g = (v: number, o: number) => Math.round((v - o) / STEP);
  const bins = new Map<string, Map<number, { ring: Paths64[number]; color: string }[]>>();
  const { fillPos: p, fillCol: c } = flat;
  for (let k = 0; k < p.length; k += 9) {
    const ring = [0, 3, 6].map((o) => ({ x: g(p[k + o], ox), y: g(p[k + o + 2], oz) }));
    if (!size(ring)) continue;
    const [x0, z0, x1, z1] = box([ring]).map((v) => Math.floor(v / cells)), color = `${c[k]},${c[k + 1]},${c[k + 2]}`;
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const bin = bins.get(`${i},${j}`) ?? bins.set(`${i},${j}`, new Map()).get(`${i},${j}`)!, at = bin.get(p[k + 1]) ?? bin.set(p[k + 1], []).get(p[k + 1])!;
      at.push({ ring, color });
    }
  }
  const out = new Map<string, Square>(), ids = new Map<string, Map<string, number>>();
  /** A piece of one colour, its corners in grid steps with y over the ground. */
  const add = (key: string, ring: number[][], color: string) => {
    const [i, j] = key.split(",").map(Number), id = ids.get(key) ?? ids.set(key, new Map()).get(key)!;
    const s = out.get(key) ?? out.set(key, { x: ox + (i + 0.5) * SQUARE, z: oz + (j + 0.5) * SQUARE, xz: [], over: [], col: [], pieces: [] }).get(key)!;
    s.pieces.push(ring.map(([x, z, h]) => {
      const k = `${x},${z},${Math.round(h / RISE)},${color}`, was = id.get(k);
      if (was !== undefined) return was;
      id.set(k, s.over.length), s.xz.push(x * GRID + ox, z * GRID + oz), s.col.push(...color.split(",").map((v) => byte(Number(v))));
      return s.over.push(h) - 1;
    }));
  };
  for (const [key, bin] of [...bins].sort()) {
    const [i, j] = key.split(",").map(Number), [x0, z0, x1, z1] = [i * cells, j * cells, (i + 1) * cells, (j + 1) * cells];
    const square: Paths64 = [[{ x: x0, y: z0 }, { x: x1, y: z0 }, { x: x1, y: z1 }, { x: x0, y: z1 }]];
    let over: Paths64 = [];
    const levels = [...bin].sort(([a], [b]) => b - a).map(([h, tris]) => ({ h, shown: layer(tris) }));
    const shapes = thin(levels.flatMap(({ shown }) => [...shown.values()]), FINE, TOL); // of all heights at once: a car park ends where its lawn begins
    for (const { h, shown } of levels) {
      const here = shapes.splice(0, shown.size);
      for (const [i, color] of [...shown.keys()].entries()) {
        for (const piece of facets(both(here[i], square), both(over, square), ground)) {
          const shape = piece.map((r) => r.map(({ x, y }) => ({ x: Math.round(x / FINE), y: Math.round(y / FINE) })));
          const one = shape.length === 1 ? shape[0].map(({ x, y }): V => [x, y]) : null;
          for (const ring of one && convex(one) ? [one] : join(fill(shape))) add(key, ring.map(([x, z]) => [x, z, h]), color);
        }
      }
      for (const p of here) over = union(over, p);
    }
  }
  return out;
}

/** m: the grid of the paint and of what stands upright: lines, pickets and wires are little more than a step of GRID wide. */
export const THIN = 0.02;
/** m: the grid of the bus stops: the writing lies 7 mm in front of their signs (stopSigns.ts). Finer, a map square passes two bytes (code.ts). */
export const SIGN = 0.008;
/** What lies on the ground already, by map square, the last first: the paint, over the fills. Or what stands on it (`upright`), whose heights go
 *  by corner, over the ground where that is drawn. */
export function laid({ fillPos: p, fillCol: c }: Soup, ground: Terrain, upright: boolean, grid = THIN): Map<string, Square> {
  const out = new Map<string, Square>(), ids = new Map<Square, Map<string, number>>(), snap = (v: number, o: number) => o + Math.round((v - o) / grid) * grid;
  for (let k = p.length - 9; k >= 0; ) {
    const color = c.slice(k, k + 3), i = Math.floor(p[k] / SQUARE), j = Math.floor(p[k + 2] / SQUARE), key = `${i},${j}`, x0 = (i + 0.5) * SQUARE, z0 = (j + 0.5) * SQUARE;
    const s = out.get(key) ?? out.set(key, { x: x0, z: z0, xz: [], over: [], col: [], pieces: [] }).get(key)!, id = ids.get(s) ?? ids.set(s, new Map()).get(s)!;
    const run: number[][][] = [];
    for (; k >= 0 && color.every((v, a) => v === c[k + a]) && Math.floor(p[k] / SQUARE) === i && Math.floor(p[k + 2] / SQUARE) === j; k -= 9)
      run.push([k, k + 3, k + 6].map((v) => { const x = snap(p[v], x0), z = snap(p[v + 2], z0); return [x, z, Math.round((p[v + 1] - (upright ? ground.y(x, z) : ground.y(p[v], p[v + 2]))) / RISE) * RISE]; }));
    for (const ring of upright ? run : join(run, grid, true)) s.pieces.push(ring.map(([x, z, h]) => {
      const name = `${x},${z},${h},${color}`, was = id.get(name);
      if (was !== undefined) return was;
      id.set(name, s.over.length), s.xz.push(x, z), s.col.push(...color.map(byte));
      return s.over.push(h) - 1;
    }));
  }
  return out;
}
const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);

/** Triangles as fewer convex rings: each goes to the one before it where they share a side and stay convex. Those without an area are left out.
 *  bends: none goes on straight, for a line of paint is cut where the ground bends (paint/coat.ts) and a fan over two parts of it lies under the ground. */
function join(tris: number[][][], grid = 1, bends = false): number[][][] {
  const out: number[][][] = [], same = (a: number[], b: number[]) => a.every((v, i) => v === b[i]);
  for (const t of tris) {
    if (Math.abs(size(t.map(([x, y]) => ({ x, y })))) < 0.9 * grid * grid) continue;
    const r = out.at(-1), i = r ? r.findIndex((a, i) => t.some((b) => same(a, b)) && t.some((b) => same(r[(i + 1) % r.length], b))) : -1;
    const tip = r && t.filter((b) => !r.some((a) => same(a, b))), more = tip?.length === 1 && i >= 0 ? [...r!.slice(0, i + 1), tip[0], ...r!.slice(i + 1)] : null;
    if (more && convex(more, bends)) out[out.length - 1] = more;
    else out.push(t);
  }
  return out;
}

/** Turns the same way at every corner: a fan from any of them fills it. bends: and goes straight on at none. */
const convex = (r: number[][], bends = false) => {
  if (r.length < 4) return true;
  const turns = r.map((a, i) => { const b = r[(i + 1) % r.length], c = r[(i + 2) % r.length]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); });
  const e = bends ? -1e-9 : 1e-9;
  return r.length < 256 && (turns.every((t) => t > -e) || turns.every((t) => t < e));
};

/** (x, y) lies in the ring or on it. */
function holds(ring: Paths64[number], { x, y }: Paths64[number][number]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j], turn = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
    if (!turn && Math.min(a.x, b.x) <= x && x <= Math.max(a.x, b.x) && Math.min(a.y, b.y) <= y && y <= Math.max(a.y, b.y)) return true;
    if (a.y > y !== b.y > y && turn > 0 === b.y > a.y) hit = !hit;
  }
  return hit;
}

/** A shape as triangles. Its outlines turn one way and its holes the other, and any two may touch: geometry.ts triangulate tells them apart
 *  by where a ring's first corner lies, which filled the gaps of a crosswalk whose bars touch its side lines. */
export function fill(shape: Paths64): V[][] {
  const parts = shape.filter((r) => size(r) > 0).sort((a, b) => size(a) - size(b)).map((r) => [r]);
  for (const hole of shape) if (size(hole) < 0) parts.find(([r]) => hole.every((v) => holds(r, v)))?.push(hole);
  const tris = parts.flatMap((rs) => {
    const all = rs.flat(), [out, ...holes] = rs.map((r) => r.map(({ x, y }) => new Vector2(x, y)));
    return ShapeUtils.triangulateShape(out, holes).map((t) => t.map((i): V => [all[i].x, all[i].y]));
  });
  const [x0, y0, x1, y1] = box(shape), off = tris.reduce((s, t) => s + Math.abs(size(t.map(([x, y]) => ({ x, y })))), 0) - shape.reduce((s, r) => s + size(r), 0);
  if (Math.abs(off) <= 1 || Math.max(x1 - x0, y1 - y0) < 4) return tris;
  // an outline that touches itself, which triangulateShape can get wrong: its two halves apart
  const wide = x1 - x0 > y1 - y0, x = wide ? Math.round((x0 + x1) / 2) : x1, y = wide ? y1 : Math.round((y0 + y1) / 2);
  const part = (l: number, t: number, r: number, b: number) => fill(both(shape, [[{ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }]]));
  return [...part(x0, y0, x, y), ...(wide ? part(x, y0, x1, y1) : part(x0, y, x1, y1))];
}

/** A shape cut along the ground's facets; none of a piece that `over`, all that lies on top, hides. */
function* facets(shape: Paths64, over: Paths64, ground: Terrain): Generator<Paths64> {
  const t = ground.tree;
  if (!shape.length || !minus(shape, over).some((r) => Math.abs(size(r)) > CRUMB)) return;
  if (!t) return void (yield shape);
  const S = t.step / STEP, at = (v: V) => ({ x: v[0] * S, y: v[1] * S }), window: Paths64 = [[[0, 0], [t.w, 0], [t.w, t.h], [0, t.h]].map((v) => at(v as V))];
  function* walk(p: Paths64, o: Paths64, a: V, b: V, c: V): Generator<Paths64> {
    p = both(p, [[at(a), at(b), at(c)]]);
    if (!p.length) return;
    o = both(o, [[at(a), at(b), at(c)]]);
    if (!minus(p, o).some((r) => Math.abs(size(r)) > FINE ** 2)) return;
    const md: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (t!.leaf(c, md)) return void (yield p.some((r) => size(r) < 0) ? p : p.filter((r) => minus([r], o).some((q) => Math.abs(size(q)) > FINE ** 2))); // no island that is hidden; holes: all of it
    if (Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1]) <= 1) return;
    yield* walk(p, o, c, a, md);
    yield* walk(p, o, b, c, md);
  }
  const inside = both(shape, window), n = t.n;
  if (inside.length) yield* walk(inside, over, [0, 0], [n, n], [n, 0]), yield* walk(inside, over, [n, n], [0, 0], [0, n]);
  // past the ground's window its edge carries on: cut there by drape(), triangle by triangle
  const past = minus(shape, window), b = new Batch({ mpp: STEP, origin: [t.x0, t.z0] });
  for (const tri of fill(past)) b.fill([tri], 0, [0, 0, 0]);
  const { pos } = ground.drape(b.fillPos, b.fillCol);
  for (let k = 0; k < pos.length; k += 9) yield [[0, 3, 6].map((o) => ({ x: Math.round((pos[k + o] - t.x0) / STEP), y: Math.round((pos[k + o + 2] - t.z0) / STEP) }))];
}
