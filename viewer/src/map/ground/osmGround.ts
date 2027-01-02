// OpenStreetMap ground (data/osm_ground.json from scripts/fetch_osm.py ground) -> world-space batches and tree points.
// Pure (no DOM): bake.ts runs it offline, the viewer imports MAP_KINDS for the legend.
import type { Color, Point } from "../../../../schema/floorplan";
import { Batch, inside } from "../../geometry.ts";
import { barriers } from "./barriers/build.ts";
import { eastBarriers } from "./barriers/east.ts";
import { rampBarriers } from "./barriers/ramps.ts";
import { bleachers, DROPPED, PAVING, PLACED, POSTS, SURFACES, treads } from "./outdoor.ts";
import { FURNITURE, MOVED, SIGNALS } from "./furniture.ts";
import { kerb, nearest, props, segDist, settleAll, settler, type Seg, type Settle } from "./placing.ts";
import { away, hash, hedgerow, leafOf, mergeTrees, plantRow, scatter, SHRUB, type Plant, type Top } from "./planting.ts";
import { clearCars, rowStalls, type Stall } from "./paint/lots.ts";
import { coat } from "./paint/coat.ts";
import { groundPaint, painted, TONES } from "./paint/paint.ts";
import { ROWS, type Row } from "./paint/rows.ts";
import { HATCHED } from "./paint/seen.ts";
import { UNPAINTED, WALKS } from "./paint/strokes.ts";
import { roadDetails, seenWalk, type Lane } from "./roads.ts";
import { terrain, type Terrain } from "./terrain.ts";
import { bakeFooting, footing } from "../../explore/footing.ts";

/** Map kinds: legend label, colour (sRGB hex) and height over the terrain, where buildings, doors and routes stand: a path meets
 *  its door, all lie just under the ground floors (0). */
export const MAP_KINDS = {
  grass: { label: "Grass", color: 0xc8d9b4, y: -0.25 },
  wood: { label: "Trees", color: 0xa8c495, y: -0.23 },
  bed: { label: "Planting bed", color: 0xa1978a, y: -0.22 }, // patches/beds.ts: mulch
  pitch: { label: "Sports field", color: 0xa9d18e, y: -0.21 },
  track: { label: "Running track", color: 0xd4a48a, y: -0.19 },
  water: { label: "Water", color: 0xaacbe3, y: -0.17 },
  parking: { label: "Parking", color: 0xd5d6da, y: -0.15 },
  plaza: { label: "Plaza", color: 0xf2efe8, y: -0.13 },
  platform: { label: "Transit platform", color: 0xdcd3c4, y: -0.11 },
  road: { label: "Road", color: 0xbfc2c9, y: -0.09 },
  island: { label: "Traffic island", color: 0xe2e0da, y: -0.07 },
  path: { label: "Path", color: 0xf7f5f0, y: -0.05 },
  site: { label: "Building site", color: 0xcbb994, y: -0.04 }, // over the paths it took; the dirt of SURFACES (outdoor.ts)
  rail: { label: "Rail", color: 0x8e8e96, y: -0.01 },
} as const;
export type MapKind = keyof typeof MAP_KINDS;

/** Road width (m) by OSM highway class; anything else uses the kind default below. */
export const WIDTH: Record<string, number> = {
  motorway: 16, trunk: 14, primary: 13, secondary: 11, tertiary: 9, residential: 7, unclassified: 7, living_street: 6,
  busway: 7, service: 4.5, steps: 2, pedestrian: 4,
};
const KIND_WIDTH = { road: 6, path: 2.5, rail: 3 };
export const LANE = 3.5, GUTTER = 1; // m: a Calgary arterial lane (3.5-3.7), kerb gutters or shoulders of both sides together
/** Lanes of an untagged one-way carriageway (one side of a divided road) by class; links and the rest: one. */
const ONEWAY_LANES: Record<string, number> = { motorway: 2, trunk: 2, primary: 2, secondary: 2, tertiary: 2 };

