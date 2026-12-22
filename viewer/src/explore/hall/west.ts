// The west end: stair 120Y behind a white frame with two inner columns, brick behind (ad_Schulich-Atrium1_.jpg,
// hall_plans.png). Floor 01 to 02 is the plan's own stair prop; floors 02 to 04 repeat it.
import type { Parts } from "./parts";
import { LEVELS, ROOF, WEST, WEST_COLUMNS } from "./plan";
import { stairPieces, type Stair } from "../../interior/stair";

const WHITE = 0xf4f4f1, BRICK = 0x9a5a3e, STEP = 0xdcdad4, RAIL = 0x6d7478;
// props.json, ENG/F01 stair: up towards -z beside the brick, back towards +z beside the hall
const STAIR: Stair = {
  runs: [{ x: -163.7, z: -273.76, rot: Math.PI, w: 2.51, d: 2.92, n: 11 }, { x: -160.94, z: -273.29, rot: 0, w: 2.31, d: 2.05, n: 8 }],
  pads: [{ x: -163.7, z: -276.22, rot: 0, w: 2.51, d: 2, after: 0 }, { x: -160.94, z: -275.32, rot: 0, w: 2.31, d: 2, after: 0 },
    { x: -162.27, z: -276.22, rot: 0, w: 0.35, d: 2, after: 0 }, { x: -160.95, z: -271.32, rot: 0, w: 2.31, d: 1.9, after: 1 }],
};
const Z0 = -281.5, Z1 = -270.3, BACK = -164.9;

export function west(s: Parts) {
  s.wall(BRICK, BACK, Z0, BACK, Z1, 4, ROOF);
  s.wall(BRICK, BACK, Z0, WEST, Z0, 4, ROOF);
  s.wall(BRICK, BACK, Z1, WEST, Z1, 4, ROOF);
  for (const y of [...LEVELS.slice(1), ROOF]) s.box(WHITE, WEST - 0.25, y - 0.6, Z0, WEST + 0.25, y, Z1);
  for (const [x, z] of WEST_COLUMNS) s.column(WHITE, x, z, 0, ROOF, 0.22);
  for (const k of [1, 2]) for (const p of stairPieces(STAIR, 4))
    s.tilted(p.part === "rail" ? RAIL : STEP, p.x, 4 * k + p.y, p.z, p.w, p.h, p.d, (p.pitch ?? 0) * Math.cos(p.rot ?? 0));
}
