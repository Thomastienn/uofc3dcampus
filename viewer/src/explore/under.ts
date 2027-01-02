// Where one can walk under a building: an arcade, a passage, the ground under a bridge or a porch. The outdoor map (collision.ts) knows
// roofs alone, so this ground is worked out from the models beforehand (bake/under.ts) and opened in it. Pure.
import { readBin } from "../bin.ts";
import { STEP as STEP_UP } from "./stairs/ground.ts";
import type { Door } from "./doors";

type P3 = [number, number, number];
/** A model as it stands on the map: nine world coordinates per triangle. */
export type Model = ArrayLike<number>;

const CELL = 0.125; // m
const KNEE = 0.45, HEAD = 1.9; // m over the ground: what reaches between them stops a walker, what is higher is a ceiling
const EDGE = 1; // m round a building that is looked at with it
const COVERED = 1, WALL = 2, OPEN = 4;

/** The cells whose middle lies in a triangle, x and z in cells. */
function each([ax, az]: number[], [bx, bz]: number[], [cx, cz]: number[], w: number, h: number, f: (k: number, x: number, z: number) => void) {
  const last = Math.min(h - 1, Math.floor(Math.max(az, bz, cz) - 0.5));
  for (let j = Math.max(0, Math.ceil(Math.min(az, bz, cz) - 0.5)); j <= last; j++) {
    const z = j + 0.5;
    let l = Infinity, r = -Infinity;
    for (const [px, pz, qx, qz] of [[ax, az, bx, bz], [bx, bz, cx, cz], [cx, cz, ax, az]]) if (pz > z !== qz > z) {
      const x = px + (z - pz) / (qz - pz) * (qx - px);
      l = Math.min(l, x), r = Math.max(r, x);
    }
    for (let i = Math.max(0, Math.ceil(l - 0.5)); i <= Math.min(w - 1, r - 0.5); i++) f(j * w + i, i + 0.5, z);
  }
}

/** What is left of a polygon where f >= 0. */
function clip(poly: number[][], f: (p: number[]) => number) {
  return poly.flatMap((a, k) => {
    const b = poly[(k + 1) % poly.length], p = f(a), q = f(b), s = p / (p - q);
    return [...p >= 0 ? [a] : [], ...p >= 0 !== q >= 0 ? [a.map((v, i) => v + s * (b[i] - v))] : []];
  });
}

/** The free ground under each model, as a test of world x, z. It has a ceiling over it, not the bare back of a roof (a model is hollow, and some
 *  of their walls stop short of the ground), nothing between knee and head, and one gets there from outside. */
export function under(models: Model[], ground: (x: number, z: number) => number) {
  const boxes = models.map((m) => {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < m.length; i += 3) b[0] = Math.min(b[0], m[i]), b[1] = Math.min(b[1], m[i + 2]), b[2] = Math.max(b[2], m[i]), b[3] = Math.max(b[3], m[i + 2]);
    return b;
  });
  const found = boxes.map(([x0, z0, x1, z1]) => {
    const l = x0 - EDGE, t = z0 - EDGE, w = Math.ceil((x1 + EDGE - l) / CELL), h = Math.ceil((z1 + EDGE - t) / CELL);
    const cells = new Uint8Array(w * h), low = new Float32Array(w * h).fill(Infinity), ceiling = new Uint8Array(w * h);
    models.forEach((m, n) => {
      const b = boxes[n];
      if (b[0] > x1 + EDGE || b[2] < x0 - EDGE || b[1] > z1 + EDGE || b[3] < z0 - EDGE) return;
      for (let i = 0; i < m.length; i += 9) {
        const [a, b, c] = [0, 3, 6].map((k): P3 => { const x = m[i + k], z = m[i + k + 2]; return [(x - l) / CELL, (z - t) / CELL, m[i + k + 1] - ground(x, z)]; });
        const flat = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), down = flat > 0; // seen from below, its corners run the other way round
        const steep = Math.hypot((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / CELL > 3 * Math.abs(flat); // a wall over one's head is no ceiling, nor the lack of one
        each(a, b, c, w, h, (k, x, z) => {
          cells[k] |= COVERED;
          if (steep) return;
          const u = ((x - a[0]) * (c[1] - a[1]) - (z - a[1]) * (c[0] - a[0])) / flat, v = ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / flat, y = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
          if (y < HEAD || y > low[k] + 0.02 || y > low[k] - 0.02 && !down) return; // where both lie in one place, the ceiling
          low[k] = y;
          ceiling[k] = +down;
        });
        if (Math.max(a[2], b[2], c[2]) < KNEE || Math.min(a[2], b[2], c[2]) > HEAD) continue;
        const part = clip(clip([a, b, c], (p) => p[2] - KNEE), (p) => HEAD - p[2]);
        for (let k = 2; k < part.length; k++) each(part[0], part[k - 1], part[k], w, h, (at) => { cells[at] |= WALL; });
        part.forEach((p, k) => { // upright, it has no middle to hit
          const q = part[(k + 1) % part.length], steps = Math.ceil(2 * Math.hypot(q[0] - p[0], q[1] - p[1])) || 1;
          for (let s = 0; s <= steps; s++) cells[Math.floor(p[1] + (q[1] - p[1]) * s / steps) * w + Math.floor(p[0] + (q[0] - p[0]) * s / steps)] |= WALL;
        });
      }
    });
    const next: number[] = [], reach = (k: number) => { if (!cells[k] || cells[k] === COVERED && ceiling[k]) cells[k] |= OPEN, next.push(k); };
    for (let i = 0; i < w; i++) reach(i), reach((h - 1) * w + i);
    for (let j = 1; j < h - 1; j++) reach(j * w), reach(j * w + w - 1);
    for (let k = next.pop(); k != null; k = next.pop()) {
      if (k % w) reach(k - 1);
      if ((k + 1) % w) reach(k + 1);
      if (k >= w) reach(k - w);
      if (k < (h - 1) * w) reach(k + w);
    }
    return { l, t, w, h, cells };
  });
  return (x: number, z: number) => found.some(({ l, t, w, h, cells }) => {
    const i = Math.floor((x - l) / CELL), j = Math.floor((z - t) / CELL);
    return i >= 0 && j >= 0 && i < w && j < h && cells[j * w + i] === (COVERED | OPEN);
  });
}

