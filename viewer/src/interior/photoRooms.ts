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

/** By floor id: a point inside the room, and what stands in it; `open`: the spots may stand on the graph's walking lines,
 *  which in a room with many doors fan out over the whole floor. */
export const PHOTO_ROOMS: Record<string, { in: Point; spots: Spot[]; open?: boolean }> = {
  // eating area: low tables to the west, high tables to the north-east, one stainless counter to the south
  "EEEL/F01": {
    in: [16, -339.1],
    spots: [
      ...[[10.4, -343.2], [13.2, -343.2], [10.4, -336.2], [13.2, -336.2]].map(([x, z]): Spot => ["cafe_table", x, z, 0]),
      ...[[15.3, -343], [19.3, -343], [21.7, -343], [15.3, -340.6], [19.3, -340.7]].map(([x, z]): Spot => ["high_table", x, z, 0]),
      ["steel_counter", 15.3, -334.2, 0],
    ],
  },
  // eating area KNA 102D by Good Earth: rows of square tables with four attached swivel stools [Good Earth Kinesiology
  // photo, 2025], three by three over its wide south part on a 2.2 m pitch; the narrow west part is a passage
  "KNA/F01": {
    in: [-196, 74],
    open: true,
    spots: [[-198.9, 72.6], [-197.8, 74.5], [-196.7, 76.4], [-197, 71.5], [-195.9, 73.4], [-194.8, 75.3], [-195.1, 70.4], [-194, 72.3],
      [-192.9, 74.2]].map(([x, z]): Spot => ["stool_table", x, z, Math.PI / 6]),
  },
  // Administration atrium (AD 109): planting along both long walls
  "AD/F01": {
    in: [199.2, -19.1],
    spots: [...planting([184.7, -32.7], [203.2, -0.7], { 3: "indoor_tree", 14: "indoor_tree" }),
      ...planting([214.1, -4.9], [194.4, -38.6], { 6: "palm", 17: "indoor_tree" })],
  },
};
