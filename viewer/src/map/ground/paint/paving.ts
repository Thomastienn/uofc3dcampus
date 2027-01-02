// The campus squares as the City aerial of Sep 2026 shows them: paving OpenStreetMap lacks. World metres. Pure: bake/ground.ts lays it.
import type { Point } from "../../../../../schema/floorplan";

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
