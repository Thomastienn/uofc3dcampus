// Where direct sun reaches the ground: a grid of heights (the land, then roofs and tree crowns standing on it), swept once along the
// sun's direction. Pure (no DOM): layer.ts fills the grid from the scene and paints the result.

/** Heights in whole cm over a w x h grid of `cell` metres. land: the bare ground, where the light is wanted; roofs: with the buildings
 *  on it; tops: with the tree crowns as well. What stands on a cell counts as solid down to the ground. */
export interface Field { w: number; h: number; cell: number; land: Int16Array; roofs: Int16Array; tops: Int16Array }
/** Unit vector to the sun, x east (along a row), y up, z south (down the rows), as life/clock.ts sunAt gives it. */
export interface Sun { x: number; y: number; z: number }

/** The land's heights are asked for each this many cells and drawn straight between: a hillside has no finer shape that throws shade. */
const COARSE = 4;
/** cm a shadow must stand over the ground to count: the ground's own unevenness between two cells is not a shadow. */
const BIAS = 15;
/** No shadow: far under any ground, and still a 32-bit number after a line's worth of drops. */
const NONE = -1e8;

/** The land alone: y gives its height (m) at grid units from the corner. */
export function field(w: number, h: number, cell: number, y: (gx: number, gz: number) => number): Field {
  const nw = Math.ceil(w / COARSE) + 1, nh = Math.ceil(h / COARSE) + 1, n = new Float32Array(nw * nh), land = new Int16Array(w * h);
  for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) n[j * nw + i] = 100 * y(i * COARSE, j * COARSE);
  for (let z = 0; z < h; z++) {
    const v = (z + 0.5) / COARSE, j = Math.floor(v), fv = v - j;
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / COARSE, i = Math.floor(u), fu = u - i, k = j * nw + i;
      land[z * w + x] = Math.round((n[k] * (1 - fu) + n[k + 1] * fu) * (1 - fv) + (n[k + nw] * (1 - fu) + n[k + nw + 1] * fu) * fv);
    }
  }
  return { w, h, cell, land, roofs: land.slice(), tops: land.slice() };
}

/** Raise the roofs to a triangle: corners x, z in grid units, y in metres. A wall, seen from above, has no area and is left to its roof. */
export function raise({ w, h, roofs }: Field, ax: number, az: number, bx: number, bz: number, cx: number, cz: number, ay: number, by: number, cy: number) {
  const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  if (Math.abs(area) < 1e-9) return;
  const x1 = Math.min(w - 1, Math.max(ax, bx, cx)), z1 = Math.min(h - 1, Math.max(az, bz, cz)), x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
  for (let z = Math.max(0, Math.floor(Math.min(az, bz, cz))); z <= z1; z++)
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, pz = z + 0.5;
      const a = ((bx - px) * (cz - pz) - (bz - pz) * (cx - px)) / area, b = ((cx - px) * (az - pz) - (cz - pz) * (ax - px)) / area, c = 1 - a - b;
      if (a < 0 || b < 0 || c < 0) continue;
      const y = Math.round(100 * (a * ay + b * by + c * cy)), i = z * w + x;
      if (y > roofs[i]) roofs[i] = y;
    }
}

/** Raise the tops to a tree at x, z (grid units), `tall` and `r` in metres: a cone, or the round crown of a broadleaf. */
export function crown({ w, h, cell, land, tops }: Field, x: number, z: number, tall: number, r: number, cone: boolean) {
  const g = r / cell, foot = land[Math.floor(z) * w + Math.floor(x)];
  if (foot === undefined) return;
  for (let j = Math.max(0, Math.floor(z - g)); j <= Math.min(h - 1, z + g); j++)
    for (let i = Math.max(0, Math.floor(x - g)); i <= Math.min(w - 1, x + g); i++) {
      const d = Math.hypot(i + 0.5 - x, j + 0.5 - z) / g;
      // a trunk alone still marks its own cell
      if (d >= 1 && !(i === Math.floor(x) && j === Math.floor(z))) continue;
      const y = foot + 100 * tall * (cone ? 1 - Math.min(d, 0.9) : 0.6 + 0.4 * Math.sqrt(Math.max(0, 1 - d * d)));
      if (y > tops[j * w + i]) tops[j * w + i] = y;
    }
}

/** The same place in cells twice as wide, for a sweep four times as fast: the highest of each four, on the land's mean. */
export function halved({ w, h, cell, land, tops }: Field): Field {
  const W = w >> 1, H = h >> 1, l = new Int16Array(W * H), t = new Int16Array(W * H);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const i = 2 * (z * w + x), j = i + w, k = z * W + x;
    l[k] = (land[i] + land[i + 1] + land[j] + land[j + 1]) / 4;
    t[k] = Math.max(tops[i], tops[i + 1], tops[j], tops[j + 1]);
  }
  return { w: W, h: H, cell: 2 * cell, land: l, roofs: t, tops: t };
}

