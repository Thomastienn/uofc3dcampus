// Walls, rails and booms in the east and the middle of the campus that OpenStreetMap lacks, off the City aerial of September 2026. World metres. Pure.
import type { Point } from "../../../../../schema/floorplan";
import type { Batch } from "../../../geometry.ts";
import type { Terrain } from "../terrain.ts";
import { liftGate, type Opening } from "./gates.ts";
import { fence, wall } from "./lines.ts";

const WHITE = 0xd6d2c8;
/** Low walls and solid boxes, w m thick. */
const WALLS: { line: Point[]; h: number; w: number; color: number }[] = [
  // the white seat walls round the lawn between Education and Mathison Hall, and those between Mathison's plaza and the road
  { h: 0.5, w: 0.45, color: WHITE, line: [[313.5, 148.5], [307.6, 138.2], [306.5, 137.6], [298, 135.7], [296.5, 136], [294.7, 137.4], [287.8, 147.5], [287.5, 149]] },
  { h: 0.5, w: 0.4, color: WHITE, line: [[293.1, 155.5], [290, 150], [290.3, 148.6], [296.5, 139.4], [298, 138.6], [304.6, 140], [305.2, 140.8], [305.6, 144.3], [306.4, 145.7], [309.4, 146.8]] },
  { h: 0.5, w: 0.4, color: WHITE, line: [[349.6, 179.3], [352.9, 180], [356.7, 182.9], [361.7, 187.9], [363.5, 189]] },
  { h: 0.5, w: 0.4, color: WHITE, line: [[351.9, 182.9], [355.8, 183.8], [360, 187.5], [363.3, 190]] },
  { h: 0.5, w: 0.3, color: WHITE, line: [[356.7, 190.8], [361.7, 192.5], [365, 192.9], [367.7, 191.4]] },
  // pale kerb wall round the bed before Kinesiology's east entrance
  { h: 0.45, w: 0.25, color: WHITE, line: [[-165.6, 57], [-165.6, 53.6], [-164.7, 52.7], [-161.8, 52.6], [-160.8, 53.5], [-157.3, 59.2], [-157.5, 60.3], [-158.5, 60.9]] },
  // low wall in the court north of MacEwan Hall
  { h: 0.5, w: 0.3, color: 0xa9a59a, line: [[-58.6, -91.8], [-54.7, -91.8], [-54.7, -86]] },
  // the Child Care Centre's play yard: the teal cover over the sand pit, and the store by the gate
  { h: 0.45, w: 3, color: 0x3f7a70, line: [[409.6, -33.4], [413.2, -34.2]] },
  { h: 2.5, w: 1.8, color: 0xa9a7a0, line: [[406.9, -24.5], [410.4, -23.9]] },
];
/** Booms at the gates of the lot south of Collegiate Boulevard, on their island. */
const BOOMS: Opening[] = [{ at: [329.65, 239.25], u: [-0.87, 0.5], w: 3 }, { at: [327.2, 244.5], u: [0.89, -0.46], w: 3 }];
/** Rails: the black one round the lot south of 24 Avenue, two frames at the head of stalls in lot 22. */
const RAILS: { line: Point[]; h: number; color: number }[] = [
  { h: 0.8, color: 0x2f3236, line: [[244, 382.5], [263.2, 372.3]] },
  { h: 0.8, color: 0x2f3236, line: [[290.2, 380.5], [304, 374.6], [330, 359.4], [348, 350.8], [358.8, 345.8], [371.3, 340], [376.3, 338.3], [381.3, 337.5], [394.7, 337.1]] },
  { h: 0.8, color: 0x9c6b3c, line: [[211.6, -352.9], [213.4, -353.3]] }, { h: 0.8, color: 0x9c6b3c, line: [[215.2, -353.8], [217.1, -353.6]] },
];

export function eastBarriers(b: Batch, ground: Terrain) {
  for (const r of RAILS) fence(b, r.line, r.h, r.color, ground, []);
  for (const w of WALLS) wall(b, w.line, w.h, w.w, w.color, ground, []);
  for (const o of BOOMS) liftGate(b, o, ground);
}
