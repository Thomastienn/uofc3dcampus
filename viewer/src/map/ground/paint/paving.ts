// The campus squares as the City aerial of Sep 2026 shows them: paving OpenStreetMap lacks, and the dark bands of slabs across the wide walks.
// World metres. Pure: bake/ground.ts lays the one, osmGround.ts the other.
import type { Point } from "../../../../../schema/floorplan";
import { inside } from "../../../geometry.ts";

/** Paving the map had as lawn. It runs on under the roads and walks, which lie over it. */
export const PAVED: Point[][] = [
  // from the Science Theatres walk round the MacEwan Hall loop to the square by the library block
  [[-143, -151], [-122, -152.5], [-126, -148], [-129.5, -144], [-130.5, -138], [-129.5, -132], [-127, -124], [-124.8, -118], [-120, -108], [-113, -111.5], [-108.3, -101.5], [-114.5, -99],
    [-115, -86], [-132, -86], [-131, -92], [-130, -100], [-134, -110], [-141, -117], [-150, -121.5], [-160, -124], [-160, -127], [-152, -127.7], [-147, -131], [-145.5, -136], [-143.7, -144]],
  // MacEwan Student Centre, north door
  [[-168, -65.5], [-150, -75.3], [-144, -74], [-142, -70], [-145, -64], [-143, -60], [-150, -52], [-160, -50], [-161, -61], [-166, -62.5]],
  // the court behind MacEwan Hall, east of the library block
  [[-46, -112], [-49.2, -111], [-49.6, -106], [-52, -102.7], [-57.5, -100.6], [-59.8, -98.5], [-59.7, -97], [-56.5, -97], [-55, -95], [-54.8, -82], [-47.5, -82], [-47.5, -99], [-48.5, -99.5], [-47.8, -104]],
  [[-196, -240], [-190.5, -240], [-190, -229], [-194, -226], [-199, -234.5]], // under picnic tables
  // the wide walk from 32 Avenue
  [[-60.5, -369], [-54.5, -367], [-62, -350], [-69, -331.5], [-73.5, -326], [-81, -325], [-76, -335], [-73.6, -340], [-74, -343], [-72.5, -345.5], [-66, -349], [-64, -355]],
  [[88.8, 337.2], [91.6, 336.7], [91.7, 337.3], [88.9, 337.9]], // a bare slab between two lots
];

/** Where the bands are: how far they turn from east to north (degrees), and the outline. What is not paved in it stays bare. */
const BANDED: [turn: number, ring: Point[]][] = [
  [0, [[-160, -230], [-123, -230], [-123, -213], [-126, -203], [-134, -189], [-143, -187], [-140, -177], [-121, -177], [-117, -170], [-129, -151], [-131, -141], [-144, -141], [-147, -176], [-152, -190], [-150, -215]]],
  [0, [[-138, -137], [-131, -139], [-129.5, -132], [-127, -124], [-120, -108], [-113, -111.5], [-108.3, -101.5], [-114.5, -99], [-115, -86], [-132, -86], [-130, -110], [-137, -119]]],
  [0, [[-24, -317], [36, -318], [50, -316], [40, -308], [30, -300], [28, -282], [-20, -282], [-22, -300]]],
  [0, [[-60.5, -368], [-54.5, -367], [-62, -350], [-69, -331.5], [-73.5, -326], [-60, -325], [-64, -317], [-83, -316], [-100, -318], [-100, -325], [-81, -325], [-76, -335], [-73.6, -340], [-73, -345], [-66, -349]]],
  [30, [[-20, -50], [-3, -56], [2, -47], [-9, -36], [-6, -28], [4, -27], [12, -22], [18, -13], [27, -12], [20, 5], [-5, -8], [-45, 14], [-51, 28], [-44, 48], [-36, 52], [-18, 57], [-18, 72], [-47, 68], [-47, 54], [-58, 34], [-56, 20], [-62, 5], [-56, -12], [-45, 0], [-20, -10], [-15, -25]]],
  [30, [[-86, 66], [-81, 66], [-70, 92], [-74, 100], [-65, 112], [-72, 112], [-88, 108], [-79, 98], [-78, 88]]],
  [30, [[-110, 11], [-100, 12], [-86, 20], [-83, 28], [-104, 42], [-112, 42], [-110, 30], [-116, 20]]],
  [30, [[-168, 50], [-155, 44], [-148, 62], [-165, 70]]],
];
const PERIOD = 1.8, DARK = 0.8, COLUMN = 8, STEP = 0.5; // m: from band to band, a band's depth, where the next set is laid half a period on; how finely their ends are cut

/** The bands, cut to what `paved` takes. */
export function bands(paved: (p: Point) => boolean): Point[][] {
  return BANDED.flatMap(([turn, ring]) => {
    const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180), out: Point[][] = [];
    const at = (a: number, b: number): Point => [a * c + b * s, b * c - a * s]; // a along the bands, b across
    const as = ring.map(([x, z]) => x * c - z * s), bs = ring.map(([x, z]) => x * s + z * c);
    const on = (a: number, b: number) => [b, b + DARK].every((v) => { const p = at(a, v); return inside(p, ring) && paved(p); });
    for (let col = Math.floor(Math.min(...as) / COLUMN); col * COLUMN < Math.max(...as); col++)
      for (let b = Math.floor(Math.min(...bs) / PERIOD) * PERIOD + (col % 2 ? PERIOD / 2 : 0); b < Math.max(...bs); b += PERIOD)
        for (let a = col * COLUMN, from: number | null = null; a <= (col + 1) * COLUMN; a += STEP) {
          const ends = a === (col + 1) * COLUMN || !on(a + STEP, b);
          if (on(a, b)) from ??= a;
          if (from !== null && ends) { if (a > from) out.push([at(from, b), at(a, b), at(a, b + DARK), at(from, b + DARK)]); from = null; }
        }
    return out;
  });
}
