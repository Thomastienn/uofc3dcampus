// Shapes drawn straight into arrays of pixels, for the maps a walked floor needs (carve.ts, surfaces/textures/shade.ts). A canvas holds a frame up
// for as long as it takes to draw them all; these can pause (paced.ts), and draw only the pixels near a wall.
import type { Steps } from "../../paced.ts";

/** Pixels: `w` by `h`, the first at world x0, z0, `scale` to a metre. */
export interface Grid { w: number; h: number; x0: number; z0: number; scale: number }

/** `each(pixel, d)`: every pixel within `reach` metres of one of `walls` ([ax, az, bx, bz, ...]), and how many pixels its centre is from it. Once per wall. */
export function* distances({ w, h, x0, z0, scale }: Grid, walls: ArrayLike<number>, reach: number, each: (at: number, d: number) => void): Steps<void> {
  const r = reach * scale;
  let done = 0;
  for (let i = 0; i < walls.length; i += 4) {
    const ax = (walls[i] - x0) * scale - 0.5, az = (walls[i + 1] - z0) * scale - 0.5; // so a pixel's centre is at a whole number
    const dx = (walls[i + 2] - walls[i]) * scale, dz = (walls[i + 3] - walls[i + 1]) * scale, square = dx * dx + dz * dz;
    const last = Math.min(h - 1, Math.floor(Math.max(az, az + dz) + r));
    for (let j = Math.max(0, Math.ceil(Math.min(az, az + dz) - r)); j <= last; j++) {
      // the stretch of the wall within reach of this row
      let t0 = 0, t1 = 1;
      if (dz) {
        const p = (j - r - az) / dz, q = (j + r - az) / dz;
        t0 = Math.max(0, Math.min(p, q)), t1 = Math.min(1, Math.max(p, q));
      }
      const p = ax + t0 * dx, q = ax + t1 * dx, end = Math.min(w - 1, Math.floor(Math.max(p, q) + r));
      for (let k = Math.max(0, Math.ceil(Math.min(p, q) - r)); k <= end; k++) {
        const t = square ? Math.max(0, Math.min(1, ((k - ax) * dx + (j - az) * dz) / square)) : 0;
        const x = ax + t * dx - k, z = az + t * dz - j, d = Math.sqrt(x * x + z * z);
        if (d < r) each(j * w + k, d);
        done++;
      }
    }
    if (done > 2e4) done = 0, yield;
  }
}

/** The runs of pixels, `each(from, to)`, inside closed outlines of `edges` ([ax, az, bx, bz, ...]). A ring in another is a hole in it. */
export function fill({ w, h, x0, z0, scale }: Grid, edges: ArrayLike<number>, each: (from: number, to: number) => void) {
  const rows: number[][] = [];
  for (let i = 0; i < edges.length; i += 4) {
    const ax = (edges[i] - x0) * scale - 0.5, az = (edges[i + 1] - z0) * scale - 0.5, bx = (edges[i + 2] - x0) * scale - 0.5, bz = (edges[i + 3] - z0) * scale - 0.5;
    const low = Math.max(0, Math.ceil(Math.min(az, bz))), high = Math.min(h - 1, Math.ceil(Math.max(az, bz)) - 1);
    for (let j = low; j <= high; j++) (rows[j] ??= []).push(ax + ((bx - ax) * (j - az)) / (bz - az));
  }
  rows.forEach((at, j) => {
    at.sort((a, b) => a - b);
    for (let k = 0; k + 1 < at.length; k += 2) {
      const from = Math.max(0, Math.ceil(at[k])), to = Math.min(w, Math.ceil(at[k + 1]));
      if (to > from) each(j * w + from, j * w + to);
    }
  });
}
