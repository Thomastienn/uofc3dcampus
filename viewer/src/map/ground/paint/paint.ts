// All the paint on the campus roads, paths and car parks beyond the crosswalks (../roads.ts), for the ground batch. Pure: osmGround.ts bakes it.
import type { Point } from "../../../../../schema/floorplan";
import { heading, walk, type Lane, type RoadMarks } from "../roads.ts";
import { hatchedKerbs, onLine, pathLine, redKerbs } from "./kerbs.ts";
import { clearOf, lanePaint, LINE, type Band, type Way } from "./lanes.ts";
import { hockey, hoop, pickleball, soccer, tennis } from "./fields.ts";
import { accessible, hatch, marksOn, rowLines, stallLines, type Stall } from "./lots.ts";
import type { Row } from "./rows.ts";
import { ACCESSIBLE, ARROWS, GREEN, HATCHED, LINES } from "./seen.ts";
import { arcs, dashes, strip, type Mark, type Tone } from "./stripe.ts";
import { COURTS, FIELDS, HOOPS, PICKLEBALL, PICKLEBALL_BEARING, STROKES, WORDS } from "./strokes.ts";
import { arrow, put, square, wheelchair, word } from "./symbols.ts";

/** The paint's colours (sRGB hex), worn and dusty; the blue no paler, or the ground shader takes it for water (life/nature/kinds.ts). */
export const TONES = { white: 0xd9d8d2, yellow: 0xd8ae4a, blue: 0x5a9ad6, red: 0xa85548, chalk: 0xd2d2bd, green: 0x9db88a, court: 0x90a4d8 };
const BOX = [51.066, 51.0885, -114.1425, -114.114]; // [lat0, lat1, lon0, lon1]: the main campus, the roads round it and Brentwood station
/** Whether paint is drawn at [lat, lon]. */
export const painted = ([lat, lon]: number[]) => lat > BOX[0] && lat < BOX[1] && lon > BOX[2] && lon < BOX[3];
const REACH = 2.6; // m: lines stop this far from the middle of a crosswalk, at its stop bar

const CAMPUS_DASH: [number, number] = [3, 2.6], STOP = 0.5, RED = 0.2; // m: lane lines on the campus roads, off the aerial; a stop bar or the bar on a speed hump; a red kerb

const BESIDE = 8; // m: from a road's edge or a stall to paint that is still its own

export interface PaintDoc {
  ways: Way[];
  /** The city's pathways, as drawn. */
  paths: Point[][];
  crossings: RoadMarks["crossings"];
  lanes: Lane[];
  stalls: Stall[][];
  /** Outlines of mapped accessible spaces and how many cars each holds. */
  spaces: { ring: Point[]; n: number }[];
  /** The rows read off the aerial, of the car parks the map has. */
  rows: Row[];
  /** What lies on top at a point, null where that takes no paint. */
  surface: (p: Point) => Mark["on"] | null;
  /** A stall's width and depth, m. */
  stall: [number, number];
}

export function groundPaint({ ways, paths, crossings, lanes, stalls, spaces, rows, surface, stall }: PaintDoc): Mark[] {
  const bands = crossings.flatMap((c): Band[] => {
    const w = walk(c.at, c.dir, lanes);
    return w ? [{ p: c.at, u: [-w.d[1], w.d[0]], reach: REACH, half: w.h }] : [];
  });
  // what was read off an aerial is painted only while the map has its road or car park
  const road = (p: Point) => ways.some((w) => onLine(w.pts, p).d < w.h + BESIDE), lot = (p: Point) => surface(p) === "parking" || stalls.some((l) => l.some((s) => Math.hypot(s.p[0] - p[0], s.p[1] - p[1]) < BESIDE));
  const lots = stalls.flatMap((s) => stallLines(s, ...stall));
  // each of these lies on whatever asphalt the map has there; off it, it is left out
  const seen = (color: Tone, rings: Point[][]): Mark[] => rings.flatMap((ring) => {
    const at = [[0, 1, 2, 3], [0, 1], [2, 3]].map((k) => surface([0, 1].map((c) => k.reduce((s, i) => s + ring[i % ring.length][c], 0) / k.length) as Point));
    return at[0] ? [{ ring, color, on: at.includes("road") ? "road" : at[0] }] : [];
  });
  const drawn = (kind: keyof typeof STROKES, color: Tone, wide: number, dash?: [number, number]) => STROKES[kind].flatMap((l) => {
    const whole: [number, number] = [0, arcs(l).at(-1)!];
    return (dash ? dashes(whole, dash) : [whole]).flatMap((d) => seen(color, strip(l, d, wide)));
  });
  return [
    ...drawn("white", "white", LINE), ...drawn("whiteDash", "white", LINE, CAMPUS_DASH), ...drawn("stop", "white", STOP),
    ...seen("green", GREEN), ...GREEN.flatMap((g) => seen("white", strip([...g, g[0]], [0, arcs([...g, g[0]]).at(-1)!], LINE))),
    ...drawn("yellow", "yellow", LINE), ...drawn("yellowDash", "yellow", LINE, CAMPUS_DASH), ...drawn("bump", "yellow", STOP), ...drawn("red", "red", RED),
    ...WORDS.flatMap((w) => seen("yellow", put(word(w.text, 0.75, 0.1), w.at, heading(w.toward)))),
    ...seen("yellow", rows.flatMap(rowLines)),
    ...marksOn("pitch", "chalk", FIELDS.filter((f) => surface(f[0]) === "pitch").flatMap((f) => soccer(...f))), ...marksOn("pitch", "chalk", surface([-700, 90]) === "pitch" ? hockey() : []), ...seen("white", COURTS.flatMap(tennis)), ...seen("yellow", HOOPS.flatMap(([x, z, b]) => hoop([x, z], b))),
    ...PICKLEBALL.filter((p) => surface(p) === "pitch").flatMap((p) => pickleball(p, heading(PICKLEBALL_BEARING)).flatMap(({ color, rings }) => marksOn("pitch", color, rings))),
    ...lanePaint(ways, bands),
    ...marksOn("road", "white", LINES.filter((l) => road(l[0])).flatMap((l) => strip(l, [0, arcs(l).at(-1)!], LINE))),
    ...ARROWS.flatMap(([x, z, b, turn, color]) => seen(color, put(arrow(turn)!, [x, z], heading(b)))),
    ...marksOn("road", "yellow", hatchedKerbs(ways)),
    ...marksOn("road", "red", redKerbs(ways, clearOf(ways, bands))),
    ...marksOn("path", "yellow", paths.flatMap(pathLine)),
    ...marksOn("parking", "yellow", lots),
    // a bar under a footway mapped across the car park is on the asphalt all the same
    ...HATCHED.flatMap(([bars, b]) => hatch(b, bars, WORDS.map((w) => w.at)).flatMap((r) => { const m = seen("yellow", [r]); return m.length || !lot(b[0]) ? m : marksOn("parking", "yellow", [r]); })),
    ...spaces.flatMap((s) => accessible(s.ring, s.n)).map((m): Mark => ({ ...m, on: "parking" })),
    ...ACCESSIBLE.filter(([x, z]) => lot([x, z])).flatMap(([x, z, b]) => [...seen("blue", put([square], [x, z], heading(b))), ...seen("white", put(wheelchair, [x, z], heading(b)))]),
  ];
}
