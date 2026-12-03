// Ground heights from data/terrain.json (scripts/fetch_terrain.py): the surface the viewer draws and the map draped on it.
// Pure (no DOM): bake.ts drapes the map fills, stage.ts draws the ground; campus/load.ts, map/dressing.ts and route/ stand buildings, trees and routes on it.

export interface TerrainFile {
  datumM: number;
  x0: number;
  z0: number;
  step: number;
  nx: number;
  nz: number;
  /** Ground-floor y per building code, metres. */
  buildings: Record<string, number>;
  /** Decimetres, row by row (z, then x); grid point (i, j) is at x0 + (i + 0.5) * step, z0 + (j + 0.5) * step. */
  heights: number[];
}

type V = [number, number]; // x, z

/** Split a convex polygon by the line f = 0: [f <= 0 side, f >= 0 side]. */
function cut(poly: V[], f: (p: V) => number): [V[], V[]] {
  const a: V[] = [], b: V[] = [];
  poly.forEach((p, k) => {
    const q = poly[(k + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp <= 0) a.push(p);
    if (fp >= 0) b.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
      const t = fp / (fp - fq), m: V = [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
      a.push(m), b.push(m);
    }
  });
  return [a, b];
}

/** Cut a polygon along the lines f(p) = k for whole k in 0..n-1 (f linear): the pieces in order. */
export function slice(poly: V[], f: (p: V) => number, n: number): V[][] {
  const fs = poly.map(f);
  const out: V[][] = [];
  let rest = poly;
  for (let k = Math.max(Math.floor(Math.min(...fs)) + 1, 0); k < Math.min(Math.max(...fs), n); k++) {
    const [lo, hi] = cut(rest, (p) => f(p) - k);
    if (lo.length > 2) out.push(lo);
    rest = hi;
  }
  if (rest.length > 2) out.push(rest);
  return out;
}

/** The ground surface: through the grid points, each cell split along its (i, j)-(i+1, j+1) diagonal, so planar per
 *  triangle. Past the grid the edge heights carry straight on, so far sites and long roads do not drop off a cliff.
 *  No file: flat at y = 0. */
export function terrain(t?: TerrainFile | null) {
  const flat = !t || t.nx < 2 || t.nz < 2;
  const { step = 1, nx = 0, nz = 0, heights = [] } = t ?? {};
  const gx = (t?.x0 ?? 0) + step / 2, gz = (t?.z0 ?? 0) + step / 2; // grid point (0, 0)
  const h = (i: number, j: number) => heights[j * nx + i] / 10;
  // grid coordinates, clamped to the grid
  const u = (x: number) => Math.min(Math.max((x - gx) / step, 0), nx - 1);
  const v = (z: number) => Math.min(Math.max((z - gz) / step, 0), nz - 1);

  /** Ground y (m) at world x, z. */
  function y(x: number, z: number) {
    if (flat) return 0;
    const a = u(x), b = v(z), i = Math.min(Math.floor(a), nx - 2), j = Math.min(Math.floor(b), nz - 2);
    const fu = a - i, fv = b - j, h00 = h(i, j), h11 = h(i + 1, j + 1);
    return fu >= fv ? h00 + fu * (h(i + 1, j) - h00) + fv * (h11 - h(i + 1, j)) : h00 + fv * (h(i, j + 1) - h00) + fu * (h11 - h(i, j + 1));
  }

  /** The one height of every grid point around the cells a polygon touches (clamped), or undefined if they differ. */
  function level(poly: V[]) {
    const us = poly.map(([x]) => u(x)), vs = poly.map(([, z]) => v(z));
    const i0 = Math.min(Math.floor(Math.min(...us)), nx - 2), i1 = Math.min(Math.floor(Math.max(...us)) + 1, nx - 1);
    const j0 = Math.min(Math.floor(Math.min(...vs)), nz - 2), j1 = Math.min(Math.floor(Math.max(...vs)) + 1, nz - 1);
    const h0 = h(i0, j0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (h(i, j) !== h0) return undefined;
    return h0;
  }

  /** Flat fill triangles (xyz, one colour and one y per triangle) cut along the grid and its diagonals, each piece
   *  raised onto the ground, so it lies exactly on the drawn surface at its own height above it. */
  function drape(pos: number[], col: number[]) {
    if (flat) return { pos, col };
    const P: number[] = [], C: number[] = [];
    for (let k = 0; k < pos.length; k += 9) {
      const y0 = pos[k + 1], c = col.slice(k, k + 3);
      const tri: V[] = [[pos[k], pos[k + 2]], [pos[k + 3], pos[k + 5]], [pos[k + 6], pos[k + 8]]];
      const lvl = level(tri);
      if (lvl !== undefined) { // on level ground (a building pad): no cuts
        for (const [x, z] of tri) P.push(x, y0 + lvl, z), C.push(...c);
        continue;
      }
      for (const strip of slice(tri, ([x]) => (x - gx) / step, nx)) {
        for (const cell of slice(strip, ([, z]) => (z - gz) / step, nz)) {
          // the diagonal fu = fv of the cell this piece is in; outside the grid the surface is already planar
          const cx = cell.reduce((s, p) => s + p[0], 0) / cell.length, cz = cell.reduce((s, p) => s + p[1], 0) / cell.length;
          const i = Math.floor((cx - gx) / step), j = Math.floor((cz - gz) / step);
          // a planar cell (flat, as on building pads) needs no diagonal
          const bent = i >= 0 && j >= 0 && i < nx - 1 && j < nz - 1 && h(i, j) + h(i + 1, j + 1) !== h(i + 1, j) + h(i, j + 1);
          const parts = bent ? cut(cell, ([x, z]) => (x - gx) / step - i - ((z - gz) / step - j)) : [cell];
          for (const p of parts) {
            for (let n = 2; n < p.length; n++) {
              const [a, b, d] = [p[0], p[n - 1], p[n]];
              if (Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])) < 1e-6) continue; // sliver
              for (const [x, z] of [a, b, d]) P.push(x, y0 + y(x, z), z), C.push(...c);
            }
          }
        }
      }
    }
    return { pos: P, col: C };
  }

  /** Clip a plan's flat ground to where the terrain is level at `at` (its building's pad); the map draws the rest.
   *  Fills are cut along the grid, lines kept whole if they lie on it; heights stay as they were. */
  function onPad(g: { fillPos: number[]; fillCol: number[]; linePos: number[]; lineCol: number[] }, at: number) {
    if (flat) return;
    const on = (x: number, z: number) => Math.abs(y(x, z) - at) < 1e-6;
    const { pos, col } = drape(g.fillPos, g.fillCol); // pieces at y0 + at where they are on the pad
    g.fillPos = [], g.fillCol = [];
    for (let k = 0; k < pos.length; k += 9) {
      // three corners and the centre on it: the piece is planar, so all of it is
      if (!on(pos[k], pos[k + 2]) || !on(pos[k + 3], pos[k + 5]) || !on(pos[k + 6], pos[k + 8])) continue;
      if (!on((pos[k] + pos[k + 3] + pos[k + 6]) / 3, (pos[k + 2] + pos[k + 5] + pos[k + 8]) / 3)) continue;
      for (let v = 0; v < 9; v += 3) g.fillPos.push(pos[k + v], pos[k + v + 1] - at, pos[k + v + 2]);
      g.fillCol.push(...col.slice(k, k + 9));
    }
    const lp = g.linePos, lc = g.lineCol;
    g.linePos = [], g.lineCol = [];
    for (let k = 0; k < lp.length; k += 6) {
      if (!on(lp[k], lp[k + 2]) || !on(lp[k + 3], lp[k + 5]) || !on((lp[k] + lp[k + 3]) / 2, (lp[k + 2] + lp[k + 5]) / 2)) continue;
      g.linePos.push(...lp.slice(k, k + 6)), g.lineCol.push(...lc.slice(k, k + 6));
    }
  }

  /** Ground mesh over the grid (xyz positions and triangle indices, faces up), split like y(). */
  function mesh() {
    const pos = new Float32Array(nx * nz * 3), index: number[] = [];
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) pos.set([gx + i * step, h(i, j), gz + j * step], (j * nx + i) * 3);
    for (let j = 0; j < nz - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx + 1, d = a + nx;
        index.push(a, c, b, a, d, c); // up-facing: x east, z south
      }
    return { pos, index };
  }

  /** Ground-floor y of a building measured from the 1 m data; undefined if not in the file. */
  const base = (code: string): number | undefined => t?.buildings[code];
  return { y, drape, onPad, mesh, base, flat };
}
export type Terrain = ReturnType<typeof terrain>;
