// The ground as the City aerial of Sep 2026 shows it, where OpenStreetMap lacks something or has it otherwise. Pure: bake/ground.ts draws it, bake/kerbs.ts sets its kerbs.
import { worldToLatLon } from "../../../campus/model.ts";
import type { Point } from "../../../../../schema/floorplan";
import type { OsmGround, Site } from "../osmGround.ts";
import { BED_AREAS } from "./beds.ts";
import { CENTRE, CENTRE_FELLED, CENTRE_PAVED, wayDown } from "./centre.ts";
import { CHECKED, CHECKED_FELLED, mended, undomed } from "./checked.ts";
import { EAST, EAST_FELLED, overCourt } from "./east.ts";
import { resurfaced } from "./surfaces.ts";
import { WEST, WEST_FELLED, WEST_PAVED } from "./west.ts";

const ring = (r: Point[]) => [...r, r[0]].map(([x, z]) => worldToLatLon(x, z));
/** The map with what each strip adds. Squares are paving, which no kerb runs round. */
export const patched = <D extends Pick<OsmGround, "areas" | "lines">>(osm: D): D => ({ ...osm, lines: mended(resurfaced(overCourt(wayDown(osm.lines)))),
  areas: [...undomed(osm.areas), ...BED_AREAS, ...CENTRE, ...WEST, ...EAST, ...CHECKED, ...[...CENTRE_PAVED, ...WEST_PAVED].map((r) => ({ kind: "plaza" as const, rings: [ring(r)] }))] });
/** Where trees of the 2020 LiDAR are gone, or were a bin or a climbing frame. */
export const FELLED: Site = { earth: [], felled: [CENTRE_FELLED, WEST_FELLED, ...EAST_FELLED, ...CHECKED_FELLED].map(ring) };
