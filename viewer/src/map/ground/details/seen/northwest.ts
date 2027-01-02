// What the City aerial of Sep 2026 and photos show in the northwest of the campus (x -600..-240, z -400..-100), on top of the four first files.
// Sources: models/_details/refpack/northwest.md.
import { worldToLatLon } from "../../../../campus/model.ts";
import type { Item } from "../../furniture.ts";
import type { DetailKind, Spot } from "../kinds.ts";

/** Kinds of models/_props at [x east, z south, bearing] in world metres. */
const put = (kind: string, ...at: [number, number, number][]): Item[] => at.map(([x, z, dir]) => ({ kind, at: worldToLatLon(x, z), dir }));
/** The same for details; a fourth number is `up`. */
const spots = (kind: DetailKind, ...at: [number, number, number, number?][]): Spot[] => at.map(([x, z, dir, up]) => ({ kind, at: [x, z], dir, ...(up && { up }) }));

/** Kinds of models/_props, [lat, lon], drawn at every level with scenery. */
export const NORTHWEST_FURNITURE: Item[] = [
  // Collegiate Boulevard median: the lights have two arms, so a second one back to back with the City's; two stood 2 m off (outdoor.ts DROPPED)
  ...put("road_lamp_black", [-526.1, -357.4, 94.8], [-526.7, -311.5, 89.8], [-526, -266.3, 90], [-526, -266.3, 270], [-526, -220.2, 90], [-526, -220.2, 270],
    [-524.6, -175.2, 268.8], [-518.3, -130.3, 254.7]),
  // Collegiate Place, west kerb: two-armed lights too
  ...put("road_lamp_black", [-299.6, -282.8, 89.6], [-297.4, -248.2, 90], [-297.4, -248.2, 270], [-297.4, -214.8, 90], [-297.4, -214.8, 270],
    [-297.8, -172.6, 90], [-297.8, -172.6, 270]),
  // Lot 11: lights in the planted strips between the rows
  ...put("road_lamp_black", [-469.8, -261.5, 0], [-469.8, -218, 0], [-469.8, -174.2, 0], [-422.1, -304.4, 0], [-422.1, -261.5, 0], [-422.1, -218.2, 0], [-422.1, -174.5, 0]),
  // Lot 12: the same, and along its west edge, arms over the lane
  ...put("road_lamp_black", [-349.5, -304.2, 0], [-320.3, -304.2, 0], [-349.3, -261.2, 0], [-320.7, -261.2, 0], [-349.2, -218.3, 0], [-320.8, -218.3, 0],
    [-383.2, -304.4, 90], [-383.2, -275.5, 90], [-383.2, -247, 90], [-383.2, -218.3, 90], [-383.2, -190, 90]),
  // Lot 10 by its pay station (two arms), the lot south of University Avenue, the turnaround north of CCIT
  ...put("road_lamp_black", [-583.7, -130.3, 0], [-583.7, -130.3, 180], [-456.7, -104.5, 345], [-420.6, -115.8, 345], [-306.8, -302.2, 90]),
  // 32 Avenue, south side
  ...put("road_lamp", [-591.3, -370.2, 0]),
  // Path lamps west of Crowsnest Hall, by the exit of Lot 11, and at the 32 Avenue corner
  ...put("lamp", [-385.7, -156.8, 90], [-385.8, -144.6, 90], [-382.8, -122.7, 270], [-402.4, -151.8, 270], [-506.6, -362.6, 300]),
  // Pay stations of Lot 11 (east side) and Lot 10, the same glass shelter as the one south of them
  ...put("pay_shelter", [-396.6, -253.1, 270], [-570.6, -127.2, 180], [-661.2, -127.3, 180]),
  // Bins on the grass at path corners
  ...put("bin_single", [-504.4, -363.3, 330], [-387.9, -130.6, 180], [-500.9, -126.9, 180]),
  ...put("bin_twin", [-305.1, -347.8, 90]),
  // Crowsnest Hall: the long waste station where the paths meet, the yellow grit box by the west doors
  ...put("waste_basket", [-390.2, -125.9, 0]),
  ...put("grit_box", [-375.7, -114.1, 270]),
  // Corner of Collegiate Boulevard and University Avenue: the tall directory board by the path
  ...put("info_board", [-544.9, -108, 318]),
];

