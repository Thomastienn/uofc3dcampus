// All the paint on the campus roads, paths and car parks beyond the crosswalks (../roads.ts), for the ground batch. Pure: osmGround.ts bakes it.
import type { Point } from "../../../../../schema/floorplan";
import { heading, walk, type Lane, type RoadMarks } from "../roads.ts";
import { bump, hatchedKerbs, onLine, pathLine, redKerbs } from "./kerbs.ts";
import { clearOf, lanePaint, LINE, type Band, type Way } from "./lanes.ts";
import { accessible, hatch, marksOn, stallLines, type Stall } from "./lots.ts";
import { ACCESSIBLE, ARROWS, HATCHED, LINES } from "./seen.ts";
import { arcs, strip, type Mark } from "./stripe.ts";
import { arrow, put, square, wheelchair } from "./symbols.ts";

/** The paint's colours (sRGB hex), worn and dusty; the blue no paler, or the ground shader takes it for water (life/nature/kinds.ts). */
export const TONES = { white: 0xd9d8d2, yellow: 0xd8ae4a, blue: 0x5a9ad6, red: 0xa85548 };
const BOX = [51.066, 51.0885, -114.1425, -114.114]; // [lat0, lat1, lon0, lon1]: the main campus, the roads round it and Brentwood station
/** Whether paint is drawn at [lat, lon]. */
export const painted = ([lat, lon]: number[]) => lat > BOX[0] && lat < BOX[1] && lon > BOX[2] && lon < BOX[3];
const REACH = 2.6; // m: lines stop this far from the middle of a crosswalk, at its stop bar

const BESIDE = 8; // m: from a road's edge or a stall to paint that is still its own

export interface PaintDoc {
  ways: Way[];
  /** The city's pathways, as drawn. */
  paths: Point[][];
  crossings: RoadMarks["crossings"];
  lanes: Lane[];
  bumps: Point[];
  stalls: Stall[][];
  /** Outlines of mapped accessible spaces and how many cars each holds. */
  spaces: { ring: Point[]; n: number }[];
  /** A stall's width and depth, m. */
  stall: [number, number];
}

export function groundPaint({ ways, paths, crossings, lanes, bumps, stalls, spaces, stall }: PaintDoc): Mark[] {
  const bands = crossings.flatMap((c): Band[] => {
    const w = walk(c.at, c.dir, lanes);
    return w ? [{ p: c.at, u: [-w.d[1], w.d[0]], reach: REACH, half: w.h }] : [];
  });
  // what was read off an aerial is painted only while the map has its road or car park
  const road = (p: Point) => ways.some((w) => onLine(w.pts, p).d < w.h + BESIDE), lot = (p: Point) => stalls.some((l) => l.some((s) => Math.hypot(s.p[0] - p[0], s.p[1] - p[1]) < BESIDE));
  const lots = [...stalls.flatMap((s) => stallLines(s, ...stall)), ...HATCHED.filter((b) => lot(b[0])).flatMap((b) => hatch(b))];
  return [
    ...lanePaint(ways, bands),
    ...marksOn("road", "white", LINES.filter((l) => road(l[0])).flatMap((l) => strip(l, [0, arcs(l).at(-1)!], LINE))),
    ...ARROWS.filter(([x, z]) => road([x, z])).flatMap(([x, z, b, turn, color]) => marksOn("road", color, put(arrow(turn)!, [x, z], heading(b)))),
    ...marksOn("road", "yellow", [...bumps.flatMap((p) => { const b = bump(p, ways); return b ? [b] : []; }), ...hatchedKerbs(ways)]),
    ...marksOn("road", "red", redKerbs(ways, clearOf(ways, bands))),
    ...marksOn("path", "yellow", paths.flatMap(pathLine)),
    ...marksOn("parking", "yellow", lots),
    ...spaces.flatMap((s) => accessible(s.ring, s.n)).map((m): Mark => ({ ...m, on: "parking" })),
    ...ACCESSIBLE.filter(([x, z]) => lot([x, z])).flatMap(([x, z, b]) => [...marksOn("parking", "blue", put([square], [x, z], heading(b))), ...marksOn("parking", "white", put(wheelchair, [x, z], heading(b)))]),
  ];
}
