// What a last check against the City aerial of Sep 2026 found missing in yards and squares all over the campus. Sources: models/_details/refpack/checked.md.
import { worldToLatLon } from "../../../../campus/model.ts";
import type { Item } from "../../furniture.ts";
import type { DetailKind, Spot } from "../kinds.ts";

/** [x, z, bearing], world metres. */
const put = (kind: string, ...at: [number, number, number][]): Item[] => at.map(([x, z, dir]) => ({ kind, at: worldToLatLon(x, z), dir }));
/** The same for details; a fourth number is `up`. */
const spots = (kind: DetailKind, ...at: [number, number, number, number?][]): Spot[] => at.map(([x, z, dir, up]) => ({ kind, at: [x, z], dir, ...(up && { up }) }));
/** n of them from a on, each (dx, dz) from the last. */
const row = (kind: DetailKind, dir: number, [x, z]: number[], [dx, dz]: number[], n: number): Spot[] => spots(kind, ...Array.from({ length: n }, (_, i): [number, number, number] => [x + i * dx, z + i * dz, dir]));

/** m: the floor of EEEL's yard, in its model, over the ground. */
const FLOOR = 0.58;

/** Kinds of models/_props, [lat, lon], drawn at every level with scenery. */
export const CHECKED_FURNITURE: Item[] = [
  ...put("boulder_pale", [231.6, 203.1, 20], [233.8, 205.2, 80], [232, 206.3, 130]), // in the lawn south of Education
  ...put("bike_rack", [328.8, 110.8, 329.5]), // the row of hoops north of Mathison Hall goes on west of the mapped rack
  ...put("bollard_steel", [266.6, 49.7, 57], [267.8, 51.5, 57], [268.9, 53.3, 57]), // before the round service box of Professional Faculties, which its model draws
  // the compound in the north of Lot 10: bent pipes and timber kept along its fence
  ...put("pipe_stack", [-667.6, -326.2, 90]), ...put("lumber_stack", [-669.5, -341.9, 0]),
  ...put("pipe_stack", [-641.3, 323.5, 90], [-639.3, 323.5, 90], [-640.3, 329.5, 90]), // the heating plant's yard, south of the stack
];
export const CHECKED: Spot[] = [
  // EEEL's yard: the dock with its two lifts and steps, orange bins along its walls
  ...spots("dock_lifts", [107.1, -358.4, 180, FLOOR]), ...spots("bin_orange", ...[0, 1, 2, 3, 4].map((i): [number, number, number, number] => [99.55, -363.1 + 0.97 * i, 90, FLOOR]), [111.5, -361.6, 270, FLOOR]),
  ...spots("sign_blank", [97.7, 291.9, 180], [256.9, 354.1, 180], [127.4, 188.5, 150], [-538.2, -145.7, 180]), // small signs known by their shadows only
  ...spots("light_well", [394.45, 106.2, 154]), // the square east of Mathison Hall
  ...spots("slab_upright", [-154.6, 26.1, 218]), // on the patio by MacEwan Student Centre
  // seen from above only, their use not known (models/_details/refpack/plain.md)
  ...spots("box_plain", [-412.6, -44.3, 0], [-270.4, 170, 0], [189.1, -244.2, 0]), ...spots("cover_green", [113.3, -148.1, 138]), ...spots("cover_red", [108.3, -146, 0]), ...spots("marker_white", [258.1, 352.1, 0]),
  ...spots("sign_blank", [199.2, -245.4, 0]), ...spots("post_low", [198.4, -245.7, 0], [199.9, -245.7, 0], [201, -245.1, 0]), // before the accessible stalls
  // Lot 10: trailers along its north edge, one in the next row; the compound's container, carts and racks, the yellow kerbs round it
  ...spots("trailer_flat", [-654.5, -340.3, 180], [-647.5, -341.2, 180], [-644.1, -340.3, 180], [-640.5, -341.6, 180], [-635.9, -341.9, 180], [-658.7, -328.9, 0]),
  ...spots("container_grey", [-668.6, -308.3, 90]), ...spots("cart_blue", [-667.6, -317.3, 0], [-666.3, -317.5, 0]),
  ...spots("pallet_stack", [-700.9, -339.2, 90], [-700.9, -336, 90], [-698.9, -336, 90], [-700.9, -331.6, 90], [-700.9, -329.2, 90]),
  ...row("curb_yellow", 90, [-703.5, -341.3], [0, 3.5], 3), ...row("curb_yellow", 90, [-703.5, -321.8], [0, 3.5], 3), ...row("curb_yellow", 90, [-663.6, -341.3], [0, 3.5], 4),
  ...row("curb_yellow", 90, [-663.6, -321.5], [0, 3.5], 3), ...row("curb_yellow", 0, [-690.7, -305.7], [3.4, 0], 8),
  // the heating plant's yard: a pale cabin, two grey boxes, a green one
  ...spots("plant_box", [-645.4, 300.6, 0]), ...spots("transformer_box", [-642.4, 299.2, 0], [-639.6, 300.2, 0], [-643, 317.4, 25]),
  ...spots("trailer_flat", [-323.9, 341.8, 278]), // a dark trailer of scrap on the lawn by Aurora Hall
];
