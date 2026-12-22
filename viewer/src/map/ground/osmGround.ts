// OpenStreetMap ground (data/osm_ground.json from scripts/fetch_osm.py ground) -> world-space batches and tree points.
// Pure (no DOM): bake.ts runs it offline, the viewer imports MAP_KINDS for the legend.
import type { Color, Point } from "../../../../schema/floorplan";
import { Batch, inside } from "../../geometry.ts";
import { barriers } from "./barriers/build.ts";
import { bleachers, DROPPED, PAVING, PLACED, STEEL_BOLLARDS, SURFACES, treads } from "./outdoor.ts";
import { FURNITURE, RESTYLE } from "./furniture.ts";
import { away, hash, leafOf, mergeTrees, plantRow, scatter, type Plant, type Top } from "./planting.ts";
import { roadDetails, type Lane } from "./roads.ts";
import { terrain, type Terrain } from "./terrain.ts";
import { bakeFooting, footing } from "../../explore/footing.ts";

/** Map kinds: legend label, colour (sRGB hex) and height over the terrain, where buildings, doors and routes stand: a path meets
 *  its door, all lie just under the ground floors (0). */
export const MAP_KINDS = {
  grass: { label: "Grass", color: 0xc8d9b4, y: -0.25 },
  wood: { label: "Trees", color: 0xa8c495, y: -0.23 },
  pitch: { label: "Sports field", color: 0xa9d18e, y: -0.21 },
  track: { label: "Running track", color: 0xd4a48a, y: -0.19 },
  water: { label: "Water", color: 0xaacbe3, y: -0.17 },
  parking: { label: "Parking", color: 0xd5d6da, y: -0.15 },
  plaza: { label: "Plaza", color: 0xf2efe8, y: -0.13 },
  platform: { label: "Transit platform", color: 0xdcd3c4, y: -0.11 },
  road: { label: "Road", color: 0xbfc2c9, y: -0.09 },
  island: { label: "Traffic island", color: 0xe2e0da, y: -0.07 },
  path: { label: "Path", color: 0xf7f5f0, y: -0.05 },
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
export function lineWidth(l: Pick<OsmGround["lines"][number], "kind" | "highway" | "oneway" | "lanes" | "width">): number {
  const base = WIDTH[l.highway ?? ""] ?? KIND_WIDTH[l.kind];
  if (l.width) return l.width;
  if (l.kind !== "road") return base;
  if (!l.oneway) return l.lanes ? Math.max(base, l.lanes * LANE + GUTTER) : base;
  return (l.lanes ?? ONEWAY_LANES[l.highway ?? ""] ?? 1) * LANE + GUTTER;
}
const STEP_EDGE = 0xa9a59c; // stair treads over the path colour
const PAINT = 0xf4f4ef; // road paint: crosswalks, stop bars
const STALL_W = 2.7, STALL_D = 5.5, AISLE = 7; // m: parking stall width and depth, aisle between double rows
const CAR_FILL = 0.65; // share of stalls taken
// shortcut: bicycle_parking shares the "parking" kind, so lots under this are skipped as likely bike racks; split the kind in osm_kinds.py on the next refetch
const MIN_LOT = 150; // m²
const PLUG_BOX = [51.0715, 51.0845, -114.1412, -114.1165], PLUG_LOT = 1500; // plug-in posts: main campus lots (fetch_osm.py on_main) of 1500 m² up
const TURN_R = 10; // m: a turning circle has no size in OSM; four of them round the campus measure 10 to 11 m on the Esri aerial
const BARRIER_BOX = [51.068, 51.0845, -114.1412, -114.1165]; // [lat0, lat1, lon0, lon1]: barriers are drawn on the main campus and its edges, not round the far sites
const TILE = 4000; // m; one batch per tile keeps int16 positions at ~0.12 m over the 35 km the far sites span

// world origin as scripts/build_layout.py (LAT0, LON0, EARTH_R): x east, z south, equirectangular
const LAT0 = 51.078, LON0 = -114.13, R = 6371008.8, RAD = Math.PI / 180;
export const project = ([lat, lon]: number[]): Point => [(lon - LON0) * RAD * R * Math.cos(LAT0 * RAD), -(lat - LAT0) * RAD * R];

/** All of an element's OSM tags, as given. */
type Tags = Record<string, string>;
export interface OsmGround {
  areas: { osm?: string; kind: MapKind; rings: number[][][]; tags?: Tags }[];
  lines: { kind: "road" | "path" | "rail"; highway: string | null; line: number[][]; oneway?: boolean; crossing?: boolean;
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
  barriers?: { barrier: string; type: string | null; line: number[][]; tags: Tags }[];
  /** Nodes on a way: gates, bollards, kerbs, speed bumps, turning circles. */
  points?: { at: number[]; tags: Tags }[];
  /** Bleachers. */
  stands?: { rings: number[][][]; tags: Tags }[];
  /** LiDAR tree tops (data/trees.json from scripts/fetch_trees.py): [lat, lon, height m, kind ("c", "b" or a models/_trees kind), city record id when the kind is that record's species]. */
  lidar?: [number, number, number, string, string?][];
  /** Road marks on the main campus (scripts/osm_roads.py): painted crosswalks, traffic signals, stop / yield signs; dir in degrees or null. */
  crossings?: { at: number[]; style: string; signals: boolean; dir: number | null }[];
  signals?: { at: number[]; dir: number | null }[];
  signs?: { kind: string; at: number[]; dir: number | null }[];
}

/** Map markers in world metres; turn is three.js rotation.y. Stops face the road (local +z), trains run along local +x. */
export interface Marks {
  /** y: the map surface it stands on, m over the terrain height. */
  stops: { x: number; z: number; y?: number; turn: number; name: string; ref: string | null; routes: string | null; shelter: boolean; bench: boolean }[];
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

/** Road or path segment and its half width (m). */
export type Seg = [Point, Point, number];

const closest = ([px, pz]: Point, [[ax, az], [bx, bz]]: Seg): Point => {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return [ax + t * dx, az + t * dz];
};
export const segDist = (p: Point, s: Seg) => { const q = closest(p, s); return Math.hypot(p[0] - q[0], p[1] - q[1]); };

/** The segment nearest p, closer than max, with its closest point; null if none. */
function nearest(p: Point, segs: Seg[], max: number) {
  let best: { s: Seg; q: Point; d: number } | null = null;
  for (const s of segs) {
    const d = segDist(p, s);
    if (d < max && (!best || d < best.d)) best = { s, q: closest(p, s), d };
  }
  return best;
}

const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;

/** Bus stop pushed off the road onto the kerb (gap m past its edge), turned to face the road; untouched when no road is within max m. */
export function kerb(p: Point, roads: Seg[], max = 30, gap = 1.5) {
  const n = nearest(p, roads, max);
  if (!n) return { x: r1(p[0]), z: r1(p[1]), turn: 0 };
  const [[ax, az], [bx, bz]] = n.s;
  // road -> stop; a stop on the centre line goes to the right of travel (Canada drives on the right)
  let [dx, dz] = n.d > 0.1 ? [p[0] - n.q[0], p[1] - n.q[1]] : [-(bz - az), bx - ax];
  const l = Math.hypot(dx, dz), off = Math.max(n.d, n.s[2] + gap);
  [dx, dz] = [dx / l, dz / l];
  return { x: r1(n.q[0] + dx * off), z: r1(n.q[1] + dz * off), turn: r2(Math.atan2(-dx, -dz)) };
}

/** Markers: stops on the kerb, short station and lot names, and one train per station on the track at its first stop position. */
export function marks(doc: OsmGround, roads: Seg[], rails: Seg[]): Marks {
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
    stops: doc.stops.map((s) => ({ ...kerb(project(s.at), roads), name: s.name?.replace("Unversity", "University") ?? "Bus stop", ref: s.ref ?? null, routes: s.routes?.replaceAll(";", ", ") ?? null, shelter: s.shelter, bench: s.bench })),
    stations: doc.stations.map((s) => { const [x, z] = project(s.at); return { x: r1(x), z: r1(z), name: `${s.name ?? ""} station`.trim() }; }),
    lots: doc.lots.map((l) => { const [x, z] = project(l.at); return { x: r1(x), z: r1(z), name: short(l.name) }; }),
    trains,
  };
}

/** Mapped furniture a building model draws in its real layout, as "lat,lon" of data/osm_ground.json:
 *  the Kinesiology bike racks and repair station (models/STR_KNA_BIKES). */
const MODELLED = new Set(["51.0773352,-114.1323016", "51.07735,-114.1323308"]);

/** Street furniture per kind as flat x, z, turn (front = local +z, like stops). A tagged direction is kept as mapped; otherwise
 *  it steps off the nearest path or road and faces it. Bollards stay where mapped: they stand in the way on purpose. */
export function props(items: NonNullable<OsmGround["props"]>, ways: Seg[]): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  const [la0, la1, lo0, lo1] = STEEL_BOLLARDS;
  for (const { kind: k, at, dir } of items) {
    if (MODELLED.has(at.join()) || DROPPED.has(at.join())) continue;
    const kind = RESTYLE[at.join()] ?? (k === "bollard" && at[0] >= la0 && at[0] <= la1 && at[1] >= lo0 && at[1] <= lo1 ? "bollard_steel" : k);
    const p = project(at);
    const { x, z, turn } = dir !== null ? { x: r1(p[0]), z: r1(p[1]), turn: r2(Math.PI - dir * RAD) }
      : k.startsWith("bollard") ? { x: r1(p[0]), z: r1(p[1]), turn: 0 } : kerb(p, ways, 15, 0.6);
    (out[kind] ??= []).push(x, z, turn);
  }
  return out;
}

/** Parked cars in a lot: double rows of stalls along its longest edge, some empty, none on a road or path. Flat x, z, heading.
 *  Given plugs (and a lot of PLUG_LOT up), adds a plug_post (flat x, z, turn) every second stall on the head line of each double row. */
export function park(rings: Point[][], roads: Seg[] = [], plugs?: number[]): number[] {
  const outer = rings[0];
  let ux = 1, uz = 0, best = 0, area = 0;
  for (let i = 1; i < outer.length; i++) {
    const [ax, az] = outer[i - 1], [bx, bz] = outer[i], l = Math.hypot(bx - ax, bz - az);
    area += ax * bz - bx * az;
    if (l > best) (best = l), (ux = (bx - ax) / l), (uz = (bz - az) / l);
  }
  if (Math.abs(area) / 2 < MIN_LOT) return [];
  if (Math.abs(area) / 2 < PLUG_LOT) plugs = undefined;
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
        // post on the head line (row 0's far end, shared with row 1) at the line between this stall and the one before, outlets along v
        if (plugs && !row && i % 2) plugs.push(r1(p[0] - ux * STALL_W / 2 + -uz * STALL_D / 2), r1(p[1] - uz * STALL_W / 2 + ux * STALL_D / 2), r2(Math.atan2(-uz, ux)));
        if (hash(i + u0, j + v0) > CAR_FILL) continue;
        out.push(Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, Math.round((turn + (hash(j + v0, i + u0) < 0.5 ? Math.PI : 0)) * 100) / 100);
      }
    }
  return out;
}

