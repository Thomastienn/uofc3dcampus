// Walls, rails and booms in the east and the middle of the campus that OpenStreetMap lacks, off the City aerial of September 2026. World metres. Pure.
import type { Point } from "../../../../../schema/floorplan";
import type { Batch } from "../../../geometry.ts";
import { PICKLEBALL } from "../paint/strokes.ts";
import type { Terrain } from "../terrain.ts";
import { liftGate, type Opening } from "./gates.ts";
import { fence, linear, wall } from "./lines.ts";
import { bar, floor, post, stretches } from "./shapes.ts";

const WHITE = 0xd6d2c8;
/** Between the two rows of pickleball courts, a yellow pipe along its top. */
const DIVIDER: Point[] = [[386, 397.4], [437.3, 372]];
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
  // the timber crate by Professional Faculties' service door, and the pale waste in it
  { h: 0.9, w: 0.12, color: 0xb7a678, line: [[262.5, 45], [264, 45.5], [263.5, 47.4], [261.8, 46.8], [262.5, 45]] }, { h: 0.6, w: 1, color: 0xb9b7b0, line: [[262.4, 46.1], [263.5, 46.4]] },
  // the plant yard between Biological Sciences and Science B: the screen along its south and west side, the walled pen with pumps and pipes at its east end
  { h: 2.5, w: 0.12, color: 0x8d8a82, line: [[113.6, -205.6], [115.1, -194.9], [130.4, -192.7], [142.7, -190.9]] },
  { h: 2.2, w: 0.3, color: 0x9fa19c, line: [[145.2, -198.3], [142.85, -198.3], [142.85, -190.4], [145.2, -190.4]] },
  { h: 1.5, w: 0.6, color: 0xc9cdd0, line: [[143.5, -197.9], [143.5, -192.6]] }, { h: 1.3, w: 1, color: 0xc9cdd0, line: [[144.6, -197.8], [144.6, -196.2]] }, { h: 1.3, w: 1, color: 0xc9cdd0, line: [[144.6, -193.4], [144.6, -192.6]] },
  // the white blocks between the car park south of 24 Avenue and the pickleball courts
  ...Array.from({ length: 23 }, (_, i) => ({ h: 0.5, w: 0.5, color: WHITE, line: [[385.4 + 2.85 * i, 375.3 - 1.47 * i], [386.5 + 2.85 * i, 374.7 - 1.47 * i]] as Point[] })),
];
/** Booms at the gates of the lot south of Collegiate Boulevard, on their island. */
const BOOMS: Opening[] = [{ at: [329.65, 239.25], u: [-0.87, 0.5], w: 3 }, { at: [327.2, 244.5], u: [0.89, -0.46], w: 3 }];
/** Rails: the black one round the lot south of 24 Avenue, two frames at the head of stalls in lot 22. */
const RAILS: { line: Point[]; h: number; color: number }[] = [
  { h: 0.8, color: 0x2f3236, line: [[244, 382.5], [263.2, 372.3]] },
  { h: 0.8, color: 0x2f3236, line: [[290.2, 380.5], [304, 374.6], [330, 359.4], [348, 350.8], [358.8, 345.8], [371.3, 340], [376.3, 338.3], [381.3, 337.5], [394.7, 337.1]] },
  { h: 0.8, color: 0x9c6b3c, line: [[211.6, -352.9], [213.4, -353.3]] }, { h: 0.8, color: 0x9c6b3c, line: [[215.2, -353.8], [217.1, -353.6]] },
  { h: 1.05, color: 0x2f3236, line: [[319.6, 113.9], [326.4, 110.3], [333.4, 106.6]] }, // over the drop beside Mathison Hall's north drive
  { h: 2.3, color: 0x7d838a, line: [[100.6, -363.6], [111.6, -363.6]] }, // before the coolers in EEEL's yard
  { h: 1.4, color: 0xc5c9cb, line: [[116.2, -205.3], [117.5, -203.3], [129.3, -201.8]] }, // the silver pipes at the chillers' heads, Biological Sciences
  // the pickleball courts on Foothills Athletic Park: the fence round them, the one between the two rows, and the nets
  { h: 3, color: 0x3b3f40, line: [[378.5, 381.5], [430, 356], [444.5, 388], [393, 413.5], [378.5, 381.5]] }, { h: 1.2, color: 0x3b3f40, line: DIVIDER },
  ...PICKLEBALL.map(([x, z]) => ({ h: 0.9, color: 0x24282b, line: [[x - 3, z + 1.5], [x + 3, z - 1.5]] as Point[] })),
];
/** Gates that swing: two arms open along their island, each on its post in the middle. Lot 1's entry. */
const SWUNG: { post: Point; end: Point }[] = [{ post: [127, 188], end: [125.4, 184.9] }, { post: [127.6, 188.9], end: [129.5, 191.6] }];
function swungGate(b: Batch, { post: p, end }: (typeof SWUNG)[number], ground: Terrain) {
  const yellow = linear(0xd9c07a), y = floor(ground, p), ye = floor(ground, end);
  post(b, p, 0.3, y, y + 1.1, yellow), post(b, end, 0.1, ye, ye + 1, yellow);
  bar(b, [p[0], y + 0.95, p[1]], [end[0], ye + 0.95, end[1]], 0.1, yellow);
}

export function eastBarriers(b: Batch, ground: Terrain) {
  for (const r of RAILS) fence(b, r.line, r.h, r.color, ground, []);
  for (const w of WALLS) wall(b, w.line, w.h, w.w, w.color, ground, []);
  for (const o of BOOMS) liftGate(b, o, ground);
  for (const [p, q] of stretches(DIVIDER, 2.5, [])) bar(b, [p[0], floor(ground, p) + 1.25, p[1]], [q[0], floor(ground, q) + 1.25, q[1]], 0.11, linear(0xd3ab3f));
  for (const g of SWUNG) swungGate(b, g, ground);
}
