// What a walker stands on indoors: the floor walked, and the flights and landings of the stairs that leave it and come up to it.
import type { Point } from "../../../../schema/floorplan";
import { nearby } from "../indoor/nearby.ts";
import { corners, height, span, within, type Well } from "./wells.ts";

/** The height stood on at x, z by a walker whose feet are at y, in metres above the floor walked; null where there is nothing
 * within a step, so the way is shut. `down`: they are on the way down a stair, which wins where another starts up from the same spot.
 * Anything else to walk on (a ramp in a passage to the next building) is one more of these, handed to `storey` (storey.ts). */
export type Ground = (x: number, z: number, y: number, down?: boolean) => number | null;

/** The highest a walker steps up or down at once, and the height a body needs, metres. */
export const STEP = 0.45, BODY = 1.65;
const WAIST = 0.2; // m, thickness of a flight and a landing (interior/stair.ts)

/** The floor walked: flat, but for its holes (convex outlines). */
export function slabGround(holes: Point[][]): Ground {
  const by = nearby(holes.length, (i) => span(holes[i]));
  return (x, z, y) => (Math.abs(y) <= STEP && !by(x, z, x, z).some((i) => within(holes[i], x, z)) ? 0 : null);
}

const SHUT = 0.93; // share of a stair at which a walker waits for the other floor, when it is still loading
/** The floor walked with its stairs: `up` leave it, `down` come up to it through `holes`. */
export function floorGround(up: Well[], down: Well[], holes: Point[][]): Ground {
  const all = [...up.map((w) => ({ w, base: 0 })), ...down.map((w) => ({ w, base: -w.rise }))].flatMap(({ w, base }) => w.slopes.map((s) => ({ s, w, base })));
  const slab = slabGround(holes), by = nearby(all.length, (i) => span(corners(all[i].s, 0.1)));
  return (x, z, y, going) => {
    let on: number | null = null, low = false;
    for (const i of by(x, z, x, z)) {
      const { s, w, base } = all[i], at = height(s, x, z);
      if (at == null) continue;
      const h = at + base, gap = h - y;
      if (gap > STEP && gap < BODY + WAIST) low = true; // hangs too low over the floor to walk under
      if (Math.abs(gap) <= STEP && Math.abs(h) <= SHUT * w.rise) on = on == null ? h : going ? Math.min(on, h) : Math.max(on, h);
    }
    const flat = slab(x, z, y);
    if (going && y < 0.05 && flat != null && on != null && on > 0) return flat; // the stair up that stands across the head of the one down
    if (going ? on != null : low && on == null) return on;
    return on == null || flat == null ? on ?? flat : Math.max(on, flat);
  };
}