/** Kinds of models/_details, world metres. */
export const NORTHWEST: Spot[] = [
  // University Avenue at Lot 11: flexible posts between the two lanes, west to east
  ...spots("lane_post", [-471.9, -130.3, 70], [-471.2, -130.8, 70], [-469.5, -131.5, 70], [-467.9, -132.1, 70], [-466.2, -132.7, 70], [-464.4, -133.3, 70],
    [-462.7, -134, 70], [-461, -134.5, 70], [-459.3, -135.2, 70], [-457.6, -135.8, 70], [-455.9, -136.3, 70], [-454.2, -136.8, 70], [-452.4, -137.4, 70],
    [-450.7, -138, 70], [-449.3, -137.6, 70], [-447.4, -138.1, 70], [-446.2, -138.6, 80], [-445.6, -138.7, 80], [-443.3, -139.6, 85], [-441.1, -139.7, 90],
    [-439, -139.8, 90], [-437, -139.9, 90], [-434.9, -140, 90], [-432.7, -140.1, 90], [-430.5, -140.4, 80], [-428.6, -140.7, 80], [-426.5, -141.2, 80]),
  // the signal at the head of that row
  ...spots("lane_signal", [-446.7, -138.7, 80]),
  // and the sign on the concrete pad beside them
  ...spots("panel_info", [-451, -144.1, 160]),
  // Collegiate Boulevard: orange banners on the median's lights, facing the traffic
  ...spots("banner_pair", [-526.1, -357.4, 180, 2.6], [-526.7, -311.5, 180, 2.6], [-526, -266.3, 180, 2.6], [-526, -220.2, 180, 2.6], [-524.6, -175.2, 180, 2.6], [-518.3, -130.3, 165, 2.6]),
  // white two-sided boards on the median and by the 32 Avenue corner
  ...spots("sign_box", [-526, -205.5, 180], [-551.5, -363.4, 180], [-541.6, -173.5, 180]),
  // Collegiate Boulevard, west side: the road sign on two posts
  ...spots("sign_posts", [-541.3, -213.9, 0]),
  // Collegiate Boulevard, west side: the white wall on its paved corner, the solar-powered sign
  ...spots("sign_wall", [-544, -289.4, 36]),
  ...spots("sign_solar", [-541.2, -265.9, 0]),
  // Lot 10: the frame over its entry, yellow blocks between the lanes in and out and along the end of the front rows
  ...spots("lot_gantry", [-614.2, -106.5, 180]),
  ...spots("curb_yellow", [-615, -124.5, 180], [-611.7, -124.5, 180], [-608.5, -124.5, 180], [-611.9, -121.2, 90], [-611.9, -117.9, 90], [-611.9, -114.6, 90]),
  // the university's name wall at 32 Avenue
  ...spots("sign_gate", [-597.7, -360.9, 313]),
  // North of CCIT: the long container in the fenced yard; west of Crowsnest Hall: the pale hut of a container's size beside the path
  ...spots("container_grey", [-295.7, -324.2, 180], [-390.5, -154, 90]),
  // the grating of a shaft by the path north of CCIT
  ...spots("air_shaft", [-273.5, -352.5, 15]),
  // Lot 12: the concrete tub at the end of the planted strip
  ...spots("tub_concrete", [-314.2, -282.7, 0]),
  // Flat square lids on the grass and the paving
  ...spots("lid_square", [-384.8, -205.4, 0], [-381, -170, 0], [-492.1, -107.7, 20]),
];
