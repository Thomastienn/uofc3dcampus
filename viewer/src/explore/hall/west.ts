// The west end: stair 120Y behind a white frame with two inner columns, brick behind (ad_Schulich-Atrium1_.jpg,
// hall_plans.png). Each floor that is drawn has its own stair prop; `flights` stands in for those of floors 02 and 03 while they are not.
import type { Parts } from "./parts";
import { COURT_WEST, LEVELS, ROOF, WEST, WEST_COLUMNS } from "./plan";
import { stairPieces, type Stair } from "../../interior/stair";

const WHITE = 0xf4f4f1, BRICK = 0x9a5a3e, STEP = 0xdcdad4, RAIL = 0x6d7478;
// props.json, ENG/F02 stair, which floor 03 repeats: up towards -z beside the brick, back towards +z beside the hall
const STAIR: Stair = {
  runs: [{ x: -163.42, z: -273.81, rot: Math.PI, w: 1.68, d: 3.62, n: 13 }, { x: -161.24, z: -273.74, rot: 0, w: 1.66, d: 3.51, n: 13 }],
  pads: [{ x: -163.39, z: -276.62, rot: Math.PI, w: 1.68, d: 2, after: 0 }, { x: -161.23, z: -276.5, rot: Math.PI, w: 1.66, d: 2, after: 0 },
    { x: -162.3, z: -276.61, rot: Math.PI, w: 0.51, d: 2, after: 0 }],
};
const Z0 = -281.5, Z1 = -270.3, BACK = -164.9;

/** `under`: what stands in for floor 01, and `own` for floors 02 to 04, while they are not drawn. People walk through the sides of the stair there. */
export function west(s: Parts, under: Parts, own: Parts[]) {
  under.floor(0xc6c7c3, BACK, Z0, COURT_WEST, -266.7, 0); // corridor 115Z and the foot of the stair
  under.wall(BRICK, BACK, Z0, BACK, Z1, 0, 4);
  s.wall(BRICK, BACK, Z0, BACK, Z1, 4, ROOF);
  for (const [i, p] of own.entries()) for (const z of [Z0, Z1]) p.wall(BRICK, BACK, z, WEST, z, LEVELS[i + 1], LEVELS[i + 2] ?? ROOF);
  for (const y of [...LEVELS.slice(1), ROOF]) s.box(WHITE, WEST - 0.25, y - 0.6, Z0, WEST + 0.25, y, Z1);
  for (const [x, z] of WEST_COLUMNS) s.column(WHITE, x, z, 0, ROOF, 0.22);
}

/** The stair up from the floor at height `y`. */
export function flights(s: Parts, y: number) {
  for (const p of stairPieces(STAIR, 4))
    s.tilted(p.part === "rail" ? RAIL : STEP, p.x, y + p.y, p.z, p.w, p.h, p.d, (p.pitch ?? 0) * Math.cos(p.rot ?? 0));
}
