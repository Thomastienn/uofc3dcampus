// Outdoor movement and camera clearance share one overhead map, built once when the player enters.
import { fill, grid } from "../campus/modes/territory.ts";
import type { Built } from "../campus/scene";
import { exteriorKind } from "../ui/settings/models.ts";
import { STEP } from "./stairs/ground.ts";

type Triangles = (visit: (code: string, ax: number, az: number, bx: number, bz: number, cx: number, cz: number) => void) => void;
type Building = { id: string; entry: Pick<Built["entry"], "center" | "size" | "status"> };
export type CollisionWorld = ReturnType<typeof collisions>;

// Main campus including the west and north research buildings. Half-metre cells take 12 MiB.
const x0 = -1100, z0 = -900, step = 0.5;
const width = 1800, depth = 1750;
export const onCampus = (x: number, z: number) => x >= x0 && x < x0 + width && z >= z0 && z < z0 + depth;
const BODY = 0.52, CAMERA = 0.22;
/** Eight spots of a cell looked at, one in each row and each column of an 8 by 8 board: how far along each row. And the share of them set in each byte. */
const SPOTS = [1, 5, 3, 7, 0, 4, 2, 6].map((x) => (x + 0.5) / 8);
const SHARE = Float32Array.from({ length: 256 }, (_, b) => SPOTS.filter((_, k) => b >> k & 1).length / 8);
/** Ways out of a disc looked along, the four of the map among them. */
const ROUND = Array.from({ length: 24 }, (_, k) => [Math.round(1e9 * Math.cos(k * Math.PI / 12)) / 1e9, Math.round(1e9 * Math.sin(k * Math.PI / 12)) / 1e9]);

