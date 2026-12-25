// One building's construction site as plain geometry, from the shape of its own model seen from above: the bare earth round it, the
// fence, and a frame of floors and columns that fills the model from the inside. Pure. An animation's stand-in, not how it was built.
import { under } from "../modes/territory.ts";

/** Metres of one square of the model seen from above, and between two floors of the frame. */
export const CELL = 2.5, STOREY = 4;
/** Squares the earth reaches past the walls; of them the outermost holds the fence. */
const ROUND = 3;
/** A floor's thickness, how far a column stands from the next (squares), its half width; the fence's height, m. */
const SLAB = 0.7, BAY = 3, COLUMN = 0.5, FENCE = 2.4;
const EARTH = [0.33, 0.21, 0.11], PIT = [0.19, 0.115, 0.06], FENCED = [0.7, 0.68, 0.64], TOP = [0.33, 0.31, 0.28], SIDE = [0.2, 0.185, 0.165];

/** The way most of the walls run, radians in 0..90 degrees: the longest total length wins. */
export function heading(tris: number[]): number {
  const by = new Float64Array(90);
  for (let i = 0; i < tris.length; i += 9) for (const [a, b] of [[0, 2], [2, 4], [4, 0]]) {
    const dx = tris[i + b] - tris[i + a], dz = tris[i + b + 1] - tris[i + a + 1], l = Math.hypot(dx, dz);
    if (l > 1) by[Math.round((Math.atan2(dz, dx) * 180) / Math.PI + 180) % 90] += l;
  }
  return (by.indexOf(Math.max(...by)) * Math.PI) / 180;
}

/** The model from above, turned back by `turn` so that its walls run along the squares: the height of its roof over each square
 *  (-Infinity: none), from the corner x, z on; `inside`: squares not at its edge. */
