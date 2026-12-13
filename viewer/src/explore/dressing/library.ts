// TFDL's learning commons: room 151, two storeys high behind glass, 150 under the gallery, and gallery 260 over it.
// Plan: the outlines. Photos (kasian_4, ucal_studying_001, see docs/explore.md): the glass and the open gallery edge.
import { hollow } from "../indoor/tallData.ts";
import type { Dressing, P } from "./dressing.ts";
import { glazing } from "./shapes.ts";

const F01 = "TFDL/F01", F02 = "TFDL/F02";
const TOP = 8;
/** Outer wall: the north-west face, the west corner, the west face, the slanted south glass and the west side of the entrance. */
const GLASS: P[] = [[-5.6, 2.8], [-45.8, 25.72], [-36.45, 48.06], [-8.28, 54.22], [-4.56, 63.14]];
/** The gallery's open edge, from the north-west glass to the grand stair 151Y. */
const GALLERY: P[] = [[-37.72, 21.24], [-37.39, 21.82], [-26.12, 48.8], [-15.62, 51.09]];
/** The hole in floor 02: the strip along the west and south glass and the entrance hall, one open space. */
const VOID: P[] = [...GALLERY, [-15.57, 51.19], [-3.18, 53.9], [-2.62, 51.36], [-1.07, 51.69], [2.71, 60.78], [-1.66, 62.61], [-1.88, 62.08],
  [-4.4, 63.14], [-8.23, 54.13], [-36.35, 47.99], [-45.64, 25.78]];
/** Beside the stair and the entrance hall, floor 02 is open too (corridor 266Z and stair 251Y in the plan). */
const LANDING: P[] = [[-15.62, 51.09], [-15.57, 51.19], [-3.18, 53.9], [-2.62, 51.36], [-1.07, 51.69], [2.71, 60.78]];

export const library: Dressing = {
  levels: { [F01]: 0, [F02]: 4 },
  edges: [
    { floors: [F01, F02], line: GLASS, kind: "glass" },
    { floors: [F02], line: GALLERY, kind: "rail" },
    { floors: [F02], line: LANDING, kind: "rail" },
  ],
  // the plan's hole in floor 02 as a whole: the script's two spaces leave out the narrow strip that joins them
  spaces: (all) => [hollow(F01, TOP, VOID, [F02]), ...all.filter((s) => s.floor !== F01 || s.rings[0].some(([, z]) => z > 70))],
  obstacles: () => [],
  draw(s, g) {
    glazing(s, g, GLASS, 0, TOP, [2, 4, 6]);
  },
};