/** Width (m) of a road or path line: its width tag, else a road's lanes × LANE + GUTTER; a two-way road at least its class width (the
 *  lanes tag leaves out parking lanes), a one-way carriageway (one side of a divided road) only its lanes, so the medians and islands of divided roads show. */
export function lineWidth(l: Pick<OsmGround["lines"][number], "kind" | "highway" | "oneway" | "lanes" | "width" | "tags">): number {
  const base = WIDTH[l.highway ?? ""] ?? KIND_WIDTH[l.kind];
  if (l.width) return l.width;
  if (l.tags?.path === "desire") return 1; // m: trodden, not built
  if (l.kind !== "road") return base;
  if (!l.oneway) return l.lanes ? Math.max(base, l.lanes * LANE + GUTTER) : base;
  return (l.lanes ?? ONEWAY_LANES[l.highway ?? ""] ?? 1) * LANE + GUTTER;
}
const UNDER_BED = -0.28; // m over the terrain: the flat strip under the track rail/draw.ts lays, seen at Very low
const STEP_EDGE = 0xa9a59c; // stair treads over the path colour
const STALL_W = 2.7, STALL_D = 5.5, AISLE = 7; // m: parking stall width and depth, aisle between double rows
const CAR_FILL = 0.65; // share of stalls taken
// shortcut: bicycle_parking shares the "parking" kind, so lots under this are skipped as likely bike racks; split the kind in osm_kinds.py on the next refetch
const MIN_LOT = 150; // m²
const PLUG_BOX = [51.0715, 51.0845, -114.1412, -114.1165], PLUG_LOT = 1500; // plug-in posts: main campus lots (fetch_osm.py on_main) of 1500 m² up
export const TURN_R = 10; // m: a turning circle has no size in OSM; four of them round the campus measure 10 to 11 m on the Esri aerial
const BARRIER_BOX = [51.068, 51.0845, -114.1412, -114.1165]; // [lat0, lat1, lon0, lon1]: barriers are drawn on the main campus and its edges, not round the far sites

// world origin as scripts/build_layout.py (LAT0, LON0, EARTH_R): x east, z south, equirectangular
const LAT0 = 51.078, LON0 = -114.13, R = 6371008.8, RAD = Math.PI / 180;
export const project = ([lat, lon]: number[]): Point => [(lon - LON0) * RAD * R * Math.cos(LAT0 * RAD), -(lat - LAT0) * RAD * R];

/** All of an element's OSM tags, as given. */
type Tags = Record<string, string>;
export interface OsmGround {
  areas: { osm?: string; kind: MapKind; rings: number[][][]; tags?: Tags }[];
  lines: { osm?: string; kind: "road" | "path" | "rail"; highway: string | null; line: number[][]; oneway?: boolean; crossing?: boolean;
    /** OSM lanes (roads) and width (m) tags, when tagged as plain numbers. */
    lanes?: number; width?: number; tags?: Tags }[];
  trees: { at: number[]; tags: Tags }[];
  /** Mapped tree rows, as lines. */
  rows?: { line: number[][]; tags: Tags }[];
  stops: { at: number[]; name: string | null; ref: string | null; routes: string | null; shelter: boolean; bench: boolean }[];
  stations: { at: number[]; name: string | null }[];
  trainStops: { at: number[]; name: string | null }[];
  lots: { at: number[]; name: string }[];
  /** Street furniture on the core main campus; kind = models/_props/<kind>.glb, dir = bearing it faces (degrees) or null. */
  props?: { kind: string; at: number[]; dir: number | null }[];
  /** Mapped fences, walls, hedges...; barrier and type = OSM barrier and fence_type. */
  /** Rings of building sites nothing old stands in any more (withSites). */
  cleared?: number[][][];
  barriers?: { barrier: string; type: string | null; line: number[][]; tags: Tags }[];
  /** Nodes on a way: gates, bollards, kerbs, speed bumps, turning circles. */
  points?: { at: number[]; tags: Tags }[];
  /** Bleachers. */
  stands?: { rings: number[][][]; tags: Tags }[];
  /** LiDAR tree tops (data/trees.json from scripts/fetch_trees.py): [lat, lon, height m, kind ("c", "b" or a models/_trees kind), city record id when the kind is that record's species]. */
  lidar?: [number, number, number, string, string?][];
  /** Shrubs (data/shrubs.json from scripts/build_shrubs.py): [lat, lon, height m]. */
  shrubs?: [number, number, number][];
  /** Shrubs of the planting beds (patches/beds.ts), the same way. */
  planted?: [number, number, number][];
  /** Road marks on the main campus (scripts/osm_roads.py): painted crosswalks, traffic signals, stop / yield signs; dir in degrees or null. */
  crossings?: { at: number[]; style: string; signals: boolean; dir: number | null }[];
  signals?: { at: number[]; dir: number | null }[];
  signs?: { kind: string; at: number[]; dir: number | null }[];
  /** Outlines of the mapped accessible parking spaces and how many cars each holds (data/osm_all.json). */
  spaces?: { ring: number[][]; n: number }[];
  /** Outlines of the campus buildings (data/osm.json), [lat, lon]: no prop stands in one. */
  homes?: number[][][];
}

