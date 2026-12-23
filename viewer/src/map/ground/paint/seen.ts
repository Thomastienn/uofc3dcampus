// Road paint read off the 2026 Esri aerials (9 cm a pixel), for what the OSM tags leave out. Positions in world metres. Pure data.
import type { Point } from "../../../../../schema/floorplan";

export type Centre = "none" | "broken" | "solid" | "double";
/** A red kerb, a fire lane: the side of the way as drawn, from one point to another (else all along). */
interface Red { side: "left" | "right"; from?: Point; to?: Point }
/** By OSM way: how its middle is painted; its red kerbs. */
export const SEEN: Record<string, { centre?: Centre; red?: Red[] }> = {
  "way/4609300": { centre: "broken" }, // University Court
  "way/19149630": { centre: "broken" }, // the lane with two speed bumps, east side
  "way/26787070": { centre: "none" },
  "way/605119735": { centre: "none", red: [{ side: "left" }] },
  "way/458251444": { centre: "none" }, // Campus Drive past Campus Gate
  "way/4928396": { centre: "solid" }, // Campus Gate
  "way/458251441": { centre: "double" },
  "way/458251442": { centre: "double" },
  "way/177363927": { centre: "solid" }, // Physical Plant Road
  "way/18988493": { centre: "solid" }, // 24 Street
  "way/4609303": { centre: "solid" }, // University Gate
  "way/533934368": { centre: "none", red: [{ side: "left" }] },
  "way/95030939": { centre: "solid" }, // University Way
  "way/4790311": { centre: "broken" }, // Unwin Road
  "way/4822821": { centre: "broken" }, // 23 Avenue
  "way/199427804": { centre: "solid" }, // 37 Street
  "way/197731364": { centre: "solid" },
  "way/248422230": { centre: "solid" }, // University Avenue
  "way/476594741": { centre: "solid" },
  "way/53187908": { centre: "double" }, // 40 Avenue
  "way/1458949989": { centre: "double" },
  "way/828524244": { centre: "double" }, // Brentwood Road
  "way/1001862040": { centre: "double" },
  "way/1270576381": { centre: "double" },
  "way/1270576382": { centre: "double" },
  "way/1270576383": { centre: "double" },
  "way/272968564": { red: [{ side: "right", from: [-146.9, -122], to: [-222, -84] }, { side: "left", from: [-176.3, -111.7], to: [-153.7, -80.9] }] }, // MacEwan Hall loop
  "way/35961874": { centre: "none", red: [{ side: "right" }] }, // 500 Campus Place
};

/** Arrows no turn:lanes tag gives: where, bearing traffic goes (degrees), OSM turn value, colour. */
export const ARROWS: [x: number, z: number, bearing: number, turn: string, color: "white" | "yellow"][] = [
  // MacEwan Hall loop
  [-223.1, -106.7, 270, "through", "white"], [-146.6, -113.7, 290, "through", "white"], [-134.2, -93.5, 10, "through", "white"], [-159.4, -70.3, 55, "through", "white"],
  [-174.8, -63.8, 80, "through", "white"], [-197.9, -71.1, 115, "through;slight_left", "white"], [-218.3, -85, 125, "through", "white"], [-211.5, -99.1, 270, "through", "white"],
  [-188.1, -76.2, 60, "through", "white"], [-162.8, -77.3, 120, "through", "white"],
  // Campus Drive south of the bus terminal, and the car park beside it
  [162.8, 262.7, 150, "through", "white"], [165.8, 259.3, 335, "right", "white"], [175.4, 276.2, 335, "right", "white"], [157.5, 232.7, 340, "through", "yellow"], [146.5, 214, 340, "through", "yellow"],
];

/** White lines of their own: the MacEwan Hall loop's drop-off lane and the marks between its parking spaces. */
export const LINES: Point[][] = [
  [[-190.7, -68.9], [-182.5, -66], [-174.8, -65.5], [-165.2, -68.7]],
  ...[0, 1, 2, 3, 4, 5, 6].map((i): Point[] => [[-199.6 + 5.97 * i, -114 - 0.94 * i], [-199.2 + 5.97 * i, -111.6 - 0.94 * i]]),
];

/** Hatched kerbs, on the side of the way that a and b are on: the bus terminal's no-parking strip and its lettering. */
export const KERBS: { way: string; a: Point; b: Point; wide: number; words: { at: Point; text: string }[] }[] = [
  { way: "way/4609305", a: [180.5, 229.5], b: [204, 169.5], wide: 2.6, words: [{ at: [190.5, 223.8], text: "BUS ZONE" }, { at: [213, 205], text: "BUS ZONE" }] },
];

/** Accessible spaces OSM lacks (bearing: the way a car noses in) and the hatched boxes beside them. */
export const ACCESSIBLE: [x: number, z: number, bearing: number][] = [[228.8, 224.8, 330], [234.5, 221.7, 330]];
export const HATCHED: Point[][] = [[[229, 221], [230.8, 225.5], [234, 224], [232.2, 219.8]]];
