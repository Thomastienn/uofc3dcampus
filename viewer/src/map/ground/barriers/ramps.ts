// Walls and rails along EEEL's west ramp, which OpenStreetMap lacks, off the City aerial of September 2026. How high they stand is the
// ground's (terrain.ts, LiDAR), which drops there. World metres. Pure.
import type { Point } from "../../../../../schema/floorplan";
import type { Batch } from "../../../geometry.ts";
import type { Terrain } from "../terrain.ts";
import { fence, wall } from "./lines.ts";

const CONCRETE = 0xc4c1ba, RAIL = 0x6e737a;
/** h: m over the ground, null where it holds the ground back. */
const WALLS: { line: Point[]; h: number | null; w: number }[] = [
  // EEEL: outside each leg and up the planted strip, and the solid one round the landing
  { h: null, w: 0.35, line: [[-278.4, -271.4], [-278.4, -287.6]] }, { h: null, w: 0.35, line: [[-271.9, -268.5], [-271.9, -287.6]] }, { h: null, w: 0.35, line: [[-274.25, -268.5], [-274.25, -285.6]] },
  { h: 1, w: 0.7, line: [[-278.5, -287.7], [-277, -288.3], [-275.2, -288.5], [-273.4, -288.3], [-271.4, -287.6]] },
];
const RAILS: Point[][] = [[[-278.4, -271.4], [-278.4, -287.6]], [[-271.9, -268.5], [-271.9, -287.6]]];

export function rampBarriers(b: Batch, ground: Terrain) {
  for (const { line, h, w } of WALLS) wall(b, line, h, w, CONCRETE, ground, []);
  for (const l of RAILS) fence(b, l, 1, RAIL, ground, []);
}