/** Map markers in world metres; turn is three.js rotation.y. Stops face the road (local +z), trains run along local +x. */
export interface Marks {
  /** y: the map surface it stands on, m over the terrain height; post: a terminal's tall sign post, its shelter part of a model (outdoor.ts POSTS). */
  stops: { x: number; z: number; y?: number; turn: number; name: string; ref: string | null; routes: string | null; shelter: boolean; bench: boolean; post?: boolean }[];
  stations: { x: number; z: number; name: string }[];
  /** sub: what the lot is, on the university's own lots put in at run time (map/places/parking/parking.ts). */
  lots: { x: number; z: number; name: string; sub?: string }[];
  trains: { x: number; z: number; turn: number }[];
}

const rgb = (hex: number): Color => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
const identity = { mpp: 1, origin: [0, 0] as [number, number] };
/** Polyline -> filled ribbon: one quad per segment plus a hexagon at every vertex to round joins and ends. */
export function ribbon(line: Point[], width: number): Point[][] {
  const h = width / 2, out: Point[][] = [];
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i];
    const len = Math.hypot(bx - ax, bz - az);
    if (!len) continue;
    const nx = (-(bz - az) / len) * h, nz = ((bx - ax) / len) * h;
    out.push([[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]]);
  }
  for (const [x, z] of line) out.push(Array.from({ length: 6 }, (_, k): Point => [x + h * Math.cos(k * Math.PI / 3), z + h * Math.sin(k * Math.PI / 3)]));
  return out;
}

const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;

/** Markers: stops on the kerb clear of the ways and buildings, short station and lot names, and one train per station on the track at its first stop position. */
export function marks(doc: OsmGround, roads: Seg[], rails: Seg[], settle: Settle = settler(roads, [])): Marks {
  const stand = (s: OsmGround["stops"][number]) => {
    const post = POSTS.at[s.ref ?? ""];
    if (post) { const [x, z] = project(post); return { x: r1(x), z: r1(z), y: POSTS.y, turn: r2(Math.PI - POSTS.dir * Math.PI / 180), post: true }; }
    const { x, z, turn } = kerb(project(MOVED[s.at.join()] ?? s.at), roads), kind = s.shelter ? "bus_shelter" : "bus_sign";
    const [sx, sz] = settleAll(kind, [x, z, turn], settle);
    return { x: sx ?? x, z: sz ?? z, turn };
  };
  const short = (n: string) => n.replace(/^University of Calgary /, "");
  const trains: Marks["trains"] = [];
  for (const st of doc.stations) {
    const stop = doc.trainStops.find((s) => s.name === st.name) ?? st;
    const n = nearest(project(stop.at), rails, 40);
    if (!n) continue; // track not in the map (tunnel or outside the radius)
    const [[ax, az], [bx, bz]] = n.s;
    trains.push({ x: r1(n.q[0]), z: r1(n.q[1]), turn: r2(Math.atan2(-(bz - az), bx - ax)) });
  }
  return {
    stops: doc.stops.map((s) => ({ ...stand(s), name: s.name?.replace("Unversity", "University") ?? "Bus stop", ref: s.ref ?? null, routes: s.routes?.replaceAll(";", ", ") ?? null, shelter: s.shelter, bench: s.bench })),
    stations: doc.stations.map((s) => { const [x, z] = project(s.at); return { x: r1(x), z: r1(z), name: `${s.name ?? ""} station`.trim() }; }),
    lots: doc.lots.map((l) => { const [x, z] = project(l.at); return { x: r1(x), z: r1(z), name: short(l.name) }; }),
    trains,
  };
}

