// Rooms whose furniture is known from photos (docs/research/places.md), furnished by roomProps.ts.
// World metres. Only objects the photos show; positions are about +/-3 m and counts are chosen to fit.
import type { Point } from "../../../schema/floorplan";

/** Eating areas with long parallel rows of tables with fixed stools, by building and room. */
export const LONG_ROWS = new Set(["MSC 249", "MSC 294C", "MH 215"]);

type Model = "stool_table" | "cafe_table" | "high_table" | "steel_counter" | "planter" | "palm" | "indoor_tree";
/** Model, x, z, rot. */
export type Spot = [Model, number, number, number];

const BED = 1.6, OFF = 0.85; // m, planting bed length, and its centre from the wall

/** Beds end to end along the wall from a to b, with a tall plant in the beds listed; the room is to the (dz, -dx) side.
 *  The photos show a few trees and a palm among low planting; which beds hold them is not known. */
function planting([ax, az]: Point, [bx, bz]: Point, tall: Record<number, Model>): Spot[] {
  const l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l;
  return Array.from({ length: Math.floor(l / BED) }, (_, i) => {
    const t = (i + 0.5) * BED;
    return [tall[i] ?? "planter", ax + tx * t + tz * OFF, az + tz * t - tx * OFF, Math.atan2(tz, -tx)];
  });
}

/** By floor id: a point inside the room, and what stands in it. */
export const PHOTO_ROOMS: Record<string, { in: Point; spots: Spot[] }> = {
  // eating area: low tables to the west, high tables to the north-east, one stainless counter to the south
  "EEEL/F01": {
    in: [16, -339.1],
    spots: [
      ...[[10.4, -343.2], [13.2, -343.2], [10.4, -336.2], [13.2, -336.2]].map(([x, z]): Spot => ["cafe_table", x, z, 0]),
      ...[[15.3, -343], [19.3, -343], [21.7, -343], [15.3, -340.6], [19.3, -340.7]].map(([x, z]): Spot => ["high_table", x, z, 0]),
      ["steel_counter", 15.3, -334.2, 0],
    ],
  },
  // eating area KNA 102D by Good Earth: square tables with four attached swivel stools, one row along the narrow west part
  "KNA/F01": {
    in: [-196, 74],
    spots: [[-203.5, 66.5], [-202.4, 68.4], [-201.3, 70.3], [-200.2, 72.2], [-199.1, 74.1], [-198, 76], [-197.2, 73], [-196.1, 74.9],
      [-195, 76.8], [-195.3, 71.9], [-194.2, 73.8], [-193.1, 75.7]].map(([x, z]): Spot => ["stool_table", x, z, Math.PI / 6]),
  },
  // Administration atrium (AD 109): planting along both long walls
  "AD/F01": {
    in: [199.2, -19.1],
    spots: [...planting([184.7, -32.7], [203.2, -0.7], { 3: "indoor_tree", 14: "indoor_tree" }),
      ...planting([214.1, -4.9], [194.4, -38.6], { 6: "palm", 17: "indoor_tree" })],
  },
};
