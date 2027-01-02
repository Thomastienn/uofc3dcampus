// Floorplan JSON -> world-space geometry batches. Pure (no DOM), run offline by bake.ts.
import type { BBox, BuildingFile, Floor, FloorCredit, Point, Primitive } from "../../../schema/floorplan";
import { Batch, CONTEXT, FURNITURE, inside, rings, roles, toWorld, unionBBox, type Xform } from "../geometry.ts";
import type { Room } from "./floors.ts";
import { cutaway, type Cutaway } from "./plan/cutaway.ts";
import { atOutline } from "./plan/pastOutline.ts";
import { sided } from "./plan/shade.ts";
import type { Area } from "./selection/underTap.ts";

export interface LayoutEntry {
  status: "placed" | "other_component" | "unplaced";
  component: number;
  center: [number, number];
  size: [number, number];
  residualM: number | null;
  nObs: number;
  /** y: metres above the building's ground floor; region: page area of a raster plan (pt), set by its OSM fit */
  floors: Record<string, Xform & { y: number; region?: BBox }>;
}

export const WALL_H = 1.2; // interior wall height, low so rooms stay readable from above
export const SHELL_H = 3.6;
export const SILL = 1; // solid wall under a walked floor's windows (interior/walkClip.ts)
const BLOCK_H = 8; // context buildings with no floorplan
const SCRAP = 0.2; // m, a wall shorter than this stands on its own nowhere
const OPEN_TOL = 0.03, MIN_WALL = 0.03; // m: an edge this close to a neighbour's is shared; shorter wall runs are slivers (a door jamb is as short as its wall is thick, 0.04 or more)
/** m, longest side of a hole in a space that is a pillar, and least of one that is an opening onto the storey below. */
export const PILLAR_MAX = 1.2, VOID_MIN = 3;

const within = (b: BBox, r: BBox) => b[0] >= r[0] && b[1] >= r[1] && b[2] <= r[2] && b[3] <= r[3];
const pad = (b: BBox, m: number): BBox => [b[0] - m, b[1] - m, b[2] + m, b[3] + m];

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

/**
 * Parts of each space outline (page pt) to wall: those no other space's edge lies on. The plan draws a wall as a gap
 * its thickness wide between two spaces; spaces drawn edge to edge have no wall there (a doorway, a counter, open seating),
 * nor has one whose outline comes back along itself: a line the plan draws across it.
 */
export function wallRuns(polys: Point[][], mpp: number): [Point, Point][][] {
  const tol = OPEN_TOL / mpp, min = MIN_WALL / mpp;
  const all = polys.flatMap((p, k) => p.map((c, i) => {
    const d = p[(i + 1) % p.length];
    return { k, c, d, box: [Math.min(c[0], d[0]) - tol, Math.min(c[1], d[1]) - tol, Math.max(c[0], d[0]) + tol, Math.max(c[1], d[1]) + tol] };
  }));
  const runs: [Point, Point][][] = polys.map(() => []);
  for (const edge of all) {
    const { k, c: a, d: b, box } = edge;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-9) continue;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const off = (p: Point) => (p[0] - a[0]) * uy - (p[1] - a[1]) * ux;
    const along = (p: Point) => (p[0] - a[0]) * ux + (p[1] - a[1]) * uy;
    const at = (t: number): Point => [a[0] + ux * t, a[1] + uy * t];
    const cover: number[][] = [];
    for (const o of all) {
      if (o === edge || o.box[0] > box[2] || o.box[2] < box[0] || o.box[1] > box[3] || o.box[3] < box[1]) continue;
      // a long edge can drift out of tolerance at its far end: keep the stretch within it, unless the edge crosses this one
      const c = along(o.c), run = along(o.d) - c, from = off(o.c), drift = off(o.d) - from;
      if (o.k === k && run > -0.95 * Math.hypot(run, drift)) continue; // its own outline: only the way back
      let s = 0, e = 1;
      if (Math.abs(from) > tol || Math.abs(from + drift) > tol) {
        if (Math.abs(drift) > 0.05 * Math.abs(run)) continue;
        const ends = [(-tol - from) / drift, (tol - from) / drift];
        s = Math.max(0, Math.min(...ends));
        e = Math.min(1, Math.max(...ends));
        if (!(s < e)) continue;
      }
      const lo = Math.max(0, Math.min(c + s * run, c + e * run)), hi = Math.min(len, Math.max(c + s * run, c + e * run));
      if (hi > lo) cover.push([lo, hi]);
    }
    cover.sort((p, q) => p[0] - q[0]).push([len, len]);
    let t = 0;
    for (const [lo, hi] of cover) {
      if (lo - t >= min || (t === 0 && lo === len)) runs[k].push([at(t), at(lo)]); // a whole edge is no sliver: a curve is drawn in steps this short
      t = Math.max(t, hi);
    }
  }
  // a step in the line where two open spaces meet leaves a scrap that no other wall touches
  const ends = new Map<string, { r: [Point, Point]; p: Point }[]>(), cell = (p: Point, i = 0, j = 0) => `${Math.floor(p[0] / tol) + i},${Math.floor(p[1] / tol) + j}`;
  for (const r of runs.flat()) for (const p of r) ends.get(cell(p))?.push({ r, p }) ?? ends.set(cell(p), [{ r, p }]);
  const met = (r: [Point, Point], p: Point) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => ends.get(cell(p, i, j))?.some((o) => o.r !== r && Math.hypot(p[0] - o.p[0], p[1] - o.p[1]) < tol)));
  return runs.map((list) => list.filter((r) => Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]) >= SCRAP / mpp || r.some((p) => met(r, p))));
}

