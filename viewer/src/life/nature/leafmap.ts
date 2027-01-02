// Where the fall leaves lie, from the broadleaf crowns alone (pure; leaves.ts uploads it): each crown's leaves blown downwind of the
// westerlies and spread over three distances, so the ground under a grove fills in, a lone tree keeps a thicker patch near it, and
// leaves thin out between the groves without stopping at a line; and where the raked piles go.
import type { Swept } from "./swept.ts";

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
export function blur(f: Float32Array, w: number, h: number, r: number) {
  const line = new Float32Array(Math.max(w, h)), out = new Float32Array(Math.max(w, h));
  // n cells from start, step apart
  const pass = (n: number, start: number, step: number) => {
    for (let i = 0; i < n; i++) line[i] = f[start + i * step];
    let s = 0;
    for (let i = -r; i <= r; i++) s += line[Math.min(n - 1, Math.max(0, i))];
    for (let i = 0; i < n; i++) {
      out[i] = s / (2 * r + 1);
      s += line[Math.min(n - 1, i + r + 1)] - line[Math.max(0, i - r)];
    }
    for (let i = 0; i < n; i++) f[start + i * step] = out[i];
  };
  for (let k = 0; k < 3; k++) {
    for (let j = 0; j < h; j++) pass(w, j * w, 1);
    for (let i = 0; i < w; i++) pass(h, i, w);
  }
}

export type LeafMap = NonNullable<ReturnType<typeof leafMap>>;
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

/** A plan grid, row by row from (x0, z0), cell m a texel; shelter.ts: data 1 under a building, drift 0..255 how deep the wind
 *  drifts the leaves there. */
export type Shelter = { x0: number; z0: number; cell: number; w: number; h: number; data: Uint8Array; drift: Uint8Array };
/** Maps of a byte a texel laid one under another in one, as the ground's shader has no texture to spare: where each is in it (x, y, width,
 *  height, 0..1). Empty rows between keep their mips apart. */
export function stacked(maps: ({ w: number; h: number; data: Uint8Array } | undefined)[], gap = 16) {
  const w = Math.max(1, ...maps.map((m) => m?.w ?? 0)), h = maps.reduce((n, m) => n + (m ? m.h + gap : 0), 0) || 1, data = new Uint8Array(w * h);
  let y = 0;
  const places = maps.map((m): [number, number, number, number] => {
    if (!m) return [0, 0, 0, 0];
    for (let j = 0; j < m.h; j++) data.set(m.data.subarray(j * m.w, (j + 1) * m.w), (y + j) * w);
    const place: [number, number, number, number] = [0, y / h, m.w / w, m.h / h];
    y += m.h + gap;
    return place;
  });
  return { w, h, data, places };
}
const at = (g: { x0: number; z0: number; cell: number; w: number; h: number }, x: number, z: number) => {
  const i = Math.floor((x - g.x0) / g.cell), j = Math.floor((z - g.z0) / g.cell);
  return i >= 0 && j >= 0 && i < g.w && j < g.h ? j * g.w + i : -1;
};
/** m between pile spots tried. */
const STEP = 4;

/** Leaf piles (x, z, yaw, x, y and z scale, kind 0..2) where the leaves lie thick: under and by the crowns (the map m's near and
 *  grove spreads; the far one lies thin) and in the drifts (s), on a 4 m grid, the spots nearest the main campus's middle (the origin)
 *  first until max. The thicker the more and the bigger: wide mounds of two or three on the thickest, long windrows along the
 *  walls in the drifts. None in a building or on a trunk. */
