// What stands on a way to control it: gates, lift gates, height bars, cycle barriers. Pure: build.ts calls them at bake time.
import type { Point } from "../../../../../schema/floorplan";
import type { Batch } from "../../../geometry.ts";
import type { Terrain } from "../terrain.ts";
import { linear } from "./lines.ts";
import { bar, floor, post } from "./shapes.ts";

const STEEL = linear(0x7d838a), PALE = linear(0xdfe1e2), YELLOW = linear(0xd9a62e);
const SWUNG = 1.25, RAISED = 1.2; // rad: how far an open gate stands off its line, a raised boom off the road

/** Where it stands: the middle of the opening, the unit direction across it, and its width (m). */
export interface Opening { at: Point; u: Point; w: number }
const along = ({ at: [x, z], u }: Opening, d: number): Point => [x + u[0] * d, z + u[1] * d];

/** A leaf hung on one of two posts, shut across the opening or swung open. */
export function gate(b: Batch, o: Opening, h: number, shut: boolean, ground: Terrain) {
  const [hinge, latch] = [along(o, -o.w / 2), along(o, o.w / 2)], y = floor(ground, hinge);
  for (const p of [hinge, latch]) post(b, p, 0.12, floor(ground, p), floor(ground, p) + h + 0.15, STEEL);
  const t = shut ? 0 : SWUNG, l = o.w - 0.16, ux = o.u[0] * Math.cos(t) - o.u[1] * Math.sin(t), uz = o.u[0] * Math.sin(t) + o.u[1] * Math.cos(t);
  const end: Point = [hinge[0] + ux * l, hinge[1] + uz * l], ye = shut ? floor(ground, end) : y;
  for (const k of [0.15, 0.55, 1]) bar(b, [hinge[0], y + h * k, hinge[1]], [end[0], ye + h * k, end[1]], 0.06, STEEL);
  post(b, end, 0.06, ye + h * 0.15, ye + h, STEEL);
}

/** A car park boom, drawn raised: its post at the right of the road, the boom as long as the road is wide. */
export function liftGate(b: Batch, o: Opening, ground: Terrain) {
  const p = along(o, o.w / 2 + 0.4), y = floor(ground, p), c = Math.cos(RAISED) * o.w, s = Math.sin(RAISED) * o.w;
  post(b, p, 0.35, y, y + 1.05, PALE);
  bar(b, [p[0], y + 0.95, p[1]], [p[0] - o.u[0] * c, y + 0.95 + s, p[1] - o.u[1] * c], 0.16, PALE);
}

/** Two posts and a bar max m over the road. */
export function heightBar(b: Batch, o: Opening, max: number, ground: Terrain) {
  const [p, q] = [along(o, -o.w / 2 - 0.3), along(o, o.w / 2 + 0.3)], [yp, yq] = [floor(ground, p), floor(ground, q)];
  post(b, p, 0.14, yp, yp + max + 0.2, YELLOW), post(b, q, 0.14, yq, yq + max + 0.2, YELLOW);
  bar(b, [p[0], yp + max + 0.1, p[1]], [q[0], yq + max + 0.1, q[1]], 0.2, YELLOW);
}

/** Two staggered rails, each over half the path, so a bike must slow down to pass. */
export function cycleBarrier(b: Batch, o: Opening, ground: Terrain) {
  for (const s of [-1, 1]) {
    const off = (d: number): Point => { const [x, z] = along(o, d); return [x - o.u[1] * 0.75 * s, z + o.u[0] * 0.75 * s]; };
    const [p, q] = [off((s * o.w) / 2), off(-s * 0.1)], [yp, yq] = [floor(ground, p), floor(ground, q)];
    post(b, p, 0.08, yp, yp + 1, STEEL), post(b, q, 0.08, yq, yq + 1, STEEL);
    for (const h of [1, 0.5]) bar(b, [p[0], yp + h, p[1]], [q[0], yq + h, q[1]], 0.06, STEEL);
  }
}
