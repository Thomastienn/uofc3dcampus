// Where the leaves blown off the footways lie (leaves.ts uploads it for the litter, litter.ts, and the piles, leafmap.ts): the
// grounds crews keep the paths clear through the fall, leaving a low windrow on the grass along each edge, parted where paths meet.
// Pure.
import { segDist } from "../../map/ground/osmGround.ts";

/** m a cell. */
const CELL = 1;
/** m off a path's edge to its windrow's crest; m the windrow reaches either side of that. */
const OFF = 0.7, HALF = 1;

/** A plan grid like leafmap.ts's Shelter: data 0..255 how much of a windrow lies in a cell. */
export type Swept = { x0: number; z0: number; cell: number; w: number; h: number; data: Uint8Array };

/** The windrows along both edges of these paths (flat x, z centrelines, w m wide); none on any path. */
export function swept(paths: { w: number; pts: number[] }[]): Swept | undefined {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const { pts } of paths)
    for (let i = 0; i + 1 < pts.length; i += 2) (x0 = Math.min(x0, pts[i])), (x1 = Math.max(x1, pts[i])), (z0 = Math.min(z0, pts[i + 1])), (z1 = Math.max(z1, pts[i + 1]));
  if (x0 > x1) return undefined;
  const pad = 5 + OFF + HALF;
  (x0 -= pad), (z0 -= pad);
  const w = Math.ceil((x1 + pad - x0) / CELL), h = Math.ceil((z1 + pad - z0) / CELL);
  const band = new Float32Array(w * h), on = new Uint8Array(w * h);
  for (const { w: width, pts } of paths) {
    const hw = width / 2, reach = hw + OFF + HALF;
    for (let k = 2; k + 1 < pts.length; k += 2) {
      const a: [number, number] = [pts[k - 2], pts[k - 1]], b: [number, number] = [pts[k], pts[k + 1]];
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - reach - x0) / CELL)), i1 = Math.min(w - 1, Math.floor((Math.max(a[0], b[0]) + reach - x0) / CELL));
      const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - reach - z0) / CELL)), j1 = Math.min(h - 1, Math.floor((Math.max(a[1], b[1]) + reach - z0) / CELL));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const d = segDist([x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL], [a, b, 0]), c = j * w + i;
          if (d < hw) on[c] = 1;
          else band[c] = Math.max(band[c], 1 - Math.abs(d - hw - OFF) / HALF);
        }
    }
  }
  const data = new Uint8Array(w * h);
  for (let c = 0; c < w * h; c++) data[c] = on[c] ? 0 : Math.round(255 * Math.max(0, band[c]));
  return { x0, z0, cell: CELL, w, h, data };
}
