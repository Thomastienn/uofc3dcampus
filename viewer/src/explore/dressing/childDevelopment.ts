// Child Development Centre: the opening in floor 02 over the lobby, which stair 100Y comes up through.
// PLAN (the university's floor 02 sheet, read 2027-01-01): a railing in three lines along the curved rim, by lounge 2400, with a gap
// at the head of the stair. The plan's rooms alone make that rim an outer wall.
import { hollow } from "../indoor/tallData.ts";
import type { Dressing, Edge, P } from "./dressing.ts";

const F01 = "CDC/F01", F02 = "CDC/F02";
const EAST: P[] = [[-942.55, 379.73], [-942.48, 379.05], [-942.29, 378.41], [-941.97, 377.81], [-941.55, 377.29], [-941.04, 376.86], [-940.44, 376.53], [-940.23, 376.42], [-940.04, 376.27], [-939.89, 376.09], [-939.77, 375.89], [-939.7, 375.67], [-939.66, 375.43], [-939.66, 375.37], [-939.68, 375.14], [-939.74, 374.92], [-939.83, 374.72], [-939.96, 374.54], [-940.12, 374.39], [-940.31, 374.26], [-941.19, 373.81], [-942.1, 373.43], [-943.03, 373.14], [-943.99, 372.92], [-944.97, 372.79], [-945.7, 372.76]];
/** Between the stair's two rails. */
export const HEAD: P[] = [[-945.7, 372.76], [-946.51, 372.77], [-947.07, 372.81]];
const WEST: P[] = [[-947.07, 372.81], [-947.61, 372.88]];
/** The rim, then the wall of corridor 2400Z and the outer wall. */
export const RIM: P[] = [...EAST, ...HEAD.slice(1), WEST[1], [-947.61, 380.46], [-942.49, 380.46]];

export const childDevelopment: Dressing = {
  levels: { [F01]: 0, [F02]: 4 },
  edges: [...[EAST, WEST].map((line): Edge => ({ floors: [F02], line, kind: "rail" })), { floors: [F02], line: HEAD, kind: "glass" }], // nothing is drawn there
  spaces: (all) => [hollow(F01, 8, RIM, [F02]), ...all.filter((t) => t.floor !== F01 || t.rings[0].some(([x]) => x > -938))],
  obstacles: () => [],
  draw() {},
};
