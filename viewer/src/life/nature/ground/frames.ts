// Whose slabs lie where, so that joints cross each path, follow its edges and stop only at another joint (paving.ts): squares lie on one
// grid each and take the whole of their ground, then the widest path takes all of its own through every junction, and what is left of
// the others is cut along the edges of those before. The asphalt's lanes and car parks go the same way (asphalt.ts). A plan grid of
// cells says who is near each spot, first claim first; under it, in the same whole-number picture, their axes. Pure.
import type { Steps } from "../../../paced.ts";
import type { Area, Laid, Strip } from "./laid.ts";
import { joined, runs, simple, SLAB } from "./runs.ts";

type P = [number, number];
/** Bits of a claim's flags. */
export const ROAD = 1, AREA = 2, SOFT0 = 4, SOFT1 = 8;
/** m beyond a claim's edge that its cells still name it, so the joint there has both its sides; and for paving that sticks out. */
const EDGE = 0.15, ROAD_EDGE = 1, RIM = 1;
/** m past its outline that a square takes, or a path beside it would show as a sliver of cut slabs. */
const GROW = 0.4;
/** m: an area's distances to its edge are kept up to here. */
export const FAR = 2;
/** m: a Calgary lane, and both gutters (osmGround.ts). */
const LANE = 3.5, GUTTER = 1;

/** data: texels of 4 numbers, `wide` a row. First the cells of 1 m from x0, z0, a block of 2 x 2 a texel, cols x rows blocks (cols a multiple of 4, so that no claim breaks over two rows): 0, or how many
 *  claims there are (4 bits) and above that the claim, if one, or else where their list starts. Then from row `rows` on, counted through:
 *  4 texels a claim (runs.ts nums as float bits, then flags, sRGB, lanes or an area's mm under where paths are drawn, its run) and the lists, a texel each: the claim and, for an
 *  area, the distance to its edge at the cell's four corners. road: the first claim of the roads and lots, which come after all slabs. */
export type Frames = { x0: number; z0: number; cols: number; rows: number; high: number; road: number; data: Uint32Array };

interface Claim { nums: number[]; flags: number; c: number; lanes: number; run: number; quad?: P[]; sd?: Field }
interface Field { x0: number; z0: number; w: number; h: number; sd: Float32Array }

/** The distance to the area's edge, `grow` m out, at each whole metre round it, more than FAR where it is further; over 0 inside. */
function field(rings: number[][], [ax, az, bx, bz]: number[], grow: number): Field | undefined {
  let lx = Infinity, lz = Infinity, hx = -Infinity, hz = -Infinity;
  for (const r of rings) for (let i = 0; i < r.length; i += 2) (lx = Math.min(lx, r[i])), (hx = Math.max(hx, r[i])), (lz = Math.min(lz, r[i + 1])), (hz = Math.max(hz, r[i + 1]));
  const x0 = Math.max(ax, Math.floor(lx) - 3), z0 = Math.max(az, Math.floor(lz) - 3), w = Math.min(bx, Math.ceil(hx) + 3) - x0 + 1, h = Math.min(bz, Math.ceil(hz) + 3) - z0 + 1;
  if (w < 2 || h < 2) return undefined;
  const near = new Float32Array(w * h).fill(2 * FAR), odd = new Uint8Array(w * h);
  for (const r of rings)
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const px = r[j], pz = r[j + 1], ex = r[i] - px, ez = r[i + 1] - pz, l2 = ex * ex + ez * ez;
      if (!l2) continue;
      for (let z = Math.max(z0, Math.ceil(Math.min(pz, pz + ez))); z <= Math.min(z0 + h - 1, Math.max(pz, pz + ez)); z++) {
        if (pz > z === pz + ez > z) continue;
        for (let x = x0, to = Math.min(x0 + w, px + (ex * (z - pz)) / ez); x < to; x++) odd[(z - z0) * w + x - x0] ^= 1;
      }
      for (let z = Math.max(z0, Math.floor(Math.min(pz, pz + ez) - FAR)); z <= Math.min(z0 + h - 1, Math.max(pz, pz + ez) + FAR); z++)
        for (let x = Math.max(x0, Math.floor(Math.min(px, px + ex) - FAR)); x <= Math.min(x0 + w - 1, Math.max(px, px + ex) + FAR); x++) {
          const t = Math.max(0, Math.min(1, ((x - px) * ex + (z - pz) * ez) / l2)), k = (z - z0) * w + x - x0;
          near[k] = Math.min(near[k], Math.hypot(px + t * ex - x, pz + t * ez - z));
        }
    }
  for (let k = 0; k < near.length; k++) near[k] = (odd[k] ? near[k] : -near[k]) + grow;
  return { x0, z0, w, h, sd: near };
}

