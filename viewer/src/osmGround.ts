// OpenStreetMap ground (data/osm_ground.json from scripts/fetch_osm.py ground) -> world-space batches and tree points.
// Pure (no DOM): bake.ts runs it offline, the viewer imports MAP_KINDS for the legend.
import type { Color, Point } from "../../schema/floorplan";
import { Batch, inside } from "./geometry.ts";

/** Map kinds: legend label, colour (sRGB hex) and height. All sit below the floorplan ground (-0.5..-0.25), so plans win. */
export const MAP_KINDS = {
  grass: { label: "Grass", color: 0xc8d9b4, y: -0.95 },
  wood: { label: "Trees", color: 0xa8c495, y: -0.93 },
  pitch: { label: "Sports field", color: 0xa9d18e, y: -0.91 },
  track: { label: "Running track", color: 0xd4a48a, y: -0.89 },
  water: { label: "Water", color: 0xaacbe3, y: -0.87 },
  parking: { label: "Parking", color: 0xd5d6da, y: -0.85 },
  plaza: { label: "Plaza", color: 0xf2efe8, y: -0.83 },
  road: { label: "Road", color: 0xbfc2c9, y: -0.79 },
  path: { label: "Path", color: 0xf7f5f0, y: -0.75 },
  rail: { label: "Rail", color: 0x8e8e96, y: -0.71 },
} as const;
export type MapKind = keyof typeof MAP_KINDS;

/** Road width (m) by OSM highway class; anything else uses the kind default below. */
const WIDTH: Record<string, number> = {
  motorway: 16, trunk: 14, primary: 13, secondary: 11, tertiary: 9, residential: 7, unclassified: 7, living_street: 6,
  busway: 7, service: 4.5, steps: 2, pedestrian: 4,
};
const KIND_WIDTH = { road: 6, path: 2.5, rail: 3 };
const TREE_STEP = 14; // m between scattered trees in wooded areas
const TILE = 4000; // m; one batch per tile keeps int16 positions at ~0.12 m over the 35 km the far sites span

// world origin as scripts/build_layout.py (LAT0, LON0, EARTH_R): x east, z south, equirectangular
const LAT0 = 51.078, LON0 = -114.13, R = 6371008.8, RAD = Math.PI / 180;
export const project = ([lat, lon]: number[]): Point => [(lon - LON0) * RAD * R * Math.cos(LAT0 * RAD), -(lat - LAT0) * RAD * R];

export interface OsmGround {
  areas: { kind: MapKind; rings: number[][][] }[];
  lines: { kind: "road" | "path" | "rail"; highway: string | null; line: number[][] }[];
  trees: number[][];
}

const rgb = (hex: number): Color => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
const identity = { mpp: 1, origin: [0, 0] as [number, number] };
/** Deterministic 0..1 noise per grid cell, so rebakes give the same trees. */
const hash = (i: number, j: number) => ((Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1 + 1) % 1;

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

/** Jittered grid of tree points inside the rings (even-odd, so holes stay clear). */
export function scatter(rings: Point[][], step = TREE_STEP): Point[] {
  const xs = rings.flat().map((p) => p[0]), zs = rings.flat().map((p) => p[1]);
  const out: Point[] = [];
  for (let i = Math.floor(Math.min(...xs) / step); i * step < Math.max(...xs); i++)
    for (let j = Math.floor(Math.min(...zs) / step); j * step < Math.max(...zs); j++) {
      const p: Point = [(i + hash(i, j)) * step, (j + hash(j, i)) * step];
      if (rings.filter((r) => inside(p, r)).length % 2) out.push(p);
    }
  return out;
}

/** Batches per TILE (by feature start point) and flat tree x, z pairs (OSM trees plus trees scattered in woods). */
export function bakeOsmGround(doc: OsmGround): { tiles: Batch[]; trees: number[] } {
  const tiles = new Map<string, Batch>();
  const at = ([x, z]: Point) => {
    const key = `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`;
    return tiles.get(key) ?? tiles.set(key, new Batch(identity)).get(key)!;
  };
  const trees: Point[] = doc.trees.map(project);
  for (const a of doc.areas) {
    const rs = a.rings.map((r) => r.map(project));
    const k = MAP_KINDS[a.kind];
    at(rs[0][0]).fill(rs, k.y, rgb(k.color));
    if (a.kind === "wood") trees.push(...scatter(rs));
  }
  for (const l of doc.lines) {
    const pts = l.line.map(project), k = MAP_KINDS[l.kind];
    const b = at(pts[0]);
    for (const q of ribbon(pts, WIDTH[l.highway ?? ""] ?? KIND_WIDTH[l.kind])) b.fill([q], k.y, rgb(k.color));
  }
  return { tiles: [...tiles.values()], trees: trees.flatMap(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]) };
}