const STEP = 0.25, START = 2, DEEP = 4; // m: cells, how far in from a door the floor behind it is looked for, and how far it goes
/** What one gets into through the outside doors, where `indoors` holds: some models stand open there. Shut, one walks against the door and it leads in.
 *  Only the first metres: the same floor can go on as open ground, under a building on columns. */
export function behind(doors: Pick<Door, "at" | "out">[], indoors: (x: number, z: number) => boolean) {
  const cell = (v: number) => Math.floor(v / STEP), key = (i: number, j: number) => `${i},${j}`, all = new Set<string>();
  for (const { at, out } of doors) {
    const seen = new Set<string>(), next: [number, number][] = [];
    for (let k = STEP; k <= START; k += STEP) next.push([cell(at.x - k * out.x), cell(at.z - k * out.z)]);
    for (let c = next.pop(); c; c = next.pop()) {
      const [i, j] = c, x = (i + 0.5) * STEP, z = (j + 0.5) * STEP;
      if (seen.has(key(i, j)) || Math.hypot(x - at.x, z - at.z) > DEEP || !indoors(x, z)) continue;
      seen.add(key(i, j)), all.add(key(i, j));
      next.push([i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]);
    }
  }
  return (x: number, z: number) => all.has(key(cell(x), cell(z)));
}

const LOW = 1.05; // m: a jump (motion.ts) and a step up (stairs/ground.ts). What is higher stays a wall, which keeps the eyes off it
/** How high a cell of collision.ts stands, metres, from `top` (low) at 16 spots of it, null where there is nothing. A strip along its edge that one could step onto is
 *  the ground beside it, a higher one is a thin wall and fills the cell. */
export function cellTop(top: (x: number, z: number) => number | null, x: number, z: number, size: number) {
  const at = Array.from({ length: 16 }, (_, k) => top(x + (k % 4 + 0.5) / 4 * size, z + ((k >> 2) + 0.5) / 4 * size)).filter((h) => h != null), most = Math.max(0, ...at);
  return at.length < 8 && most <= STEP_UP ? 0 : most;
}
/** How high the models stand above the ground at x, z where that is LOW at most, with nothing over it: a step, a terrace, a planter. Null anywhere else. */
export function low(models: Model[], ground: (x: number, z: number) => number) {
  const tops = models.map((m) => {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < m.length; i += 3) b[0] = Math.min(b[0], m[i]), b[1] = Math.min(b[1], m[i + 2]), b[2] = Math.max(b[2], m[i]), b[3] = Math.max(b[3], m[i + 2]);
    const [l, t] = b, w = Math.ceil((b[2] - l) / CELL), h = Math.ceil((b[3] - t) / CELL), top = new Float32Array(w * h).fill(-Infinity);
    for (let i = 0; i < m.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((k): P3 => [(m[i + k] - l) / CELL, (m[i + k + 2] - t) / CELL, m[i + k + 1]]);
      const flat = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      each(a, b, c, w, h, (k, x, z) => {
        const u = ((x - a[0]) * (c[1] - a[1]) - (z - a[1]) * (c[0] - a[0])) / flat, v = ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / flat;
        top[k] = Math.max(top[k], a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
      });
    }
    return { l, t, w, h, top };
  });
  return (x: number, z: number) => {
    let y = -Infinity;
    for (const { l, t, w, h, top } of tops) {
      const i = Math.floor((x - l) / CELL), j = Math.floor((z - t) / CELL);
      if (i >= 0 && j >= 0 && i < w && j < h) y = Math.max(y, top[j * w + i]);
    }
    return y > -Infinity && y - ground(x, z) <= LOW ? Math.max(0, y - ground(x, z)) : null;
  };
}

/** Pairs for collision.ts `uncover`: a cell of its map, and the spots of it that are free, a bit each. */
export async function readUnder() {
  const { buf, body } = await readBin("/bin/under.bin");
  return new Uint32Array(buf, body);
}
/** Triples for collision.ts `lower`: a cell of its map, its spots that are low, a bit each, and how high it stands, cm. */
export async function readLow() {
  const { buf, body } = await readBin("/bin/low.bin");
  return new Uint32Array(buf, body);
}