const points = (r: number[]) => Array.from({ length: r.length / 2 }, (_, i): P => [r[2 * i], r[2 * i + 1]]);
const size = (r: number[]) => Math.abs(points(r).reduce((s, [x, z], i, a) => s + a.at(i - 1)![0] * z - x * a.at(i - 1)![1], 0)) / 2;
const within = ([x, z]: P, r: number[]) => points(r).reduce((hit, [bx, bz], i, a) => (bz > z !== a.at(i - 1)![1] > z && x < ((a.at(i - 1)![0] - bx) * (z - bz)) / (a.at(i - 1)![1] - bz) + bx ? !hit : hit), false);

/** Each outline of an area with the holes in it. */
const parts = ({ rings, ...rest }: Area) => {
  const outer = rings.filter((r) => rings.filter((o) => o !== r && within([r[0], r[1]], o)).length % 2 === 0);
  return outer.map((o) => ({ rings: [o, ...rings.filter((r) => !outer.includes(r) && within([r[0], r[1]], o))], ...rest }));
};

/** The axes along the outline's longest edge from its lowest corner; per: how many a metre. */
function axes(ring: P[], per: number) {
  let t: P = [1, 0], best = 0;
  ring.forEach((b, i) => {
    const a = ring.at(i - 1)!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > best) (best = l), (t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]);
  });
  const low = ([x, z]: P) => ring.reduce((m, p) => Math.min(m, p[0] * x + p[1] * z), Infinity), n: P = [-t[1], t[0]];
  return [per * t[0], per * t[1], -per * low(t), 0, 0, 1, per * n[0], per * n[1], -per * low(n), 0, 0, 0];
}

function claims({ strips, squares, roads, lots }: Laid, box: number[]): Claim[] {
  const areas = (list: Area[], flags: number, per: number) => list.flatMap(parts).map((a) => ({ ...a, m2: size(a.rings[0]) })).sort((a, b) => b.m2 - a.m2).flatMap(({ rings, c, under }, run): Claim[] => {
    const sd = field(rings, box, flags & ROAD ? 0 : GROW), r = points(rings[0]), at = r.findIndex((p) => p[0] === Math.min(...r.map((q) => q[0])));
    // seen from a corner, or a straight edge that the outline starts on counts as two; a lot's axes are those its cars were set out on (park())
    return sd ? [{ nums: axes(flags & ROAD ? r : simple([...r.slice(at), ...r.slice(0, at + 1)], 0.3), per), flags: flags | AREA, c, lanes: Math.round(1000 * under), run, sd }] : [];
  });
  const lines = (list: Strip[], flags: number) => joined(list).flatMap((s) => runs(s, !(flags & ROAD)).map((r) => ({ ...r, s })))
    // the widest first, but no stump shorter than it is wide before a path that goes somewhere; then the longest
    .sort((a, b) => Math.min(b.s.w, b.long) - Math.min(a.s.w, a.long) || b.long - a.long)
    .flatMap(({ pieces, s }, run) => pieces.map((p): Claim => ({ nums: p.nums, quad: p.quad, flags: flags | (p.soft[0] ? SOFT0 : 0) | (p.soft[1] ? SOFT1 : 0), c: s.c, lanes: Math.max(1, Math.round((s.w - GUTTER) / LANE)), run: run + 500 })));
  return [...areas(squares, 0, 1 / SLAB), ...lines(strips, 0), ...lines(roads, ROAD), ...areas(lots, ROAD, 1)];
}

