// Walls and rails along two ramps that OpenStreetMap lacks, off the City aerial of September 2026: EEEL's west ramp and the way down under
// MacEwan Student Centre. How high they stand is the ground's (terrain.ts, LiDAR), which drops there. World metres. Pure.
import type { Point } from "../../../../../schema/floorplan";
import type { Batch } from "../../../geometry.ts";
import type { Terrain } from "../terrain.ts";
import { fence, wall } from "./lines.ts";

const CONCRETE = 0xc4c1ba, RAIL = 0x6e737a, DARK = 0x1c1d1f;
/** h: m over the ground, null where it holds the ground back. */
const WALLS: { line: Point[]; h: number | null; w: number; color?: number }[] = [
  // EEEL: outside each leg and up the planted strip, and the solid one round the landing
  { h: null, w: 0.35, line: [[-278.4, -271.4], [-278.4, -287.6]] }, { h: null, w: 0.35, line: [[-271.9, -268.5], [-271.9, -287.6]] }, { h: null, w: 0.35, line: [[-274.25, -268.5], [-274.25, -285.6]] },
  { h: 1, w: 0.7, line: [[-278.5, -287.7], [-277, -288.3], [-275.2, -288.5], [-273.4, -288.3], [-271.4, -287.6]] },
  // the way down: its sides, the wall it ends at, and the mouth of the tunnel there (OpenStreetMap: 6'8" high; how wide is not known, so it has both lanes)
  { h: null, w: 0.7, line: [[-204, -102], [-160.7, -102]] }, { h: null, w: 0.7, line: [[-204, -92.9], [-160.7, -92.9]] }, { h: null, w: 0.7, line: [[-161, -102.3], [-161, -92.6]] },
  { h: 2.2, w: 0.1, color: DARK, line: [[-161.4, -101], [-161.4, -94.2]] },
];
const RAILS: Point[][] = [[[-278.4, -271.4], [-278.4, -287.6]], [[-271.9, -268.5], [-271.9, -287.6]], [[-202.6, -91.8], [-161.6, -91.8], [-161.6, -101.9]]];

export function rampBarriers(b: Batch, ground: Terrain) {
  for (const { line, h, w, color } of WALLS) wall(b, line, h, w, color ?? CONCRETE, ground, []);
  for (const l of RAILS) fence(b, l, 1, RAIL, ground, []);
}