/** Parked cars in a lot: double rows of stalls along its longest edge, some empty, none on a road or path. Flat x, z, heading.
 *  Given plugs (and a lot of PLUG_LOT up), adds a plug_post (flat x, z, turn) every second stall on the head line of each double row.
 *  Given stalls, adds every stall, taken or not (paint/lots.ts). Given seen rows (paint/rows.ts), the stalls are theirs. */
export function park(rings: Point[][], roads: Seg[] = [], plugs?: number[], stalls?: Stall[], seen: Row[] = []): number[] {
  const outer = rings[0];
  let ux = 1, uz = 0, best = 0, area = 0;
  for (let i = 1; i < outer.length; i++) {
    const [ax, az] = outer[i - 1], [bx, bz] = outer[i], l = Math.hypot(bx - ax, bz - az);
    area += ax * bz - bx * az;
    if (l > best) (best = l), (ux = (bx - ax) / l), (uz = (bz - az) / l);
  }
  if (Math.abs(area) / 2 < PLUG_LOT) plugs = undefined;
  if (seen.length) return parkSeen(seen, plugs, stalls);
  if (Math.abs(area) / 2 < MIN_LOT) return [];
  // lot frame: u along the longest edge, v across it
  const lot = rings.map((r) => r.map(([x, z]): Point => [x * ux + z * uz, -x * uz + z * ux]));
  const us = lot[0].map((p) => p[0]), vs = lot[0].map((p) => p[1]);
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const xs = outer.map((p) => p[0]), zs = outer.map((p) => p[1]);
  const near = roads.filter(([a, b, h]) => Math.max(a[0], b[0]) + h > Math.min(...xs) && Math.min(a[0], b[0]) - h < Math.max(...xs) &&
    Math.max(a[1], b[1]) + h > Math.min(...zs) && Math.min(a[1], b[1]) - h < Math.max(...zs));
  const inLot = (p: Point) => lot.filter((r) => inside(p, r)).length % 2 === 1;
  const turn = Math.atan2(-ux, -uz); // three.js rotation.y that points the car's local x along v
  const out: number[] = [];
  for (let k = 0; v0 + k * (2 * STALL_D + AISLE) < v1; k++)
    for (const row of [0, 1]) {
      const v = v0 + k * (2 * STALL_D + AISLE) + (row + 0.5) * STALL_D, j = 2 * k + row;
      for (let i = 0; u0 + (i + 1) * STALL_W <= u1; i++) {
        const u = u0 + (i + 0.5) * STALL_W;
        if (![[-1, -2.4], [1, -2.4], [1, 2.4], [-1, 2.4]].every(([du, dv]) => inLot([u + du, v + dv]))) continue;
        const p: Point = [u * ux - v * uz, u * uz + v * ux];
        if (near.some((s) => segDist(p, s) < s[2] + 1.2)) continue;
        stalls?.push({ p, u: [ux, uz], row: j, i });
        // post on the head line (row 0's far end, shared with row 1) at the line between this stall and the one before, outlets along v
        if (plugs && !row && i % 2) {
          const q: Point = [p[0] - ux * STALL_W / 2 - uz * STALL_D / 2, p[1] - uz * STALL_W / 2 + ux * STALL_D / 2];
          if (!near.some((s) => segDist(q, s) < s[2] + 0.3)) plugs.push(r1(q[0]), r1(q[1]), r2(Math.atan2(-uz, ux)));
        }
        if (hash(i + u0, j + v0) > CAR_FILL) continue;
        out.push(Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, Math.round((turn + (hash(j + v0, i + u0) < 0.5 ? Math.PI : 0)) * 100) / 100);
      }
    }
  return out;
}

