// The OpenStreetMap layer's data: every element of data/osm_all.json (scripts/osm_all.py) on the campus grounds and their
// edge roads, with all its tags, and what of it is at a spot. Pure, shared by the bake (bake/osm.ts), the app and the test.
import { latLonToWorld } from "../campus/model.ts";

type LatLon = [lat: number, lon: number];
interface Shape { at?: LatLon; line?: (LatLon | null)[] }
/** A row of data/osm_all.json; osm: n, w or r (node, way, relation) and its id. */
interface Row extends Shape { osm: string; tags: Record<string, string>; edited: string; v: number; members?: (Shape & { osm: string; role: string })[] }
export interface OsmAll { source: string; fetched: string; elements: Row[] }

/** In world metres. at: a node. lines: a way's line, or those of a relation that is drawn itself, each [x, z, x, z...].
 *  area: the lines close, so it has an inside. members: of a relation, all of them, in the layer or not. edited: day of the last edit; v: version. */
export interface OsmElement {
  osm: string;
  at?: [x: number, z: number];
  lines?: number[][];
  area?: true;
  members?: [osm: string, role: string][];
  tags: Record<string, string>;
  edited: string;
  v: number;
}
/** data/osm/elements.json. */
export interface OsmFile { fetched: string; elements: OsmElement[] }

/** The University of Calgary's grounds in OSM. */
export const GROUNDS = "w4814074";
/** How far past the grounds an element still counts (m): the roads along the edge, their far side and its stops. */
export const EDGE_M = 40;
/** Left off the screen, whatever a mapper adds: CLAUDE.md allows no religious or advertising content in the app (2026-12: a church across
 *  the edge road, its land and its parking lot). They stay in data/osm_all.json. */
export const hidden = (t: Record<string, string>) =>
  ["religion", "denomination", "advertising", "political_party"].some((k) => k in t) || t.amenity === "place_of_worship" || t["operator:type"] === "religious";

const dm = (m: number) => Math.round(m * 10) / 10;

/** Whether (x, z) is inside lines that close (even-odd, so a hole is outside). */
export function inside(lines: number[][], x: number, z: number) {
  let odd = false;
  for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) {
    const [x1, z1, x2, z2] = [l[i], l[i + 1], l[i + 2], l[i + 3]];
    if (z1 > z !== z2 > z && x < ((x2 - x1) * (z - z1)) / (z2 - z1) + x1) odd = !odd;
  }
  return odd;
}

/** Metres from (x, z) to the nearest line. */
export function away(lines: number[][], x: number, z: number) {
  let best = Infinity;
  for (const l of lines) for (let i = 0; i < Math.max(2, l.length - 2); i += 2) {
    const x1 = l[i], z1 = l[i + 1], dx = (l[i + 2] ?? x1) - x1, dz = (l[i + 3] ?? z1) - z1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x1 + t * dx - x, z1 + t * dz - z));
  }
  return best;
}

/** The points of a line no more than `step` m apart. */
export function along(line: number[], step: number): [x: number, z: number][] {
  const out: [number, number][] = [[line[0], line[1]]];
  for (let i = 2; i < line.length; i += 2) {
    const [x1, z1, x2, z2] = [line[i - 2], line[i - 1], line[i], line[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / step));
    for (let k = 1; k <= n; k++) out.push([x1 + ((x2 - x1) * k) / n, z1 + ((z2 - z1) * k) / n]);
  }
  return out;
}

/** A shape's lines, cut where Overpass clipped it (a null vertex). */
function linesOf({ at, line = [] }: Shape): number[][] {
  if (at) return [latLonToWorld(...at).map(dm)];
  const out: number[][] = [[]];
  for (const p of line) p ? out.at(-1)!.push(...latLonToWorld(...p).map(dm)) : out.push([]);
  return out.filter((l) => l.length);
}

/** Every line end meets another one, so the lines go round something. */
function closed(lines: number[][]) {
  const ends = new Map<string, number>();
  for (const l of lines) for (const p of [`${l[0]} ${l[1]}`, `${l.at(-2)} ${l.at(-1)}`]) ends.set(p, (ends.get(p) ?? 0) + 1);
  return lines.some((l) => l.length > 4) && [...ends.values()].every((n) => n % 2 === 0);
}
/** A closed way is an area, but a road or wall that comes back to its start is still a line, unless tagged area=yes. */
const isLoop = (t: Record<string, string>) => t.area !== "yes" && ["highway", "barrier", "railway"].some((k) => k in t && !("building" in t || "landuse" in t || "leisure" in t || "amenity" in t));