/** Holes the plan cuts in a space, page pt: `polygon` is only the largest ring of its shape. A pillar's is left out (a prop), and a
 *  corridor's onto the storey below, which has a guard rail and no wall. */
function holes(floor: Floor, mpp: number) {
  const prims = new Map(floor.primitives.map((p) => [p.id, p]));
  return floor.spaces.map((s) => s.shapeIds.flatMap((id) => {
    const p = prims.get(id);
    return p?.kind === "path" ? rings(p.commands) : [];
  }).filter((r) => {
    const [w, h] = [0, 1].map((i) => (Math.max(...r.map((p) => p[i])) - Math.min(...r.map((p) => p[i]))) * mpp), big = Math.max(w, h);
    return r.length > 3 && big > PILLAR_MAX && size(r) < 0.99 * size(s.polygon) &&
      (s.kind !== "corridor" || big < VOID_MIN || floor.spaces.some((o) => o !== s && size(o.polygon) < 1.1 * size(r) && inside(o.centroid, r)));
  }));
}

/** Walls of a floor's spaces, page pt, each with the index of its space. An elevator shaft is closed even where its door is drawn open,
 * and a stair in the open has none, nor has the space beside it where it opens onto it. */
export function planWalls(floor: Floor, mpp: number): { space: number; run: Point[]; ring: Point[] }[] {
  const cut = holes(floor, mpp);
  const all = floor.spaces.flatMap((s, space) => s.polygon.length > 2 ? [s.polygon, ...cut[space]].map((ring) => ({ space, ring })) : []);
  return wallRuns(all.map((a) => a.ring), mpp).flatMap((runs, i) => {
    const { space, ring } = all[i];
    if (floor.spaces[space].open) return [];
    return (floor.spaces[space].kind === "elevator" ? [[...ring, ring[0]]] : runs).map((run) => ({ space, run, ring }));
  });
}

/** Shared across buildings: placed footprints (world m) and context blocks already drawn. */
export interface Campus {
  placedIds: Set<string>;
  placedBoxes: BBox[];
  blockKeys: Set<string>;
  /** Whether a building stands there today; a plan can be older than what it shows next door. */
  stands?: (x: number, z: number) => boolean;
}

function addGround(floor: Floor, x: Xform, c: Campus, blocks: Batch) {
  const role = roles(floor);
  const neighbours = new Map(floor.features.filter((f) => f.kind === "neighbour_building").flatMap((f) => f.shapeIds.map((i) => [i, f] as const)));
  for (const p of floor.primitives) {
    // only neighbour blocks: the plan's own ground (roads, sidewalks, lawn) never lines up with the OSM ground and covered it in plates
    if (p.kind !== "path" || role.get(p.id) !== "neighbour_building") continue;
    const f = neighbours.get(p.id)!;
    if (f.refBuildingId && c.placedIds.has(f.refBuildingId)) continue;
    const [cx, cz] = toWorld(x, (p.bbox[0] + p.bbox[2]) / 2, (p.bbox[1] + p.bbox[3]) / 2);
    if (c.placedBoxes.some((b) => cx > b[0] && cx < b[2] && cz > b[1] && cz < b[3])) continue;
    if (c.stands && !c.stands(cx, cz)) continue;
    const key = `${Math.round(cx / 4)},${Math.round(cz / 4)}`; // same block seen from several pages
    if (c.blockKeys.has(key) || !p.fill) continue;
    c.blockKeys.add(key);
    const rs = rings(p.commands);
    for (const ring of rs) blocks.walls(ring, 0, BLOCK_H);
    blocks.fill(rs, BLOCK_H, p.fill);
  }
}

/** Area as baked: the ring as steps from point to point, x, z, x, z... in decimetres, the first from the world origin (half the bytes of plain points). */
export type BakedArea = Omit<Area, "ring"> & { steps: number[] };

const size = (r: Point[]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0));