/** The rows read off the aerial that lie in a car park: a third of their stalls do, for islands cut holes in its outline. */
const seenRows = (rings: Point[][]) => ROWS.filter((r) => { const all = rowStalls(r, 0), on = all.filter((s) => rings.filter((ring) => inside(s.p, ring)).length % 2); return on.length > all.length / 3; });
/** park() for a car park whose rows were read off the aerial. */
function parkSeen(rows: Row[], plugs?: number[], stalls?: Stall[]): number[] {
  const out: number[] = [];
  rows.forEach((row, k) => {
    for (const { p, u, v, row: j, i, side, head: q } of rowStalls(row, k)) {
      const along = (row[6] ?? STALL_D) < 4, [x, z] = along ? u : v; // along: one behind the other at a kerb
      stalls?.push({ p, u, row: j, i });
      if (plugs && row[7] && side > 0 && i % 2) plugs.push(r1(q[0]), r1(q[1]), r2(Math.atan2(-u[1], u[0])));
      if (hash(i + row[0], j + row[1]) > CAR_FILL) continue;
      out.push(r1(p[0]), r1(p[1]), r2(Math.atan2(-z, x) + (hash(j + row[1], i + row[0]) < 0.5 ? Math.PI : 0)));
    }
  });
  return out;
}

/** Colour of a fill: its surface where OSM tags one that looks unlike the kind's own, else the kind's. */
export const colorOf = ({ kind, tags }: { kind: MapKind; tags?: Tags }) => SURFACES[kind]?.[tags?.surface ?? ""] ?? MAP_KINDS[kind].color;
/** A building site as it stands (data/worksites_manual.json), rings and lines as [lat, lon]. */
export interface Site { earth: number[][][]; felled?: number[][][] }
/** The sites the university still lists as closed: one whose works are over goes back to what OSM has there. */
export const sitesNow = <S extends Site>(sites: S[], closed: { ring: number[][] }[] = []) => sites.filter((s) => s.earth.every((r) => closed.some((a) => inside(middle(r.map(project)), a.ring as Point[]))));
/** The ground with its building sites: bare earth over what OSM still has there, none of the old trees, lamps or parked cars. */
export function withSites(doc: OsmGround, sites: Site[]): OsmGround {
  const earth = sites.flatMap((s) => s.earth), cleared = [...earth, ...sites.flatMap((s) => s.felled ?? [])];
  const stands = (at: number[], gone = cleared) => !gone.some((r) => inside(at as Point, r as Point[]));
  return { ...doc, cleared, props: doc.props?.filter((p) => stands(p.at, earth)), trees: doc.trees.filter((t) => stands(t.at)), lidar: doc.lidar?.filter((t) => stands([t[0], t[1]])), shrubs: doc.shrubs?.filter((t) => stands([t[0], t[1]])),
    areas: [...doc.areas, ...earth.map((r) => ({ kind: "site" as const, rings: [r] }))] };
}
/** Over a bridge, in a tunnel or under a building. */
export const lifted = ({ tags }: { tags?: Tags }) => [tags?.bridge, tags?.tunnel, tags?.covered].some((v) => v && v !== "no");
const middle = (ring: Point[]): Point => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];

/** The fills in the order they lie on each other, y over the ground, the paint and what stands upright on the ground, trees (mergeTrees: LiDAR, OSM and wood scatter) and their kinds,
 *  parked cars (park), markers (marks) and street furniture (props). split: a path's piece off the asphalt and over it (kerb/paved.ts);
 *  the latter go to `mouths`, drawn only while the kerbs are not. stalls: those of the painted lots. */