/** The layer's file from everything: the elements any part of which is on the grounds or within EDGE_M of them, less the hidden. */
export function campusElements(all: OsmAll): OsmFile {
  const grounds = linesOf(all.elements.find((e) => e.osm === GROUNDS)!);
  const near = ([x, z]: [number, number]) => inside(grounds, x, z) || away(grounds, x, z) <= EDGE_M;
  const shapes = all.elements.map((e) => ({ e, lines: e.members ? e.members.flatMap(linesOf) : linesOf(e) }))
    .filter(({ e, lines }) => !hidden(e.tags) && lines.some((l) => along(l, 10).some(near)));
  const kept = new Set(shapes.map((s) => s.e.osm));
  return {
    fetched: all.fetched,
    elements: shapes.map(({ e, lines }) => {
      const members = e.members?.map((m): [string, string] => [m.osm, m.role]);
      // a route or turn ban is found on the roads it is made of; what has an outline, or no member here to find it by, is drawn itself
      const drawn = !members || ["multipolygon", "boundary"].includes(e.tags.type) || !members.some(([id]) => kept.has(id));
      return {
        osm: e.osm,
        ...(e.at ? { at: lines[0] as [number, number] } : drawn ? { lines, ...(closed(lines) && !isLoop(e.tags) ? { area: true as const } : {}) } : {}),
        ...(members ? { members } : {}),
        tags: e.tags, edited: e.edited, v: e.v,
      };
    }),
  };
}

/** The file with its relations looked up both ways. */
export interface OsmIndex extends OsmFile { byId: Map<string, OsmElement>; partOf: Map<string, [rel: OsmElement, role: string][]> }
export function index(file: OsmFile): OsmIndex {
  const partOf: OsmIndex["partOf"] = new Map();
  for (const r of file.elements) for (const [id, role] of r.members ?? []) {
    const list = partOf.get(id) ?? [];
    if (!list.some(([x, as]) => x === r && as === role)) partOf.set(id, [...list, [r, role]]); // a route can pass a way twice
  }
  return { ...file, partOf, byId: new Map(file.elements.map((e) => [e.osm, e])) };
}

const size = (e: OsmElement) => {
  const xs = e.lines!.flatMap((l) => l.filter((_, i) => i % 2 === 0)), zs = e.lines!.flatMap((l) => l.filter((_, i) => i % 2));
  const span = (v: number[]) => v.reduce((m, n) => Math.max(m, n), -Infinity) - v.reduce((m, n) => Math.min(m, n), Infinity);
  return span(xs) * span(zs);
};

/** Everything at a spot: points within `reach` m, then lines, each nearest first, then the areas round it, smallest first. */
export function at(file: OsmFile, x: number, z: number, reach: number): OsmElement[] {
  const points: [number, OsmElement][] = [], lines: typeof points = [], areas: typeof points = [];
  for (const e of file.elements) {
    if (e.at) {
      const d = Math.hypot(e.at[0] - x, e.at[1] - z);
      if (d <= reach) points.push([d, e]);
    } else if (e.lines) {
      const d = away(e.lines, x, z);
      if (e.area && (d <= reach || inside(e.lines, x, z))) areas.push([size(e), e]);
      else if (d <= reach) lines.push([d, e]);
    }
  }
  return [points, lines, areas].flatMap((l) => l.sort((a, b) => a[0] - b[0]).map(([, e]) => e));
}

/** An element's shape to mark on the map: its own, or for a route or turn ban that of its members here. */
export const shapeOf = (i: OsmIndex, e: OsmElement): { at: [number, number][]; lines: number[][] } => {
  const own = e.at || e.lines ? [e] : (e.members ?? []).flatMap(([id]) => i.byId.get(id) ?? []);
  return { at: own.flatMap((o) => (o.at ? [o.at] : [])), lines: own.flatMap((o) => o.lines ?? []) };
};
