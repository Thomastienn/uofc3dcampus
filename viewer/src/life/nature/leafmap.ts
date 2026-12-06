// Where the fall leaves lie, from the broadleaf crowns alone (pure; leaves.ts uploads it): each crown's leaves blown downwind of the
// westerlies and spread over three distances, so the ground under a grove fills in, a lone tree keeps a thicker patch near it, and
// leaves thin out between the groves without stopping at a line; and where the raked piles go.

export type Crown = { x: number; z: number; r: number };
/** Downwind of a westerly, x east, z south (trees.ts sway). */
export const WIND = [0.92, 0.39] as const;
/** m per texel. */
const CELL = 2.5;
/** m of map past the outermost trees: the far spread's reach. */
const PAD = 100;
const SIDE = 2048; // texels a side, at most
/** Each channel: spread (Gaussian sigma, m), how far downwind the spread is centred (m) and its gain (stored 1 - e^-gain x cover). */
const SPREADS = [
  { sigma: 3, wind: 1.5, gain: 3 }, // r: under and just past the crown
  { sigma: 9, wind: 5, gain: 2.5 }, // g: the grove
  { sigma: 30, wind: 10, gain: 5 }, // b: the blown leaves between groves
];

/** f (w x h) blurred in place by a box of radius r along each axis three times over: about a Gaussian of sigma
 *  sqrt(((2r + 1)^2 - 1) / 4) texels, in time independent of r. */
function blur(f: Float32Array, w: number, h: number, r: number) {
  const line = new Float32Array(Math.max(w, h)), out = new Float32Array(Math.max(w, h));
  const pass = (n: number, at: (i: number) => number) => {
    for (let i = 0; i < n; i++) line[i] = f[at(i)];
    let s = 0;
    for (let i = -r; i <= r; i++) s += line[Math.min(n - 1, Math.max(0, i))];
    for (let i = 0; i < n; i++) {
      out[i] = s / (2 * r + 1);
      s += line[Math.min(n - 1, i + r + 1)] - line[Math.max(0, i - r)];
    }
    for (let i = 0; i < n; i++) f[at(i)] = out[i];
  };
  for (let k = 0; k < 3; k++) {
    for (let j = 0; j < h; j++) pass(w, (i) => j * w + i);
    for (let i = 0; i < w; i++) pass(h, (j) => j * w + i);
  }
}

/** The leaf map over the trees' box: RGBA bytes, row by row from (x0, z0), cell m a texel; r, g, b the cover of the three
 *  spreads (SPREADS). Each crown counts by its area, so a texel's value is about the share of the ground under crowns near it. */
export function leafMap(trees: Crown[]) {
  if (!trees.length) return undefined;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const t of trees) (x0 = Math.min(x0, t.x)), (z0 = Math.min(z0, t.z)), (x1 = Math.max(x1, t.x)), (z1 = Math.max(z1, t.z));
  (x0 -= PAD), (z0 -= PAD), (x1 += PAD), (z1 += PAD);
  const cell = Math.max(CELL, (x1 - x0) / SIDE, (z1 - z0) / SIDE);
  const w = Math.ceil((x1 - x0) / cell), h = Math.ceil((z1 - z0) / cell), data = new Uint8Array(w * h * 4);
  SPREADS.forEach(({ sigma, wind, gain }, c) => {
    const f = new Float32Array(w * h);
    for (const t of trees) {
      // the crown's area, shared bilinearly over the four texels round its downwind centre
      const u = (t.x + WIND[0] * wind - x0) / cell - 0.5, v = (t.z + WIND[1] * wind - z0) / cell - 0.5;
      const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, m = (Math.PI * t.r * t.r) / (cell * cell);
      const add = (ii: number, jj: number, k: number) => ii >= 0 && jj >= 0 && ii < w && jj < h && (f[jj * w + ii] += m * k);
      add(i, j, (1 - a) * (1 - b)), add(i + 1, j, a * (1 - b)), add(i, j + 1, (1 - a) * b), add(i + 1, j + 1, a * b);
    }
    const s = sigma / cell;
    blur(f, w, h, Math.max(1, Math.round((Math.sqrt(4 * s * s + 1) - 1) / 2)));
    for (let k = 0; k < w * h; k++) data[k * 4 + c] = Math.round(255 * (1 - Math.exp(-gain * f[k])));
  });
  for (let k = 0; k < w * h; k++) data[k * 4 + 3] = 255;
  return { x0, z0, cell, w, h, data };
}

export const rand = (x: number, z: number, k: number) => {
  const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

/** Raked piles (x, z, yaw, x and z scale, kind 0..2) by about one broadleaf tree in five, the trees nearest the main campus's
 *  middle (the origin) first, until there are max: at 0.9-2 crown radii from the trunk, mostly downwind, a third with a second
 *  pile 2.5-4 m along the raking line; none within 1.5 m of a trunk. */
export function pileSpots(trees: Crown[], max: number) {
  const key = (x: number, z: number) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`, trunks = new Map<string, Crown[]>();
  for (const t of trees) trunks.get(key(t.x, t.z))?.push(t) ?? trunks.set(key(t.x, t.z), [t]);
  const clear = (x: number, z: number) => {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const t of trunks.get(key(x + 4 * i, z + 4 * j)) ?? []) if (Math.hypot(t.x - x, t.z - z) < 1.5) return false;
    return true;
  };
  const out: number[][] = [], down = Math.atan2(WIND[1], WIND[0]);
  const put = (x: number, z: number, k: number) =>
    clear(x, z) && out.length < max &&
    out.push([x, z, rand(x, z, k) * 6.28, 0.8 + 0.45 * rand(x, z, k + 1), 0.8 + 0.45 * rand(x, z, k + 2), Math.floor(rand(x, z, k + 3) * 3)]);
  for (const t of [...trees].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))) {
    if (rand(t.x, t.z, 1) >= 0.2) continue;
    const a = down + 2.4 * (rand(t.x, t.z, 2) - 0.5), d = t.r * (0.9 + 1.1 * rand(t.x, t.z, 3));
    const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
    put(x, z, 10);
    if (rand(t.x, t.z, 4) < 0.33) {
      const b = a + Math.PI / 2 + 0.6 * (rand(t.x, t.z, 5) - 0.5), e = 2.5 + 1.5 * rand(t.x, t.z, 6);
      put(x + Math.cos(b) * e, z + Math.sin(b) * e, 20);
    }
  }
  return out;
}