/** The grid's parallel lines along the sun's direction. Each takes one cell of every column (`rows` false) or row (true), and every cell
 *  is on exactly one, so a sweep of them all looks at each cell once: a cells along, it has moved round(a * slope) sideways. */
function lines({ w, h, cell }: Field, sun: Sun) {
  const rows = Math.abs(sun.z) > Math.abs(sun.x), n = rows ? h : w, slope = rows ? sun.x / sun.z : sun.z / sun.x;
  // away: the next cell from the sun; drop: how much lower the sun's ray is there, cm
  return { rows, n, m: rows ? w : h, slope, away: (rows ? sun.z : sun.x) > 0 ? -1 : 1, drop: 100 * cell * Math.hypot(1, slope) * sun.y / Math.hypot(sun.x, sun.z) };
}

/** Fill `out` with how much of each cell's ground the sun reaches, 0 none to 255 all: nothing while the sun is not up. In whole numbers
 *  of 1/256 cm, which run twice as fast: this is what a drag of the slider waits for. */
export function sweep(f: Field, sun: Sun, out: Uint8Array) {
  if (sun.y <= 0) return void out.fill(0);
  const { w, land, tops } = f, { rows, n, m, slope, away, drop: cm } = lines(f, sun), shift = Int32Array.from({ length: n }, (_, a) => Math.round(a * slope));
  const from = away > 0 ? 0 : n - 1, end = away > 0 ? n : -1, lo = -Math.max(0, shift[n - 1]), hi = m - Math.min(0, shift[n - 1]);
  const drop = Math.min(1e7, Math.round(256 * cm)) | 0, bias = 256 * BIAS, per = 255 / drop;
  // over: how high the shadow of the middles of all cells nearer the sun stands over this one's. What throws it reaches half a cell on, to
  // its own cell's edge, and the shadow's end falls within one cell by how far short it comes
  if (rows) { // line by line would jump a row each step: row by row instead, each line's shadow kept
    const s = new Int32Array(hi - lo).fill(NONE);
    for (let a = from; a !== end; a += away)
      for (let i = a * w, k = -shift[a] - lo, last = i + m; i < last; i++, k++) {
        const over = (s[k] - drop - (land[i] << 8) - bias) | 0, top = tops[i] << 8;
        out[i] = over <= -drop ? 255 : over >= 0 ? 0 : (-over * per) | 0;
        s[k] = Math.max(s[k] - drop, top);
      }
    return;
  }
  for (let k = lo; k < hi; k++)
    for (let a = from, s = NONE; a !== end; a += away) {
      const b = k + shift[a];
      if (b < 0 || b >= m) continue;
      const i = (b * w + a) | 0, over = (s - drop - (land[i] << 8) - bias) | 0, top = tops[i] << 8;
      out[i] = over <= -drop ? 255 : over >= 0 ? 0 : (-over * per) | 0;
      s = Math.max((s - drop) | 0, top) | 0;
    }
}

/** The highest top, cm: a ray over it meets nothing more. */
export const highest = (f: Field) => f.tops.reduce((a, b) => Math.max(a, b), NONE);
/** Whether the sun reaches the ground in the middle of cell i: sweep's answer for one cell, up its line to the sun. */
export function lit(f: Field, i: number, sun: Sun, max = highest(f)): boolean {
  if (sun.y <= 0) return false;
  const { w, land, tops } = f, { rows, n, m, slope, away, drop } = lines(f, sun);
  const x = i % w, z = Math.floor(i / w), k = (rows ? x : z) - Math.round((rows ? z : x) * slope), floor = land[i] + BIAS;
  for (let a = (rows ? z : x) - away, d = drop / 2; a >= 0 && a < n && max - d > floor; a -= away, d += drop) {
    const b = k + Math.round(a * slope);
    if (b < 0 || b >= m) break;
    if (tops[rows ? a * w + b : b * w + a] - d > floor) return false;
  }
  return true;
}
/** Whether a roof stands over cell i, 2 m up or more. */
export const roofed = ({ roofs, land }: Field, i: number) => roofs[i] - land[i] > 200;

/** Add up the light of a whole day: `at(k)` is the sun in the middle of the k-th of n equal parts. Yields between parts, and returns
 *  each cell's total, n * 255 being sun all day. */
export function* wholeDay(f: Field, n: number, at: (k: number) => Sun, out = new Uint8Array(f.w * f.h)): Generator<void, Uint16Array, void> {
  const sum = new Uint16Array(out.length);
  for (let k = 0; k < n; k++) {
    sweep(f, at(k), out);
    for (let i = 0; i < sum.length; i++) sum[i] += out[i];
    yield;
  }
  return sum;
}
