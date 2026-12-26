// What High needs to know of the paved ground to lay slabs and wear roads on it (frames.ts), cut from the OSM ground at bake time and
// shipped with the movers' lines in scenery.bin. Pure: bake/ground.ts runs it by way of movers/lines.ts.
import { lineWidth, MAP_KINDS, project, type OsmGround } from "../../../map/ground/osmGround.ts";
import { PAVING, SURFACES } from "../../../map/ground/outdoor.ts";

/** m round the world origin (main campus). */
export const LAID_R = 650;
/** A paved line: flat x, z (m), its width and its fill's colour (sRGB). */
export interface Strip { w: number; pts: number[]; c: number }
/** A paved area: rings of flat x, z, a spot inside an odd number of them is in it; under: m it lies
 *  under the paths drawn across it. */
export interface Area { rings: number[][]; c: number; under: number }
/** strips, squares: what is laid in slabs; roads: the asphalt ones; lots: the asphalt car parks. */
export interface Laid { strips: Strip[]; squares: Area[]; roads: Strip[]; lots: Area[] }

const SQUARES = new Set(["plaza", "platform", "island"]);
/** Laid in slabs or small stones, by the colour of its fill (as kinds.ts tells the shader). */
const PATHS = new Set<number>([MAP_KINDS.path.color, SURFACES.path!.paving_stones]), ROADS = new Set<number>([SURFACES.road!.concrete, SURFACES.road!.paving_stones]);

export function laid(doc: Pick<OsmGround, "areas" | "lines">): Laid {
  const flat = (line: number[][]) => line.map(project).flatMap((p) => p.map((v) => Math.round(v * 100) / 100));
  const near = (pts: number[]) => pts.some((x, i) => i % 2 === 0 && Math.hypot(x, pts[i + 1]) < LAID_R);
  const out: Laid = { strips: [], squares: [], roads: [], lots: [] };
  for (const l of doc.lines) {
    if (l.kind === "rail" || l.crossing || l.highway === "steps") continue; // a crossing lies under its road
    const c = SURFACES[l.kind]?.[l.tags?.surface ?? ""] ?? MAP_KINDS[l.kind].color, pts = flat(l.line);
    const to = (l.kind === "path" ? PATHS : ROADS).has(c) ? out.strips : c === MAP_KINDS.road.color ? out.roads : undefined;
    if (to && near(pts)) to.push({ w: lineWidth(l), pts, c });
  }
  for (const a of doc.areas) {
    const c = PAVING[a.osm ?? ""] ?? SURFACES[a.kind]?.[a.tags?.surface ?? ""] ?? MAP_KINDS[a.kind].color, rings = a.rings.map(flat);
    const to = a.kind === "parking" ? (c === MAP_KINDS.parking.color ? out.lots : undefined) : SQUARES.has(a.kind) && a.tags?.surface !== "grass" ? out.squares : undefined;
    if (to && rings.some(near)) to.push({ rings, c, under: Math.round((MAP_KINDS.path.y - MAP_KINDS[a.kind].y - (PAVING[a.osm ?? ""] ? 0.01 : 0)) * 100) / 100 });
  }
  return out;
}