/** Project roofs onto the ground. Keep the paths under skybridges and through the public art open; those under a building's own roofs come with `uncover`. */
export function collisions(triangles: Triangles, buildings: Iterable<Building> = []) {
  const g = grid(width / step, depth / step), { w, h, cells } = g;
  const cover = new Uint8Array(w * h); // a bit for each of a cell's spots with a building on it
  /** Mark what lies under a triangle (grid units): the cells by their middle, and each row of spots from edge to edge. */
  function mark(code: number, ax: number, ay: number, bx: number, by: number, cx: number, cy: number) {
    fill(g, code, ax, ay, bx, by, cx, cy);
    const last = Math.min(8 * h - 1, Math.floor(8 * Math.max(ay, by, cy) - 0.5));
    for (let row = Math.max(0, Math.ceil(8 * Math.min(ay, by, cy) - 0.5)); row <= last; row++) {
      const y = (row + 0.5) / 8, bit = row & 7, from = (row >> 3) * w, off = SPOTS[bit];
      let l = Infinity, r = -Infinity;
      if (ay > y !== by > y) { const x = ax + (y - ay) / (by - ay) * (bx - ax); l = Math.min(l, x), r = Math.max(r, x); }
      if (by > y !== cy > y) { const x = bx + (y - by) / (cy - by) * (cx - bx); l = Math.min(l, x), r = Math.max(r, x); }
      if (cy > y !== ay > y) { const x = cx + (y - cy) / (ay - cy) * (ax - cx); l = Math.min(l, x), r = Math.max(r, x); }
      for (let i = Math.max(0, Math.ceil(l - off - 1e-6)), end = Math.min(w - 1, Math.floor(r - off + 1e-6)); i <= end; i++) cover[from + i] |= 1 << bit;
    }
  }
  const codes = [""], ids = new Map<string, number>();
  const id = (code: string) => ids.get(code) ?? ids.set(code, codes.push(code) - 1).get(code)!;
  const ix = (x: number) => (x - x0) / step, iz = (z: number) => (z - z0) / step;
  triangles((code, ax, az, bx, bz, cx, cz) => {
    if (exteriorKind(code) !== "buildings") return;
    mark(id(code), ix(ax), iz(az), ix(bx), iz(bz), ix(cx), iz(cz));
  });
  // A missing exterior still has its floors. Fall back to the layout box as in floorWatch.ts.
  for (const { id: code, entry } of buildings) {
    if (ids.has(code) || entry.status !== "placed") continue;
    const [x, z] = entry.center, [a, b] = entry.size;
    const l = ix(x - a / 2), r = ix(x + a / 2), t = iz(z - b / 2), u = iz(z + b / 2);
    mark(id(code), l, t, r, t, r, u);
    mark(id(code), l, t, l, u, r, u);
  }

  /** How much of the ground at x, z is built on, 0 to 1, evened out over a cell and its neighbours: half of it is a building's edge.
   * The bare cells would make steps of any wall that is not square to the map, and catch whoever walks along it. */
  function built(x: number, z: number) {
    const a = ix(x), b = iz(z), i = Math.floor(a), j = Math.floor(b), u = a - i - 0.5, v = b - j - 0.5;
    if (i < 1 || j < 1 || i + 1 >= w || j + 1 >= h) return 1; // the edge of the map is a wall
    let sum = 0;
    for (let n = -1; n < 2; n++) {
      const k = (j + n) * w + i, by = n ? (0.5 + n * v) ** 2 / 2 : 0.75 - v * v;
      sum += by * ((0.5 - u) ** 2 / 2 * SHARE[cover[k - 1]] + (0.75 - u * u) * SHARE[cover[k]] + (0.5 + u) ** 2 / 2 * SHARE[cover[k + 1]]);
    }
    return sum;
  }
  /** Shortest vector out of the buildings for a disc of radius r, or null when it touches none. */
  function contact(x: number, z: number, r: number) {
    let near = false;
    for (let j = Math.floor(iz(z - r) - 1); j <= iz(z + r) + 1 && !near; j++)
      for (let i = Math.floor(ix(x - r) - 1); i <= ix(x + r) + 1; i++) if (i < 0 || i >= w || j < 0 || j >= h || cover[j * w + i]) { near = true; break; }
    if (!near) return null;
    if (built(x, z) >= 0.5) return { x: 0, z: 0 };
    let best = 0, nx = 0, nz = 0;
    for (const [ux, uz] of ROUND) {
      if (built(x + r * ux, z + r * uz) < 0.5) continue;
      let free = 0, solid = r;
      for (let k = 0; k < 7; k++) {
        const m = (free + solid) / 2;
        if (built(x + m * ux, z + m * uz) < 0.5) free = m;
        else solid = m;
      }
      if (r - free > best) best = r - free, nx = ux, nz = uz;
    }
    return best ? { x: -nx * (best + 1e-6), z: -nz * (best + 1e-6) } : null;
  }

  const clear = (x: number, z: number, r = BODY) => !contact(x, z, Math.max(1e-6, r));

  /** Displacement in metres. Small steps cannot cross a wall, even on a long frame. Resolve repeated
   *  contact at a corner before committing, so the next move always starts outside the buildings. */
  function move(x: number, z: number, dx: number, dz: number) {
    const n = Math.ceil(Math.hypot(dx, dz) / (BODY / 2));
    if (n && !clear(x, z, BODY / 2)) return { x: x + dx, z: z + dz }; // set down in a wall or a gap too tight: walk out of it
    for (let i = 0; i < n; i++) {
      let a = x + dx / n, b = z + dz / n;
      for (let k = 0; k < 4; k++) {
        const push = contact(a, b, BODY);
        if (!push) { x = a; z = b; break; }
        a += push.x;
        b += push.z;
      }
    }
    return { x, z };
  }

  /** Clear fraction of the offset to the camera, checking the whole arm, even if its far end is clear. */
  function boom(x: number, z: number, dx: number, dz: number) {
    const n = Math.ceil(Math.hypot(dx, dz) / CAMERA);
    for (let i = 1; i <= n; i++) {
      if (clear(x + dx * i / n, z + dz * i / n, CAMERA)) continue;
      let lo = (i - 1) / n, hi = i / n;
      for (let k = 0; k < 5; k++) {
        const m = (lo + hi) / 2;
        if (clear(x + dx * m, z + dz * m, CAMERA)) lo = m;
        else hi = m;
      }
      return lo;
    }
    return 1;
  }

  /** Open a way through the roofs, e.g. under a canopy to its door. */
  function open(x: number, z: number, dx: number, dz: number) {
    const n = Math.ceil(Math.hypot(dx, dz) / step), r = 2 * BODY;
    for (let k = 0; k <= n; k++) {
      const a = x + dx * k / n, b = z + dz * k / n;
      for (let j = Math.floor(iz(b - r)); j <= iz(b + r); j++)
        for (let i = Math.floor(ix(a - r)); i <= ix(a + r); i++) if (i >= 0 && i < w && j >= 0 && j < h) cells[j * w + i] = cover[j * w + i] = 0;
    }
  }

  /** The spots under a roof that `free` says are open ground (under.ts), as pairs of a cell and its spots, a bit each. */
  function covered(free: (x: number, z: number) => boolean) {
    const pairs: number[] = [];
    cover.forEach((spots, k) => {
      const bits = SPOTS.reduce((all, off, b) => all | (spots >> b & 1 && free(x0 + (k % w + off) * step, z0 + (Math.floor(k / w) + (b + 0.5) / 8) * step) ? 1 << b : 0), 0);
      if (bits) pairs.push(k, bits);
    });
    return pairs;
  }
  /** Let the walker onto them. The map of the buildings (`grid`) keeps their roofs. */
  function uncover(pairs: ArrayLike<number>) {
    for (let i = 0; i < pairs.length; i += 2) cover[pairs[i]] &= ~pairs[i + 1];
  }

  const tops = new Map<number, number>();
  /** Let the walker onto the parts of buildings too low to be walls (under.ts `readLow`): a cell, its spots, and how high it stands, cm. */
  function lower(list: ArrayLike<number>) {
    for (let i = 0; i < list.length; i += 3) {
      cover[list[i]] &= ~list[i + 1];
      if (list[i + 2]) tops.set(list[i], list[i + 2] / 100);
    }
  }
  /** How high above the ground one stands at x, z: 0 but on a terrace, a plinth, a low wall. */
  const top = (x: number, z: number) => tops.get(Math.floor(iz(z)) * w + Math.floor(ix(x))) ?? 0;
  /** The same for a walker with feet at y (motion.ts Terrain): null where it is too high to step up to. Down one goes from any height. */
  function ground(x: number, z: number, y: number) {
    const h = top(x, z);
    return h - y > STEP ? null : h;
  }

  return { grid: { ...g, x0, z0, step, codes }, clear, move, boom, open, covered, uncover, lower, top, ground, walled: true };
}
