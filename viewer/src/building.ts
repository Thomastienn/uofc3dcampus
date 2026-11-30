// Floorplan JSON -> world-space geometry batches. Pure (no DOM), run offline by bake.ts.
import type { BBox, BuildingFile, Floor, Primitive } from "../../schema/floorplan";
import { Batch, CONTEXT, FURNITURE, rings, roles, toWorld, unionBBox, type Xform } from "./geometry.ts";

export interface LayoutEntry {
  status: "placed" | "other_component" | "unplaced";
  component: number;
  center: [number, number];
  size: [number, number];
  residualM: number | null;
  nObs: number;
  /** region: page area of a raster plan (pt), set by its OSM fit */
  floors: Record<string, Xform & { region?: BBox }>;
}

export const WALL_H = 1.2; // interior wall height, low so rooms stay readable from above
export const SHELL_H = 3.6;
const BLOCK_H = 8; // context buildings with no floorplan

/** Order 0 is G1; without a G1, floor 01 is the ground floor. */
const levelIndex = (order: number, hasG: boolean) => (order >= 1 && !hasG ? order - 1 : order);
const white = (c: number[] | null) => !!c && c.every((v) => v > 0.99);
const within = (b: BBox, r: BBox) => b[0] >= r[0] && b[1] >= r[1] && b[2] <= r[2] && b[3] <= r[3];
const pad = (b: BBox, m: number): BBox => [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
const GROUND_Y: Record<string, number> = { property_boundary: -0.5, parking: -0.4, road: -0.35, sidewalk: -0.3 };

/** Footprint bbox of a floor (page pt), or null for raster-only pages. */
function footprint(floor: Floor): BBox | null {
  const ids = new Set(floor.features.filter((f) => f.kind === "building_footprint" || f.kind === "floor_outline").flatMap((f) => f.shapeIds));
  return ids.size ? unionBBox(floor, ids) : null;
}

/** Primitives that belong to this building's plan (no basemap, no map furniture). */
export function planFilter(floor: Floor) {
  const role = roles(floor);
  const fp = footprint(floor);
  const area = fp && pad(fp, 10);
  return (p: Primitive) => {
    const r = role.get(p.id) ?? "";
    if (CONTEXT.has(r) || r === "annotation" || r === "building_footprint" || FURNITURE.test(p.layer)) return false;
    return r !== "" || !area || within(p.bbox, area);
  };
}

/** Shared across buildings: placed footprints (world m) and context blocks already drawn. */
export interface Campus {
  placedIds: Set<string>;
  placedBoxes: BBox[];
  blockKeys: Set<string>;
}

function addGround(floor: Floor, x: Xform, c: Campus, g: Batch, blocks: Batch) {
  const role = roles(floor);
  const neighbours = new Map(floor.features.filter((f) => f.kind === "neighbour_building").flatMap((f) => f.shapeIds.map((i) => [i, f] as const)));
  for (const p of floor.primitives) {
    const r = role.get(p.id) ?? "";
    if (p.kind !== "path" || !CONTEXT.has(r)) continue;
    const rs = rings(p.commands);
    if (r === "neighbour_building") {
      const f = neighbours.get(p.id)!;
      if (f.refBuildingId && c.placedIds.has(f.refBuildingId)) continue;
      const [cx, cz] = toWorld(x, (p.bbox[0] + p.bbox[2]) / 2, (p.bbox[1] + p.bbox[3]) / 2);
      if (c.placedBoxes.some((b) => cx > b[0] && cx < b[2] && cz > b[1] && cz < b[3])) continue;
      const key = `${Math.round(cx / 4)},${Math.round(cz / 4)}`; // same block seen from several pages
      if (c.blockKeys.has(key) || !p.fill) continue;
      c.blockKeys.add(key);
      for (const ring of rs) blocks.walls(ring, 0, BLOCK_H);
      blocks.fill(rs, BLOCK_H, p.fill);
      continue;
    }
    if (p.fill && p.fillOpacity > 0) g.fill(rs, GROUND_Y[r] ?? -0.45, p.fill);
    if (p.stroke) g.stroke(rs, -0.25, p.stroke);
  }
}

export interface BakedFloor {
  id: string;
  level: string;
  order: number;
  /** Storeys above the ground floor (G1 if the building has one, else 01). */
  index: number;
  x: Xform;
  region: BBox;
  /** Raster-only page: its walls are an image, drawn at runtime from the floor file. */
  raster: boolean;
  plan: Batch;
  shell: Batch;
  /** Labelled spaces: [label, world x, world z] at the centroid, space id (= its NavGraph node id). */
  rooms: [string, number, number, string][];
}

export function bakeBuilding(d: BuildingFile, entry: LayoutEntry, c: Campus) {
  let ground: Batch | null = null, blocks: Batch | null = null;
  const floors: BakedFloor[] = [];
  const sorted = [...d.floors].sort((a, b) => a.order - b.order);
  const groundFloor = sorted.find((f) => f.order >= 1) ?? sorted[0];
  for (const floor of sorted) {
    const x = entry.floors[floor.id];
    if (!x) continue;
    const fp = footprint(floor);
    const region = fp ? pad(fp, 15) : x.region ?? ([0, 0, ...floor.pageSize] as BBox);
    const index = levelIndex(floor.order, sorted.some((f) => f.order === 0));
    const plan = new Batch(x), shell = new Batch(x);
    const raster = !fp && !floor.spaces.some((s) => s.shapeIds.length); // traced spaces (trace_raster.py) have no shapes
    const rooms = floor.spaces.filter((s) => s.label).map((s): [string, number, number, string] => {
      const [wx, wz] = toWorld(x, ...s.centroid);
      return [s.label!, Math.round(wx * 10) / 10, Math.round(wz * 10) / 10, s.id];
    });
    floors.push({ id: floor.id, level: floor.level, order: floor.order, index, x, region, raster, plan, shell, rooms });
    if (floor === groundFloor && !raster) { // raster pages: "roads" found there are plan lines
      ground = new Batch(x);
      blocks = new Batch(x);
      addGround(floor, x, c, ground, blocks);
    }
    if (raster) {
      for (const w of floor.walls ?? []) plan.walls(w, 0, WALL_H); // traced spaces are too rough to wall
      continue;
    }
    const keep = planFilter(floor);
    const role = roles(floor);
    for (const p of floor.primitives) {
      if (p.kind !== "path" || !keep(p)) continue;
      const r = role.get(p.id) ?? "";
      if (r === "halo" || (r === "" && white(p.fill) && white(p.stroke))) continue; // label halos
      const rs = rings(p.commands);
      const y = r === "floor_outline" ? 0 : r === "space" ? 0.03 : 0.06;
      if (p.fill && p.fillOpacity > 0) plan.fill(rs, y, p.fill);
      if (p.stroke) plan.stroke(rs, 0.09, p.stroke);
      if (r === "floor_outline") for (const ring of rs) shell.walls(ring, 0, SHELL_H);
    }
    // a line between two corridor pieces is open floor: corridors get no walls of their own (rooms and the shell wall them)
    for (const s of floor.spaces) if (s.polygon.length > 2 && s.kind !== "corridor") plan.walls([...s.polygon, s.polygon[0]], 0, WALL_H);
  }
  return { ground, blocks, floors };
}