export function pileSpots(trees: Crown[], m: LeafMap | undefined, s: Shelter | undefined, max: number, e?: Swept) {
  const key = (x: number, z: number) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`, trunks = new Map<string, Crown[]>();
  for (const t of trees) trunks.get(key(t.x, t.z))?.push(t) ?? trunks.set(key(t.x, t.z), [t]);
  const clear = (x: number, z: number, r: number) => {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const t of trunks.get(key(x + 4 * i, z + 4 * j)) ?? []) if (Math.hypot(t.x - x, t.z - z) < r) return false;
    const k = s ? at(s, x, z) : -1;
    return k < 0 || !s!.data[k];
  };
  const amt = (x: number, z: number) => {
    const k = m ? at(m, x, z) : -1;
    if (k < 0) return 0;
    let e = 0;
    [1, 0.5].forEach((g, c) => (e -= g * Math.log(Math.max(1 - m!.data[k * 4 + c] / 255, 0.004))));
    return 1 - Math.exp(-e);
  };
  // the walls' drifts, or the windrow along a path, as deep as the leaves that fell near it
  const drift = (x: number, z: number) => {
    const k = s ? at(s, x, z) : -1, j = e ? at(e, x, z) : -1;
    return Math.max(k < 0 ? 0 : s!.drift[k] / 255, j < 0 ? 0 : (e!.data[j] / 255) * Math.min(1, 0.2 + 2 * amt(x, z)));
  };
  const boxes = [m, s, e].filter((b) => b) as { x0: number; z0: number; cell: number; w: number; h: number }[];
  if (!boxes.length) return [];
  const x0 = Math.min(...boxes.map((b) => b.x0)), z0 = Math.min(...boxes.map((b) => b.z0));
  const x1 = Math.max(...boxes.map((b) => b.x0 + b.w * b.cell)), z1 = Math.max(...boxes.map((b) => b.z0 + b.h * b.cell));
  const spots: number[][] = [];
  for (let gz = Math.floor(z0 / STEP); gz * STEP < z1; gz++)
    for (let gx = Math.floor(x0 / STEP); gx * STEP < x1; gx++) {
      const x = (gx + 0.2 + 0.6 * rand(gx, gz, 1)) * STEP, z = (gz + 0.2 + 0.6 * rand(gx, gz, 2)) * STEP;
      const a = amt(x, z), d = drift(x, z), dens = 1 - (1 - a) * (1 - d);
      // drifts bank along the wall all its length, the crowns' leaves lie in patches
      const p = d > a ? Math.min(0.5, (0.7 * (d - 0.3)) / 0.7) : 0.35 * Math.max(0, (dens - 0.8) / 0.2) ** 2;
      if (rand(gx, gz, 3) < p) spots.push([x, z, a, d, dens]);
    }
  spots.sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]));
  const out: number[][] = [];
  const put = (x: number, z: number, yaw: number, sx: number, sy: number, sz: number, k: number) =>
    out.length < max && clear(x, z, 1 + 0.5 * Math.max(sx, sz)) && out.push([x, z, yaw, sx, sy, sz, k]);
  for (const [x, z, a, d, dens] of spots) {
    const r = (k: number) => rand(x, z, k);
    if (d > a) {
      // a windrow along the wall, across the drift's slope, slid up it to the wall's foot
      const gx = drift(x + 2, z) - drift(x - 2, z), gz = drift(x, z + 2) - drift(x, z - 2), g = Math.hypot(gx, gz);
      const [ax, az] = g ? [-gz / g, gx / g] : [-WIND[1], WIND[0]];
      let [u, v] = [x, z];
      for (let n = 0; g && n < 6 && clear(u + az, v - ax, 1.2) && drift(u + az, v - ax) >= drift(u, v); n++) (u += az * 0.5), (v -= ax * 0.5);
      put(u, v, Math.atan2(-az, ax) + 0.3 * (r(4) - 0.5), 1.1 + 0.9 * d * (0.7 + 0.3 * r(5)), 0.8 + 0.7 * d, 0.8 + 0.3 * r(6), 1);
      continue;
    }
    const sc = 0.85 + 0.9 * dens * (0.6 + 0.4 * r(4)), k = r(5) < 0.5 ? 0 : 2;
    put(x, z, r(6) * 6.28, sc * (0.9 + 0.2 * r(7)), sc * (0.55 + 0.45 * dens) / 1.4, sc, k);
    // the thickest: two or three heaped into one wide mound
    for (let n = 0; n < (dens > 0.8 ? 1 + Math.floor(r(8) * 2) : 0); n++) {
      const b = r(9 + n) * 6.28, e = sc * (1 + 0.6 * r(11 + n)), t = sc * (0.6 + 0.25 * r(13 + n));
      put(x + Math.cos(b) * e, z + Math.sin(b) * e, r(15 + n) * 6.28, t, t * 0.75, t, r(17 + n) < 0.5 ? 0 : 2);
    }
  }
  return out;
}
