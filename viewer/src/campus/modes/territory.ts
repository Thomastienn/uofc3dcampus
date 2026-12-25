// The ground around each building as a grid: every cell belongs to the building it is nearest to, as far as REACH, like the
// territories of a strategy game's map. Pure (no DOM): zones.ts fills it from the models, or from the car parks' outlines, and colours it.
import { inside } from "../../geometry.ts";

/** The grid: [xMin, zMin, width, height] in world metres (the main campus and the Foothills), CELL metres a cell. */
export const RECT: [number, number, number, number] = [-1080, -900, 1800, 2400];
export const CELL = 1.5;
/** How far a building's zone goes past its walls, metres. */
export const REACH = 21;

export interface Grid { w: number; h: number; cells: Uint8Array }
export const grid = (w = RECT[2] / CELL, h = RECT[3] / CELL): Grid => ({ w, h, cells: new Uint8Array(w * h) });

/** Mark each cell whose centre lies under the triangle a, b, c (grid units: cells from the grid's corner) as `id`'s. */
export function fill({ w, h, cells }: Grid, id: number, ...t: [ax: number, ay: number, bx: number, by: number, cx: number, cy: number]) {
  under(w, h, (i) => void (cells[i] = id), ...t);
}
/** Call `f` with each cell of a grid of w by h whose centre lies under the triangle a, b, c (grid units). */
export function under(w: number, h: number, f: (i: number) => void, ax: number, ay: number, bx: number, by: number, cx: number, cy: number) {
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (!area) return; // a wall, seen from above
  const s = Math.sign(area);
  const x1 = Math.min(w - 1, Math.max(ax, bx, cx)), y1 = Math.min(h - 1, Math.max(ay, by, cy));
  for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      if (s * ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) >= 0 && s * ((cx - bx) * (py - by) - (cy - by) * (px - bx)) >= 0 &&
        s * ((ax - cx) * (py - cy) - (ay - cy) * (px - cx)) >= 0) f(y * w + x);
    }
}

/** Mark each cell whose centre lies inside the outline `ring` (grid units) as `id`'s. */
export function fillRing({ w, h, cells }: Grid, id: number, ring: [number, number][]) {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
  const x1 = Math.min(w - 1, Math.max(...xs)), y1 = Math.min(h - 1, Math.max(...ys));
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= x1; x++) if (inside([x + 0.5, y + 0.5], ring)) cells[y * w + x] = id;
}

/** Give every free cell within `reach` cells to its nearest building (two-pass chamfer distance, 3 a side and 4 a corner). */
export function spread({ w, h, cells }: Grid, reach: number) {
  const far = reach * 3, d = new Uint16Array(w * h).fill(0xffff);
  for (let i = 0; i < d.length; i++) if (cells[i]) d[i] = 0;
  const pass = (from: number, step: number) => {
    for (let i = from; i >= 0 && i < d.length; i += step) {
      const x = i % w;
      const near = (dx: number, dy: number, cost: number) => {
        const j = i + (dy * w + dx) * step;
        if (j < 0 || j >= d.length || x + dx * step < 0 || x + dx * step >= w) return;
        if (d[j] + cost < d[i] && d[j] + cost <= far) (d[i] = d[j] + cost), (cells[i] = cells[j]);
      };
      near(-1, 0, 3), near(0, -1, 3), near(-1, -1, 4), near(1, -1, 4);
    }
  };
  pass(0, 1);
  pass(d.length - 1, -1);
}

/** Whether cell i lies on its zone's edge: a neighbour belongs to no one or to another building. */
export function edge({ w, cells }: Grid, i: number) {
  const id = cells[i];
  return cells[i - 1] !== id || cells[i + 1] !== id || cells[i - w] !== id || cells[i + w] !== id;
}