/** Baked (bake.ts): a floor's areas, the spaces first, smallest first, then its plate: the first one around a point is what is drawn there. */
export function floorAreas(floor: Floor, x: Xform): BakedArea[] {
  const steps = (ring: Point[]) => {
    let at = [0, 0];
    return ring.flatMap((p) => {
      const to = toWorld(x, ...p).map((v) => Math.round(v * 10)), step = [to[0] - at[0], to[1] - at[1]];
      at = to;
      return step[0] || step[1] ? step : [];
    });
  };
  const ids = new Set(floor.features.filter((f) => f.kind === "floor_outline").flatMap((f) => f.shapeIds));
  const plate = floor.primitives.flatMap((p) => (p.kind === "path" && ids.has(p.id) ? rings(p.commands) : [])), parts = atOutline(plate, x.mpp);
  return [
    ...[...floor.spaces].sort((a, b) => size(a.polygon) - size(b.polygon)).flatMap((s) => (s.kind === "corridor" ? parts(s.polygon) : [s.polygon])
      .map((ring) => ({ ...(s.label && s.kind !== "corridor" && { id: s.id }), ...(s.label && { label: s.label }), kind: s.kind, steps: steps(ring) }))),
    ...plate.map((r) => ({ steps: steps(r) })),
  ];
}

export interface BakedFloor {
  id: string;
  level: string;
  order: number;
  /** Metres above the building's ground floor (layout.json). */
  y: number;
  x: Xform;
  region: BBox;
  /** Raster-only page: its walls are an image, drawn at runtime from the floor file. */
  raster: boolean;
  plan: Batch;
  shell: Batch;
  /** The plan as it is drawn; null for a raster-only page. */
  cut: Cutaway | null;
  /** Labelled spaces: [label, world x, world z] at the centroid, space id (= its NavGraph node id), 1 for a washroom. */
  rooms: Room[];
  /** Numbers the plan prints that no labelled space has: [text, world x, world z]. Left out when there are none. */
  prints?: [string, number, number][];
  /** What a tap on the floor lands on (underTap.ts). */
  areas: BakedArea[];
  /** The plans draw no steps in some stairs up from it: their shape is a guess (interior/planProps/stairs.ts). */
  guessedStairs?: true;
  /** Sources other than the building's floor plan for what is drawn on it. */
  credits?: FloorCredit[];
  /** Its elevators (map/places/lifts.ts): [world x, world z, number in the building]. Missing in an older bake. */
  lifts?: [number, number, number][];
}

export function bakeBuilding(d: BuildingFile, entry: LayoutEntry, c: Campus) {
  let blocks: Batch | null = null;
  const floors: BakedFloor[] = [];
  const sorted = [...d.floors].sort((a, b) => a.order - b.order);
  const groundFloor = sorted.find((f) => f.order >= 1) ?? sorted[0];
  for (const floor of sorted) {
    if (!entry.floors[floor.id]) continue;
    const { y, ...x } = entry.floors[floor.id];
    const fp = footprint(floor);
    const region = fp ? pad(fp, 15) : x.region ?? ([0, 0, ...floor.pageSize] as BBox);
    const plan = new Batch(x), shell = new Batch(x);
    // read off an image: a scan, or a plan pasted over an older one whose rooms are still in the page (trace_raster.py)
    const raster = !!floor.walls?.length || (!fp && !floor.spaces.some((s) => s.shapeIds.length));
    const rooms = floor.spaces.filter((s) => s.label).map((s): Room => {
      const [wx, wz] = toWorld(x, ...s.centroid);
      const r: Room = [s.label!, Math.round(wx * 10) / 10, Math.round(wz * 10) / 10, s.id];
      if (s.kind === "washroom") r.push(1);
      return r;
    });
    const baked: BakedFloor = { id: floor.id, level: floor.level, order: floor.order, y, x, region, raster, plan, shell, cut: null, rooms, areas: floorAreas(floor, x), ...(floor.credits && { credits: floor.credits }) };
    floors.push(baked);
    if (floor === groundFloor && (fp || !raster)) { // a scan's "roads" are plan lines; a pasted plan has real ones around it
      blocks = new Batch(x);
      addGround(floor, x, c, blocks);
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
      if (r === "floor_outline") for (const ring of rings(p.commands)) shell.walls(ring, 0, SHELL_H);
    }
    // corridors too: the plan's wall is as thick as the gap to the next space, a face on each side
    for (const { run, ring } of planWalls(floor, x.mpp)) for (const wall of sided(run, ring, 1 / x.mpp)) plan.walls(wall, 0, WALL_H);
    const named = new Set(rooms.map((r) => r[0])), outlines = floor.features.filter((f) => f.kind === "floor_outline").flatMap((f) => f.shapeIds);
    const plates = floor.primitives.flatMap((p) => (p.kind === "path" && outlines.includes(p.id) ? rings(p.commands) : []));
    const prints = floor.primitives.flatMap((p): [string, number, number][] => { // no digit: the building's name; off the plate: the scale bar's
      if (p.kind !== "text" || !/\d/.test(p.text) || named.has(p.text) || !plates.some((r) => inside(p.origin, r))) return [];
      const [wx, wz] = toWorld(x, ...p.origin);
      return [[p.text, Math.round(wx * 10) / 10, Math.round(wz * 10) / 10]];
    });
    if (prints.length) baked.prints = prints;
    baked.cut = cutaway({ primitives: floor.primitives.filter(keep) }, x, WALL_H, d.id);
  }
  return { blocks, floors };
}