/** Colour of a fill: its surface where OSM tags one that looks unlike the kind's own, else the kind's. */
const colorOf = ({ kind, tags }: { kind: MapKind; tags?: Tags }) => SURFACES[kind]?.[tags?.surface ?? ""] ?? MAP_KINDS[kind].color;
const middle = (ring: Point[]): Point => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];

/** Batches per TILE (by feature start point) draped on the ground, trees (mergeTrees: LiDAR, OSM and wood scatter) and their kinds,
 *  parked cars (park), markers (marks) and street furniture (props). */
export function bakeOsmGround(doc: OsmGround, ground: Terrain = terrain()) {
  const tiles = new Map<string, Batch>();
  const at = ([x, z]: Point) => {
    const key = `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`;
    return tiles.get(key) ?? tiles.set(key, new Batch(identity)).get(key)!;
  };
  const wood: Plant[] = [];
  const lines = doc.lines.map((l) => ({ ...l, pts: l.line.map(project), w: lineWidth(l) }));
  const segs = lines.flatMap(({ pts, w }) => pts.slice(1).map((b, i): Seg => [pts[i], b, w / 2]));
  const cars: number[] = [], plugs: number[] = [];
  for (const a of doc.areas) {
    const rs = a.rings.map((r) => r.map(project));
    const k = MAP_KINDS[a.kind];
    at(rs[0][0]).fill(rs, k.y, rgb(colorOf(a)));
    const paving = PAVING[a.osm ?? ""];
    if (paving) at(rs[0][0]).fill(rs, k.y + 0.01, rgb(paving));
    if (a.kind === "wood") wood.push(...scatter(rs));
    const [lat, lon] = a.rings[0][0], [la0, la1, lo0, lo1] = PLUG_BOX;
    if (a.kind === "parking") cars.push(...park(rs, segs, lat > la0 && lat < la1 && lon > lo0 && lon < lo1 ? plugs : undefined));
  }
  for (const { pts, w, kind, highway, crossing, tags } of lines) {
    const k = MAP_KINDS[kind], color = rgb(colorOf({ kind, tags }));
    const b = at(pts[0]);
    // a crosswalk's footway goes under the road, so its paint shows instead of a path-coloured strip
    for (const q of ribbon(pts, w)) b.fill([q], crossing ? MAP_KINDS.road.y - 0.01 : k.y, color);
    if (highway === "steps") for (const q of treads(pts, w)) b.fill([q], k.y + 0.01, rgb(STEP_EDGE));
  }
  const lanes = lines.filter((l) => l.kind === "road").flatMap(({ pts, w, oneway }) => pts.slice(1).map((b, i): Lane => [pts[i], b, w / 2, !!oneway]));
  for (const { at: p, tags } of doc.points ?? []) {
    if (tags.highway !== "turning_circle") continue;
    const c = project(p), l = lines.find((l) => l.kind === "road" && l.pts.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < 0.1));
    if (l) at(c).fill([Array.from({ length: 20 }, (_, k): Point => [c[0] + TURN_R * Math.cos(k * Math.PI / 10), c[1] + TURN_R * Math.sin(k * Math.PI / 10)])], MAP_KINDS.road.y, rgb(colorOf(l)));
  }
  const road = roadDetails({ crossings: (doc.crossings ?? []).map((c) => ({ ...c, at: project(c.at) })),
    signals: (doc.signals ?? []).map((s) => ({ ...s, at: project(s.at) })), signs: (doc.signs ?? []).map((s) => ({ ...s, at: project(s.at) })),
    walks: lines.filter((l) => l.kind === "path").sort((a, b) => +!!b.crossing - +!!a.crossing).map((l) => l.pts) }, lanes);
  for (const q of road.paint) at(q[0]).fill([q], MAP_KINDS.road.y + 0.01, rgb(PAINT));
  const heights = bakeFooting(tiles.values());
  for (const t of tiles.values()) ({ pos: t.fillPos, col: t.fillCol } = ground.drape(t.fillPos, t.fillCol));
  const segsOf = (kind: string) => lines.filter((l) => l.kind === kind).flatMap(({ pts, w }) => pts.slice(1).map((b, i): Seg => [pts[i], b, w / 2]));
  // every barrier in one batch of its own (upright, so not draped): one draw call
  const main = ([lat, lon]: number[]) => lat > BARRIER_BOX[0] && lat < BARRIER_BOX[1] && lon > BARRIER_BOX[2] && lon < BARRIER_BOX[3];
  const upright = barriers((doc.barriers ?? []).filter((b) => main(b.line[0])).map((b) => ({ ...b, line: b.line.map(project) })),
    (doc.points ?? []).filter((p) => main(p.at)).map((p) => ({ at: project(p.at), tags: p.tags })), segs, ground, project);
  const fields = doc.areas.filter((a) => a.kind === "pitch" || a.kind === "track").map((a) => a.rings[0].map(project));
  for (const { rings } of doc.stands ?? []) {
    const ring = rings[0].map(project), m = middle(ring);
    if (fields.length) bleachers(upright, ring, middle(fields.reduce((a, b) => (away(m, b) < away(m, a) ? b : a))), ground); // looks at the nearest field
  }
  // LiDAR locates the top of a canopy, not its trunk. Don't plant a guessed trunk on a path
  // (one crown directly over the Olympic Arch approach blocked the entire view). Keep mapped trees.
  const lidar = (doc.lidar ?? []).map(([lat, lon, h, kind]): Top => [...project([lat, lon]), h, kind]).filter(([x, z]) => footing(heights, x, z) !== MAP_KINDS.path.y);
  const rows = (doc.rows ?? []).map((r) => ({ line: r.line.map(project), kind: leafOf(r.tags) }));
  const mapped = doc.trees.map((t): Plant => [...project(t.at), leafOf(t.tags)]);
  const { trees, kinds: treeKinds } = mergeTrees(mapped, [...wood, ...rows.flatMap((r) => plantRow(r.line, r.kind))], lidar, rows);
  const placed: Record<string, number[]> = { ...props([...(doc.props ?? []), ...PLACED, ...FURNITURE], [...segsOf("road"), ...segsOf("path")]), ...road.props, plug_post: plugs };
  /** The surface each prop stands on, per kind in the order of `props`. */
  const propY = Object.fromEntries(Object.entries(placed).map(([k, v]) => [k, Array.from({ length: v.length / 3 }, (_, i) => footing(heights, v[3 * i], v[3 * i + 1]))]));
  const { stops, ...rest } = marks(doc, segsOf("road"), segsOf("rail"));
  return { tiles: [...tiles.values()], upright, heights, trees, treeKinds, cars, marks: { ...rest, stops: stops.map((s) => ({ ...s, y: footing(heights, s.x, s.z) })) },
    props: placed, propY };
}
