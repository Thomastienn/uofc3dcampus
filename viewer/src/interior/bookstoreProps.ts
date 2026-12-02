// The UCalgary Bookstore (MSC 170): its own fit-out, from models/_interior/build_bookstore.py. Only fixture types seen in
// imagery of the store; positions approximate and unseen areas left bare. Evidence: docs/research/bookstore.md. Pure.
import type { Point } from "../../../schema/floorplan";
import type { Place } from "../map/places.ts";
import type { Kit } from "./foodProps.ts";
import type { Frame } from "./placeProps.ts";

/** The main entrance (middle door of its three on the plans), its front out of the store. Below, u = metres to the right
 * of someone walking in, v = metres into the store. */
export const ENTRANCE: Frame = { x: -132, z: 15.8, ux: 0.504, uz: 0.864 };

/** Footprint [across, deep] of the build_bookstore.py models, m. */
export const BOOK_SIZE: Record<string, [number, number]> = {
  bk_gate: [0.14, 0.52], bk_checkout: [1.8, 0.7], bk_desk: [1.8, 0.7], bk_baskets: [0.5, 0.4], bk_stanchion: [1.8, 0.32],
  bk_slat_tops: [2, 0.34], bk_slat_caps: [2, 0.34], bk_slat_bags: [2, 0.34], bk_stepshelf: [1.4, 0.8], bk_rack: [1.55, 0.58],
  bk_rack_round: [1.08, 1.08], bk_booktable: [1.4, 0.9], bk_cups: [1.3, 0.7], bk_cube: [1.4, 0.8], bk_bottles: [0.92, 0.5],
  bk_spinner: [0.94, 0.52], bk_slant: [1.8, 0.45], bk_screen: [0.96, 0.44], bk_notebooks: [1.8, 0.7], bk_labcoats: [1.45, 0.56],
};

/** Where a fixture's front looks: out of the entrance, into the store, to the right or to the left. */
const OUT = 0, IN = Math.PI, RIGHT = Math.PI / 2, LEFT = -Math.PI / 2;

type Spot = [model: string, u: number, v: number, front: number];
export const LAYOUT: Spot[] = [
  // left of the entrance: tills along the aisle, round the column, with baskets, queue posts and a wooden desk behind
  ["bk_baskets", -3, 6.2, OUT], ["bk_checkout", -3.9, 8.3, RIGHT], ["bk_checkout", -3.9, 10.2, RIGHT],
  ["bk_checkout", -3.9, 12.1, RIGHT], ["bk_stanchion", -2.4, 9.2, RIGHT], ["bk_stanchion", -2.4, 11.3, RIGHT],
  ["bk_desk", -7.6, 9.5, RIGHT],
  // right of the entrance: shelves on the front wall, drinkware and book tables, service desk, display walls, grey counter
  ["bk_slant", 5.5, -2.2, IN], ["bk_slant", 7.5, -2.2, IN], ["bk_cups", 4.2, 0.4, OUT], ["bk_booktable", 2.8, 5, OUT],
  ["bk_desk", 4.2, 6.5, OUT], ["bk_slat_tops", 4.4, 8.2, OUT], ["bk_checkout", 9.6, 5.8, OUT], ["bk_slat_bags", 11.4, 8, OUT],
  ["bk_spinner", 6.4, 2.2, OUT],
  // east wing: apparel, with caps and tops on the slatwall of the far wall
  ["bk_stepshelf", 10.8, 1.2, LEFT], ["bk_stepshelf", 15.5, 2.5, LEFT], ["bk_stepshelf", 15.5, 6, OUT],
  ["bk_stepshelf", 18.6, 4.2, LEFT],
  ["bk_stepshelf", 10.8, 4.2, LEFT], ["bk_rack_round", 23, 4.8, OUT], ["bk_rack", 19, 7.2, OUT], ["bk_rack", 16.2, 12.4, OUT],
  ["bk_rack_round", 18.9, 12.6, OUT], ["bk_stepshelf", 23, 11.4, LEFT], ["bk_stepshelf", 15.6, 22, OUT],
  ["bk_slat_caps", 25.14, 4.6, LEFT], ["bk_slat_tops", 25.16, 6.7, LEFT], ["bk_slat_caps", 25.19, 8.8, LEFT],
  ["bk_slat_tops", 25.21, 10.9, LEFT], ["bk_slat_bags", 25.24, 13, LEFT], ["bk_slat_tops", 25.26, 15.1, LEFT],
  ["bk_rack", 17, 9.5, OUT], ["bk_rack_round", 19.4, 10, OUT], ["bk_rack", 23, 8.5, RIGHT], ["bk_rack", 16.5, 15, RIGHT],
  ["bk_rack", 19, 15.5, OUT], ["bk_rack_round", 23, 15, OUT], ["bk_stepshelf", 16, 19, OUT], ["bk_rack", 19, 19, OUT],
  // middle: bottle stand in the aisle, green tops behind it, low display tables of boxed goods, a screen
  ["bk_bottles", 0.5, 11.5, OUT], ["bk_rack_round", 1.8, 14.8, OUT], ["bk_cube", -2, 15.8, OUT], ["bk_cube", -2.1, 18.6, RIGHT],
  ["bk_cube", 1.9, 18.4, OUT], ["bk_cube", 1.8, 23.4, LEFT], ["bk_cube", -2, 24.4, OUT], ["bk_cube", 7, 15.4, OUT],
  ["bk_cube", 7.2, 18.8, RIGHT], ["bk_cube", 10.2, 16.6, OUT], ["bk_screen", 2.4, 26.4, OUT], ["bk_rack", 7.5, 23.5, OUT],
  ["bk_rack_round", 10.2, 24.5, OUT], ["bk_cube", -2.1, 21.4, OUT], ["bk_cube", 1.9, 20.9, RIGHT], ["bk_cube", 10, 19.6, OUT],
  ["bk_booktable", 7.3, 12.4, OUT],
  // back: notebooks and supplies, lab coats
  ["bk_notebooks", 1.2, 32, OUT], ["bk_notebooks", 1.2, 34.4, OUT], ["bk_notebooks", 7, 31.5, OUT],
  ["bk_notebooks", 7, 33.9, OUT], ["bk_notebooks", 9.7, 31.5, OUT], ["bk_labcoats", 9.7, 34.8, OUT],
];
/** Sensor pedestals between the entrance doors: in the doorway itself, so not subject to the door clearance. */
const GATES = [-1.1, 0.8];
/** Tills on the counters, screens to the staff: [u, v, front]. */
const TILLS: [number, number, number][] = [[-3.9, 8.3, LEFT], [-3.9, 10.2, LEFT], [-3.9, 12.1, LEFT]];

export function bookstore(k: Kit, p: Place, poly: Point[]) {
  const f = ENTRANCE;
  for (const [model, u, v, front] of LAYOUT) if (k.clear(f, u, -v, poly)) k.put(model, f, u, -v, poly, { turn: front });
  for (const u of GATES) k.put("bk_gate", f, u, -0.8, null);
  for (const [u, v, front] of TILLS) k.put("register", f, u, -v, poly, { y: 1.05, turn: front });
  // red accent on the back wall
  k.put("paint", f, -6.6, -42.05, null, { y: 0, w: 5, h: 2.5, d: 0.06, c: "#9e1b2f" });
  k.header(p, f, -0.2, -0.15, 3);
}
