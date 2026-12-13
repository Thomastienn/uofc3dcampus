// The west end: stair 120Y behind a white frame with two inner columns, brick behind (ad_Schulich-Atrium1_.jpg,
// hall_plans.png). Floor 01 to 02 is the plan's own stair prop; floors 02 to 04 repeat it from the plan's size.
import type { Parts } from "./parts";
import { LEVELS, ROOF, WEST, WEST_COLUMNS } from "./plan";
import { stairPieces } from "../../interior/stair";

const WHITE = 0xf4f4f1, BRICK = 0x9a5a3e, STEP = 0xdcdad4, RAIL = 0x6d7478;
const ROOM = { x: -161.41, z: -275.88, w: 7.15, d: 10.72, treads: 15 }; // props.json, ENG/F01 stair
const Z0 = -281.5, Z1 = -270.3, BACK = -164.9;

export function west(s: Parts) {
  s.wall(BRICK, BACK, Z0, BACK, Z1, 4, ROOF);
  s.wall(BRICK, BACK, Z0, WEST, Z0, 4, ROOF);
  s.wall(BRICK, BACK, Z1, WEST, Z1, 4, ROOF);
  for (const y of [...LEVELS.slice(1), ROOF]) s.box(WHITE, WEST - 0.25, y - 0.6, Z0, WEST + 0.25, y, Z1);
  for (const [x, z] of WEST_COLUMNS) s.column(WHITE, x, z, 0, ROOF, 0.22);
  for (const k of [1, 2]) for (const p of stairPieces(ROOM.w, ROOM.d, 4, ROOM.treads, 2))
    s.tilted(p.part === "rail" ? RAIL : STEP, ROOM.x + p.x, 4 * k + p.y, ROOM.z + p.z, p.w, p.h, p.d, p.pitch);
}