export interface Shape { turn: number; x: number; z: number; w: number; h: number; top: Float32Array; inside: Uint8Array; low: number; high: number }
/** Triangles of 9 numbers: x, z of the three corners, then their heights. */
export function shape(world: number[], ground: number): Shape | null {
  const turn = heading(world), c = Math.cos(turn), s = Math.sin(turn);
  const tris = world.map((v, i) => { const k = i % 9; return k > 5 ? v : k % 2 ? c * v - s * world[i - 1] : c * v + s * world[i + 1]; });
  let [x0, z0, x1, z1, high] = [Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  const kept: number[] = [];
  for (let i = 0; i < tris.length; i += 9) {
    const y = Math.max(tris[i + 6], tris[i + 7], tris[i + 8]);
    if (y < ground + 2.5) continue; // steps, terraces, footings: no roof
    kept.push(i);
    high = Math.max(high, y);
    for (let k = 0; k < 6; k += 2) (x0 = Math.min(x0, tris[i + k])), (x1 = Math.max(x1, tris[i + k])), (z0 = Math.min(z0, tris[i + k + 1])), (z1 = Math.max(z1, tris[i + k + 1]));
  }
  if (!kept.length) return null;
  const x = x0 - (ROUND + 1) * CELL, z = z0 - (ROUND + 1) * CELL, w = Math.ceil((x1 - x) / CELL) + ROUND + 1, h = Math.ceil((z1 - z) / CELL) + ROUND + 1;
  const top = new Float32Array(w * h).fill(-Infinity);
  // shortcut: a triangle counts at its highest corner; per square once a pitched roof shows its frame
  for (const i of kept) {
    const y = Math.max(tris[i + 6], tris[i + 7], tris[i + 8]), at = (k: number) => (tris[i + k] - (k % 2 ? z : x)) / CELL;
    under(w, h, (c) => void (top[c] = Math.max(top[c], y)), at(0), at(1), at(2), at(3), at(4), at(5));
  }
  const inside = new Uint8Array(w * h);
  for (let i = w + 1; i < w * h - w - 1; i++) inside[i] = +[i, i - 1, i + 1, i - w, i + w].every((c) => top[c] > -Infinity);
  return { turn, x, z, w, h, top, inside, low: ground, high };
}

/** Positions and colours, three numbers a corner each, and an index; `steps`: how much of the index is drawn after each step. */
export interface Solid { pos: number[]; col: number[]; index: number[]; steps: number[] }
const solid = (): Solid => ({ pos: [], col: [], index: [], steps: [] });
function quad(s: Solid, c: number[], ...p: number[]) {
  const n = s.pos.length / 3;
  s.pos.push(...p);
  for (let i = 0; i < 4; i++) s.col.push(...c);
  s.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
}
const wall = (s: Solid, c: number[], ax: number, az: number, bx: number, bz: number, ay: number, by: number, up: number) => quad(s, c, ax, ay, az, bx, by, bz, bx, by + up, bz, ax, ay + up, az);

/** The frame, floor by floor from the ground: `steps[k]` ends the k-th storey, its columns and the floor over them. */
export function frame({ x, z, w, h, top, inside, low, high }: Shape): Solid {
  const s = solid();
  const first = Math.min(STOREY, (high - low) * 0.6);
  for (let y = low + first; y < high - 1; y += STOREY) {
    const on = (i: number) => !!inside[i] && top[i] > y + 1, under = s.steps.length ? STOREY : first;
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const i = r * w + c, X = x + c * CELL, Z = z + r * CELL;
      if (!on(i)) continue;
      if (!on(i - 1)) { // a strip from here to the row's next gap
        let e = c;
        while (on(r * w + e)) e++;
        quad(s, TOP, X, y, Z, X, y, Z + CELL, x + e * CELL, y, Z + CELL, x + e * CELL, y, Z);
        wall(s, SIDE, X, Z, X, Z + CELL, y - SLAB, y - SLAB, SLAB);
        wall(s, SIDE, x + e * CELL, Z, x + e * CELL, Z + CELL, y - SLAB, y - SLAB, SLAB);
      }
      for (const d of [-1, 1]) if (!on(i + d * w)) wall(s, SIDE, X, Z + (d > 0 ? CELL : 0), X + CELL, Z + (d > 0 ? CELL : 0), y - SLAB, y - SLAB, SLAB);
      const edge = !on(i - 1) || !on(i + 1) || !on(i - w) || !on(i + w);
      if (r % BAY || c % BAY ? !(edge && (r + c) % BAY === 0) : false) continue;
      const mx = X + CELL / 2, mz = Z + CELL / 2, b = y - under;
      for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) wall(s, SIDE, mx + ax * COLUMN, mz + az * COLUMN, mx + bx * COLUMN, mz + bz * COLUMN, b, b, under - SLAB);
    }
    s.steps.push(s.index.length);
  }
  return s;
}

/** The earth and the fence round it, on the ground `y` (of a turned x, z), nearest the gate (`from`) first, so that it can be dug bit by bit. */
export function earth({ x, z, w, h, top }: Shape, y: (x: number, z: number) => number, from: [number, number]): Solid {
  const s = solid(), near = new Uint8Array(w * h);
  for (let i = 0; i < near.length; i++) if (top[i] > -Infinity)
    for (let dr = -ROUND; dr <= ROUND; dr++) for (let dc = -ROUND; dc <= ROUND; dc++) if (dr * dr + dc * dc <= ROUND * ROUND + 1) near[i + dr * w + dc] = 1;
  const order = [...near.keys()].filter((i) => near[i]).map((i) => [i, Math.hypot(x + (i % w) * CELL - from[0], z + Math.floor(i / w) * CELL - from[1])]).sort((a, b) => a[1] - b[1]);
  for (const [i] of order) {
    const X = x + (i % w) * CELL, Z = z + Math.floor(i / w) * CELL, X1 = X + CELL, Z1 = Z + CELL;
    quad(s, top[i] > -Infinity ? PIT : EARTH, X, y(X, Z), Z, X, y(X, Z1), Z1, X1, y(X1, Z1), Z1, X1, y(X1, Z), Z);
    for (const [d, ax, az, bx, bz] of [[-1, X, Z, X, Z1], [1, X1, Z, X1, Z1], [-w, X, Z, X1, Z], [w, X, Z1, X1, Z1]]) if (!near[i + d]) wall(s, FENCED, ax, az, bx, bz, y(ax, az), y(bx, bz), FENCE);
    s.steps.push(s.index.length);
  }
  return s;
}