/** In short turns (paced.ts): all of campus takes most of a second. */
export function* frames(laid: Laid): Steps<Frames | undefined> {
  const all = [...laid.strips, ...laid.roads].map((s) => s.pts).concat([...laid.squares, ...laid.lots].flatMap((a) => a.rings)), R = 700;
  let [ax, az, bx, bz] = [R, R, -R, -R];
  for (const r of all) for (let i = 0; i < r.length; i += 2) (ax = Math.min(ax, r[i] - 9)), (bx = Math.max(bx, r[i] + 9)), (az = Math.min(az, r[i + 1] - 9)), (bz = Math.max(bz, r[i + 1] + 9));
  if (ax >= bx) return undefined;
  const x0 = Math.floor(Math.max(ax, -R)), z0 = Math.floor(Math.max(az, -R)), cols = 4 * Math.ceil((Math.min(bx, R) - x0) / 8), rows = Math.ceil((Math.min(bz, R) - z0) / 2), w = 2 * cols, h = 2 * rows;
  const list = claims(laid, [x0, z0, x0 + w, z0 + h]), cells = new Map<number, number[]>(), full = new Uint8Array(w * h), some = new Uint8Array(w * h);
  /** Cells the claim comes within m of; `whole`: it takes all of the cell and that rim. */
  const each = (c: Claim, m: number, f: (k: number, whole: boolean) => void) => {
    if (c.sd) {
      const { sd } = c, reach = 0.71 + m;
      for (let j = 0; j < sd.h - 1; j++)
        for (let i = 0; i < sd.w - 1; i++) {
          const k = j * sd.w + i, d = (sd.sd[k] + sd.sd[k + 1] + sd.sd[k + sd.w] + sd.sd[k + sd.w + 1]) / 4;
          if (d > -reach) f((sd.z0 - z0 + j) * w + sd.x0 - x0 + i, d > reach);
        }
      return;
    }
    const q = c.quad!, zs = q.map((p) => p[1]);
    const sides = q.map(([px, pz], i) => {
      const n = q[(i + 1) % 4], l = Math.hypot(n[0] - px, n[1] - pz) || 1, nx = (pz - n[1]) / l, nz = (n[0] - px) / l;
      return { nx, nz, at: nx * (x0 + 0.5 - px) + nz * (z0 + 0.5 - pz), half: (0.5 + m) * (Math.abs(nx) + Math.abs(nz)) };
    });
    const xs = q.map((p) => p[0]), lo = Math.max(0, Math.floor(Math.min(...xs) - m - x0)), hi = Math.min(w - 1, Math.floor(Math.max(...xs) + m - x0));
    /** The row's cells whose middle is further than -k halves inside every side: k 1 touch it, k -1 lie in it. */
    const span = (j: number, k: number) => {
      let a = lo, b = hi;
      for (const { nx, nz, at, half } of sides) {
        const over = at + nz * j + k * half; // + nx * i >= 0
        if (Math.abs(nx) < 1e-9) { if (over < 0) return [1, 0]; }
        else if (nx > 0) a = Math.max(a, Math.ceil(-over / nx));
        else b = Math.min(b, Math.floor(-over / nx));
      }
      return [a, b];
    };
    for (let j = Math.max(0, Math.floor(Math.min(...zs) - m - z0)); j < Math.min(h, Math.max(...zs) + m - z0); j++) {
      const [a, b] = span(j, 1), [c, d] = span(j, -1);
      for (let i = a; i <= b; i++) f(j * w + i, i >= c && i <= d);
    }
  };
  const put = (k: number, n: number) => { const c = cells.get(k); if (!c) cells.set(k, [n]); else if (c.length < 15) c.push(n); };
  yield;
  for (const [n, c] of list.entries()) {
    if (n % 16 === 0) yield;
    const bit = c.flags & ROAD ? 2 : 1;
    each(c, bit === 2 ? ROAD_EDGE : EDGE, (k, whole) => {
      if (full[k] & bit) return;
      put(k, n), (some[k] |= bit);
      if (whole) full[k] |= bit;
    });
  }
  for (const [n, c] of list.entries()) {
    if (n % 32 === 0) yield;
    if (!(c.flags & ROAD)) each(c, RIM, (k) => void (some[k] & 1 || (put(k, n), (some[k] |= 1))));
  }
  const lists: number[] = [], found = new Map<string, number>(), cell = new Map<number, number>();
  const near = (v: number) => Math.round(Math.max(-1, Math.min(1, v / FAR)) * 32767) & 0xffff;
  let turn = 0;
  for (const [k, ns] of cells) {
    if (++turn % 4000 === 0) yield;
    if (ns.length === 1) { cell.set(k, (ns[0] << 4) | 1); continue; }
    const row = ns.flatMap((n) => {
      const { sd } = list[n];
      if (!sd) return [n, 0, 0, 0];
      const at = (z0 + Math.floor(k / w) - sd.z0) * sd.w + (k % w) + x0 - sd.x0, d = [0, 1, sd.w, sd.w + 1].map((o) => near(sd.sd[at + o]));
      return [n, (d[0] | (d[1] << 16)) >>> 0, (d[2] | (d[3] << 16)) >>> 0, 0];
    }), key = row.join();
    let at = found.get(key);
    if (at === undefined) found.set(key, (at = 4 * list.length + lists.length / 4)), lists.push(...row);
    cell.set(k, (at << 4) | ns.length);
  }
  yield;
  const high = rows + Math.ceil((4 * list.length + lists.length / 4) / cols), data = new Uint32Array(4 * cols * high), bits = new Float32Array(data.buffer), base = 4 * cols * rows;
  for (const [k, v] of cell) { const i = k % w, j = Math.floor(k / w); data[4 * ((j >> 1) * cols + (i >> 1)) + (i & 1) + 2 * (j & 1)] = v; }
  list.forEach((c, n) => (bits.set(c.nums, base + 16 * n), data.set([c.flags, c.c, c.lanes, c.run], base + 16 * n + 12)));
  data.set(lists, base + 16 * list.length);
  return { x0, z0, cols, rows, high, road: list.filter((c) => !(c.flags & ROAD)).length, data };
}
