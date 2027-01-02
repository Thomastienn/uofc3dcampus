// Where there is room for a small thing: the campus in half-metre cells (what stands there, how high the top of each building is), the ways,
// the doors and what has been put down. Pure; bake/details.ts fills it.
import type { Point } from "../../../../../schema/floorplan";
import { inside } from "../../../geometry.ts";
import { segDist, type Seg } from "../placing.ts";

/** The main campus, world metres: x0, x1, z0, z1. */
export const BOX = [-790, 945, -725, 725] as const;
export const onCampus = (x: number, z: number) => x > BOX[0] && x < BOX[1] && z > BOX[2] && z < BOX[3];
const CELL = 0.5, W = (BOX[1] - BOX[0]) / CELL, H = (BOX[3] - BOX[2]) / CELL;
const cellOf = (x: number, z: number) => (onCampus(x, z) ? Math.floor((z - BOX[2]) / CELL) * W + Math.floor((x - BOX[0]) / CELL) : -1);

/** Things by place, in squares of `size` m; `near` may give some from a little farther too. */
export class Near<T> {
  #by = new Map<string, T[]>();
  #size: number;
  constructor(size: number) { this.#size = size; }
  add(x0: number, x1: number, z0: number, z1: number, t: T) {
    const s = this.#size;
    for (let i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) for (let j = Math.floor(z0 / s); j <= Math.floor(z1 / s); j++) {
      const k = `${i},${j}`, l = this.#by.get(k);
      l ? l.push(t) : this.#by.set(k, [t]);
    }
  }
  near(x: number, z: number, r: number): Set<T> {
    const out = new Set<T>(), s = this.#size;
    for (let i = Math.floor((x - r) / s); i <= Math.floor((x + r) / s); i++) for (let j = Math.floor((z - r) / s); j <= Math.floor((z + r) / s); j++)
      for (const t of this.#by.get(`${i},${j}`) ?? []) out.add(t);
    return out;
  }
}

/** Triangles in world metres, nine numbers each; tile: the wall material of each that a small thing can hang on, 0 for glass and the rest; glass: 1 where it is. */
export interface Shells { tri: Float32Array; tile: Uint8Array; glass: Uint8Array }

const LOW = 0.25, HEAD = 2.2; // m over the ground: what is between stands in a walker's way
const ROOF = 3; // m over the ground a top must be to be a roof

/** What of the building and artwork models is at walking height, and the top of each. */
export function cells({ tri, glass }: Shells, ground: (x: number, z: number) => number) {
  const solid = new Uint8Array(W * H), top = new Float32Array(W * H).fill(-Infinity), flat = new Uint8Array(W * H);
  const rise = (x: number, y: number, z: number, isFlat: 0 | 1) => {
    const c = cellOf(x, z);
    if (c >= 0 && y > top[c] - 0.005) (flat[c] = y > top[c] + 0.005 ? isFlat : flat[c] & isFlat), (top[c] = Math.max(top[c], y));
  };
  for (let i = 0; i < tri.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = tri.subarray(i, i + 9);
    if (!onCampus(ax, az) && !onCampus(bx, bz)) continue;
    const g = [ground(ax, az), ground(bx, bz), ground(cx, cz)], hi = Math.max(ay, by, cy), lo = Math.min(ay, by, cy);
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const long = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(bx - cx, by - cy, bz - cz));
    if (hi - Math.min(...g) > LOW && lo - Math.max(...g) < HEAD) {
      const n = Math.ceil(long / 0.4);
      for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) {
        const u = p / n, v = q / n, x = ax + u * ux + v * vx, z = az + u * uz + v * vz, c = cellOf(x, z);
        if (c < 0 || solid[c]) continue;
        const h = ay + u * uy + v * vy - ground(x, z);
        if (h > LOW && h < HEAD) solid[c] = 1;
      }
    }
    if (hi - Math.min(...g) < ROOF) continue;
    const ny = uz * vx - ux * vz, len = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx), isFlat = ny > 0.999 * len && !glass[i / 9] ? 1 : 0;
    if (Math.abs(ny) > 0.02 * len) {
      const d = ux * vz - uz * vx, r = (v: number, o: number, e: number) => (Math.floor((v - o) / CELL) + e + 0.5) * CELL + o;
      for (let x = r(Math.min(ax, bx, cx), BOX[0], 0); x <= Math.max(ax, bx, cx); x += CELL) for (let z = r(Math.min(az, bz, cz), BOX[2], 0); z <= Math.max(az, bz, cz); z += CELL) {
        const u = ((x - ax) * vz - (z - az) * vx) / d, v = (ux * (z - az) - uz * (x - ax)) / d;
        if (u >= 0 && v >= 0 && u + v <= 1) rise(x, ay + u * uy + v * vy, z, isFlat);
      }
    }
    if (!isFlat) for (const [x, y, z, ex, ey, ez] of [[ax, ay, az, ux, uy, uz], [ax, ay, az, vx, vy, vz], [bx, by, bz, vx - ux, vy - uy, vz - uz]]) {
      const n = Math.ceil(Math.hypot(ex, ez) / 0.25) || 1;
      for (let k = 0; k <= n; k++) rise(x + (ex * k) / n, y + (ey * k) / n, z + (ez * k) / n, 0);
    }
  }
  return { solid, top, flat };
}