export function bakeOsmGround(doc: OsmGround, ground: Terrain = terrain(), split?: (ring: Point[]) => { off: Point[][]; over: Point[][] }) {
  const fills = new Batch(identity), mouths = new Batch(identity);
  const wood: Plant[] = [];
  const lines = doc.lines.map((l) => ({ ...l, pts: l.line.map(project), w: lineWidth(l) }));
  const segs = lines.flatMap(({ pts, w }) => pts.slice(1).map((b, i): Seg => [pts[i], b, w / 2]));
  const cars: number[] = [], plugs: number[] = [], stalls: Stall[][] = [];
  const seenLots: Row[] = [], guessed: Stall[][] = [];
  for (const a of doc.areas) {
    const rs = a.rings.map((r) => r.map(project));
    const k = MAP_KINDS[a.kind];
    fills.fill(rs, k.y, rgb(colorOf(a)));
    const paving = PAVING[a.osm ?? ""];
    if (paving) fills.fill(rs, k.y + 0.01, rgb(paving));
    if (a.kind === "wood") wood.push(...scatter(rs));
    const [lat, lon] = a.rings[0][0], [la0, la1, lo0, lo1] = PLUG_BOX;
    if (a.kind !== "parking") continue;
    const seen = seenRows(rs), own: Stall[] = [];
    cars.push(...park(rs, segs, lat > la0 && lat < la1 && lon > lo0 && lon < lo1 ? plugs : undefined, own, seen));
    if (painted([lat, lon])) stalls.push(own), seen.length ? seenLots.push(...seen) : guessed.push(own);
  }
  // the round joins and ends of all ways first (6 corners), their stretches (4) over them: where the surface changes, both ways end straight
  for (const corners of [6, 4]) for (const { pts, w, kind, highway, crossing, tags } of lines) {
    const k = MAP_KINDS[kind], color = rgb(colorOf({ kind, tags }));
    // a crosswalk's footway goes under the road, so its paint shows instead of a path-coloured strip
    const cut = split && kind === "path" && !crossing && !lifted({ tags }) ? split : undefined;
    for (const q of ribbon(pts, w)) {
      if (q.length !== corners) continue;
      const s = cut?.(q);
      if (s) s.off.forEach((r) => fills.fill([r], k.y, color)), s.over.forEach((r) => mouths.fill([r], k.y, color));
      else fills.fill([q], crossing ? MAP_KINDS.road.y - 0.01 : kind === "rail" && Math.hypot(...pts[0]) < 2500 ? UNDER_BED : k.y, color);
    }
    if (highway === "steps" && corners === 4) for (const q of treads(pts, w)) fills.fill([q], k.y + 0.01, rgb(STEP_EDGE));
  }
  const lanes = lines.filter((l) => l.kind === "road").flatMap(({ pts, w, oneway }) => pts.slice(1).map((b, i): Lane => [pts[i], b, w / 2, !!oneway]));
  for (const { at: p, tags } of doc.points ?? []) {
    if (tags.highway !== "turning_circle") continue;
    const c = project(p), l = lines.find((l) => l.kind === "road" && l.pts.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < 0.1));
    if (l) fills.fill([Array.from({ length: 20 }, (_, k): Point => [c[0] + TURN_R * Math.cos(k * Math.PI / 10), c[1] + TURN_R * Math.sin(k * Math.PI / 10)])], MAP_KINDS.road.y, rgb(colorOf(l)));
  }
  const replaced = (p: Point) => UNPAINTED.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 4) || WALKS.some(([, , a, b]) => Math.hypot((a[0] + b[0]) / 2 - p[0], (a[1] + b[1]) / 2 - p[1]) < 5);
  const road = roadDetails({ crossings: (doc.crossings ?? []).map((c) => ({ ...c, at: project(c.at) })).filter((c) => !replaced(c.at)),
    signals: (doc.signals ?? []).map((s) => ({ ...s, at: project(s.at) })), signs: (doc.signs ?? []).map((s) => ({ ...s, at: project(s.at) })) }, lanes);
  const heights = bakeFooting([fills, mouths]); // before the paint, a coat no one stands higher on
  const surface = ([x, z]: Point) => { const y = footing(heights, x, z); return (["road", "parking", "pitch"] as const).find((k) => MAP_KINDS[k].y === y) ?? null; };
  const walks = WALKS.flatMap((w) => seenWalk(w, lanes)).filter((q) => [MAP_KINDS.road.y, MAP_KINDS.path.y].includes(footing(heights, ...middle(q)) as never)); // a walk mapped across the road lies on it there
  for (const q of [...road.paint, ...walks]) fills.fill([q], MAP_KINDS.road.y + 0.01, rgb(TONES.white));
  const paint = new Batch(identity); // lies on the ground already, the fills not (fills/shapes.ts lays them there)
  const near = lines.filter((l) => l.line.some(painted));
  const loose = doc.areas.filter((a) => a.kind === "road" && a.tags?.surface === "packed").map((a) => a.rings[0].map(project)); // takes no paint
  const inPaint = seenLots.filter(([x0, z0, x1, z1]) => !loose.some((r) => inside([(x0 + x1) / 2, (z0 + z1) / 2], r)));
  for (const { ring, color, on } of groundPaint({ lanes, rows: inPaint, surface, stalls: guessed, stall: [STALL_W, STALL_D],
    ways: near.filter((l) => l.kind === "road").map((l) => ({ id: l.osm ?? "", cls: l.highway ?? "", pts: l.pts, h: l.w / 2, one: !!l.oneway, tags: l.tags ?? {} })),
    paths: near.filter((l) => l.kind === "path" && l.tags?.cycle_network && !l.crossing).map((l) => l.pts),
    crossings: (doc.crossings ?? []).map((c) => ({ ...c, at: project(c.at) })),
    spaces: (doc.spaces ?? []).map((s) => ({ n: s.n, ring: s.ring.map(project) })) })) coat(paint, ring, MAP_KINDS[on].y + 0.01, rgb(TONES[color]), ground);
  const segsOf = (kind: string) => lines.filter((l) => l.kind === kind).flatMap(({ pts, w }) => pts.slice(1).map((b, i): Seg => [pts[i], b, w / 2]));
  // every barrier in one batch of its own (upright, so not draped): one draw call
  const main = ([lat, lon]: number[]) => lat > BARRIER_BOX[0] && lat < BARRIER_BOX[1] && lon > BARRIER_BOX[2] && lon < BARRIER_BOX[3];
  const upright = barriers((doc.barriers ?? []).filter((b) => main(b.line[0]) && !DROPPED.has(b.line[0].join())).map((b) => ({ ...b, line: b.line.map(project) })),
    (doc.points ?? []).filter((p) => main(p.at) && !DROPPED.has(p.at.join())).map((p) => ({ at: project(p.at), tags: p.tags })), segs, ground, project);
  eastBarriers(upright, ground);
  rampBarriers(upright, ground);
  const fields = doc.areas.filter((a) => a.kind === "pitch" || a.kind === "track").map((a) => a.rings[0].map(project));
  for (const { rings } of doc.stands ?? []) {
    const ring = rings[0].map(project), m = middle(ring);
    if (fields.length) bleachers(upright, ring, middle(fields.reduce((a, b) => (away(m, b) < away(m, a) ? b : a))), ground); // looks at the nearest field
  }
  // LiDAR locates the top of a canopy, not its trunk. Don't plant a guessed trunk on a path
  // (one crown directly over the Olympic Arch approach blocked the entire view). Keep mapped trees.
  // A top by a track is a pole of its overhead line (rail/survey.ts).
  const rails = segsOf("rail");
  const lidar = (doc.lidar ?? []).map(([lat, lon, h, kind]): Top => [...project([lat, lon]), h, kind]).filter(([x, z]) => footing(heights, x, z) !== MAP_KINDS.path.y && !nearest([x, z], rails, 4));
  const rows = (doc.rows ?? []).map((r) => ({ line: r.line.map(project), kind: leafOf(r.tags) }));
  const mapped = doc.trees.map((t): Plant => [...project(t.at), leafOf(t.tags)]);
  const { trees, kinds: treeKinds } = mergeTrees(mapped, [...wood, ...rows.flatMap((r) => plantRow(r.line, r.kind))], lidar, rows);
  const settle = settler(segsOf("road"), segsOf("path"), doc.homes?.map((h) => h.map(project)));
  for (let i = 0; i < trees.length; i += 4) { // a top seen over a way: its trunk stands beside it
    const y = footing(heights, trees[i], trees[i + 1]);
    if (y !== MAP_KINDS.road.y && y !== MAP_KINDS.path.y) continue;
    const q = settle([trees[i], trees[i + 1]], 0, "tree");
    if (q) [trees[i], trees[i + 1]] = q.map(r1);
  }
  for (const [lat, lon, h] of doc.shrubs ?? []) { // only on what is grass: the laser saw a car or a rack elsewhere
    const [x, z] = project([lat, lon]);
    if (footing(heights, x, z) <= MAP_KINDS.bed.y) trees.push(r1(x), r1(z), h, treeKinds.length);
  }
  for (const [lat, lon, h] of doc.planted ?? []) { // patches/beds.ts: none on the walks that lie over a bed, nor in a trunk or another shrub
    const [x, z] = project([lat, lon]), at = (r: number, s: number) => footing(heights, x + r * h, z + s * h), y = at(0, 0);
    if (y !== MAP_KINDS.bed.y && y !== MAP_KINDS.island.y) continue;
    let free = [at(0.9, 0), at(-0.9, 0), at(0, 0.9), at(0, -0.9)].every((v) => v <= y); // its branches too
    for (let i = 0; free && i < trees.length; i += 4) free = Math.hypot(trees[i] - x, trees[i + 1] - z) > Math.max(1, 1.6 * h);
    if (free) trees.push(r1(x), r1(z), h, treeKinds.length);
  }
  // High grows leaves round the plain shapes the other levels have for hedges (barriers/lines.ts); none over a walk or a road
  for (const b of doc.barriers ?? []) if (b.barrier === "hedge" && main(b.line[0]) && !DROPPED.has(b.line[0].join()))
    for (const [x, z, h] of hedgerow(b.line.map(project), Number.parseFloat(b.tags?.height ?? "") || 1.1))
      if (![MAP_KINDS.road.y, MAP_KINDS.path.y].includes(footing(heights, x, z) as never)) trees.push(r1(x), r1(z), r1(h), treeKinds.length);
  treeKinds.push(SHRUB);
  const placed: Record<string, number[]> = { ...props([...(doc.props ?? []), ...PLACED, ...FURNITURE, ...SIGNALS], [...segsOf("road"), ...segsOf("path")], project, settle),
    ...Object.fromEntries(Object.entries(road.props).map(([k, v]) => [k, settleAll(k, v, settle)])), plug_post: plugs };
  const bins = ["dumpster", "dumpster_grey", "rolloff"].flatMap((k) => placed[k] ?? []);
  for (let i = cars.length - 3; i >= 0; i -= 3) if (bins.some((x, j) => j % 3 === 0 && Math.hypot(x - cars[i], bins[j + 1] - cars[i + 1]) < 3.8)) cars.splice(i, 3); // no car on a waste bin, a container or a trailer
  /** The surface each prop stands on, per kind in the order of `props`. */
  const propY = Object.fromEntries(Object.entries(placed).map(([k, v]) => [k, Array.from({ length: v.length / 3 }, (_, i) => footing(heights, v[3 * i], v[3 * i + 1]))]));
  const { stops, ...rest } = marks(doc, segsOf("road"), segsOf("rail"), settle);
  return { fills, mouths, paint, upright, heights, trees, treeKinds, cars: clearCars(cars, [...HATCHED.map(([, box]) => box), ...doc.areas.filter((a) => a.kind === "island").map((a) => a.rings[0].map(project)), ...(doc.cleared ?? []).map((r) => r.map(project))]), marks: { ...rest, stops: stops.map((s) => ({ ...s, y: s.y ?? footing(heights, s.x, s.z) })) },
    props: placed, propY, stalls: stalls.flat() };
}