export interface Door { at: Point; /** Of the wall it is in, looking out; none when no wall was found near it. */ n?: Point; main?: boolean }
export interface Ground {
  /** World height of the bare land. */
  y: (x: number, z: number) => number;
  /** m over it of the map's topmost fill. */
  surface: (x: number, z: number) => number;
  /** Roads and rails; paths. */
  roads: Seg[]; paths: Seg[];
  doors: Door[];
  /** What already stands: x, z and how far it reaches (m). */
  things: [number, number, number][];
  built: (x: number, z: number) => boolean;
  /** Areas nothing may stand in: closed ones. */
  shut: Point[][];
}
const DOORWAY = 2.3; // m from a door kept free

export type Space = ReturnType<typeof space>;
/** All that, with what is put down on the way: `put` takes the room of a thing. */
export function space(g: Ground, { solid, top, flat }: ReturnType<typeof cells>) {
  const ways = (segs: Seg[]) => {
    const by = new Near<Seg>(12);
    for (const s of segs) { const [[ax, az], [bx, bz], h] = s; by.add(Math.min(ax, bx) - h, Math.max(ax, bx) + h, Math.min(az, bz) - h, Math.max(az, bz) + h, s); }
    /** m to the nearest edge (under 0: on it), `far` when there is none within that. */
    return (x: number, z: number, far = 12) => { let d = far; for (const s of by.near(x, z, far)) d = Math.min(d, segDist([x, z], s) - s[2]); return d; };
  };
  const road = ways(g.roads), path = ways(g.paths);
  const discs = new Near<[number, number, number]>(4), doors = new Near<Door>(8);
  const put = (x: number, z: number, r: number) => discs.add(x - r, x + r, z - r, z + r, [x, z, r]);
  for (const [x, z, r] of g.things) put(x, z, r);
  for (const d of g.doors) doors.add(d.at[0], d.at[0], d.at[1], d.at[1], d);
  const taken = (x: number, z: number, r: number) => { for (const [a, b, q] of discs.near(x, z, r)) if (Math.hypot(a - x, b - z) < q + r) return true; return false; };
  const door = (x: number, z: number, far = 8) => { let d = far; for (const { at } of doors.near(x, z, far)) d = Math.min(d, Math.hypot(at[0] - x, at[1] - z)); return d; };
  const round = (x: number, z: number, r: number, ok: (cell: number) => boolean) => {
    for (let a = -r; a <= r + 1e-6; a += CELL) for (let b = -r; b <= r + 1e-6; b += CELL) { const c = cellOf(x + a, z + b); if (c < 0 || !ok(c)) return false; }
    return true;
  };
  return { ...g, road, path, put, taken, door,
    /** Open ground a thing r m round fits on: off the roads, out of doorways, buildings, closed areas and other things. */
    free: (x: number, z: number, r: number) => road(x, z) > r + 0.2 && door(x, z) > DOORWAY + r && !taken(x, z, r) && !g.built(x, z)
      && !g.shut.some((s) => inside([x, z], s)) && round(x, z, Math.max(r, CELL), (c) => !solid[c]),
    /** World height of a building's top there, undefined where there is none. */
    roof: (x: number, z: number) => { const c = cellOf(x, z); return c >= 0 && top[c] - g.y(x, z) > ROOF ? top[c] : undefined; },
    /** Flat roof for r m round: no edge, equipment or glass. */
    level: (x: number, z: number, r: number) => { const at = cellOf(x, z); return at >= 0 && top[at] - g.y(x, z) > ROOF && !taken(x, z, r) && round(x, z, r, (c) => !!flat[c] && Math.abs(top[c] - top[at]) < 0.06); } };
}
