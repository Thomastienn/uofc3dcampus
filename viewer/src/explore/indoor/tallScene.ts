// Spaces open over several storeys, seen from a floor that stands in or beside one: the real floors above and below
// are drawn as scenery, the void edge is a wall or a glass rail, and a cap closes the space at its top.
// Unlit vertex colours like hall/parts.ts, so it looks the same by day and night. Metres are relative to the walked floor.
import * as THREE from "three";
import type { Point } from "../../../../schema/floorplan";
import type { Built, BuiltFloor } from "../../campus/scene";
import { inside, triangulate } from "../../geometry.ts";
import { HALL_LEVELS } from "../hall/plan.ts";
import { Parts } from "../hall/parts.ts";
import type { Steps } from "../../paced.ts";
import { CEILING, slabPlan } from "./surfaces/slabs.ts";
import { look } from "./surfaces/palette.ts";
import { triangles, without } from "../stairs/wells.ts";
import { shellStart } from "./walking/partitions.ts";
import { inside as inHall, OUT } from "../hall/plan.ts";
import { alongPieces, around, CLEAR, NONE, RAIL, unrailed, voids, type Piece, type Tall } from "./tallData.ts";

const SLAB = 4 - CEILING; // m between a ceiling and the floor above it
const RAIL_H = 1.1;
const FLOOR = 0xb9b4aa, CEIL = 0xe9e8e3, OUTER = 0xa9b9c1, EDGE = 0xcfcac0, GLASS = 0xbfdbe8, HANDRAIL = 0x4c5459;

/** Flat triangles at height y, wound to face up or down so the shade matches. */
function lay(parts: Parts, color: number, y: number, tris: Point[][], up: boolean) {
  for (const [a, b, c] of tris) {
    const flip = ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0) !== up;
    const [p, q, r] = [a, b, c].map(([x, z]): [number, number, number] => [x, y, z]);
    parts.face(color, ...(flip ? [p, r, q] : [p, q, r]) as [typeof p, typeof q, typeof r]);
  }
}

/** Another floor of the building: its slab, ceiling (cut where a space stands on it) and walls. `away`: convex outlines cut out of both.
 * `skip`: the walls there are none of its own. */
function* scenery(parts: Parts, g: BuiltFloor, y: number, holes: Point[][], pieces: Piece[], paint: number, away: Point[][], skip: (x: number, z: number) => boolean): Steps<void> {
  const walls = g.walls;
  if (!walls?.length) return;
  const less = (tris: Point[][]) => (away.length ? triangles(without(tris, away)) : tris), shell = shellStart(g), plan = slabPlan(walls, shell, holes), open = alongPieces(walls, pieces);
  yield;
  lay(parts, FLOOR, y + 0.015, less(plan.triangles), true);
  yield;
  lay(parts, CEIL, y + CEILING, less(plan.ceiling), false);
  for (let i = 0; i < walls.length; i += 4) {
    if (i % 256 === 0) yield;
    if ((i < shell || !open(i)) && !skip((walls[i] + walls[i + 2]) / 2, (walls[i + 1] + walls[i + 3]) / 2)) parts.wall(i < shell ? paint : OUTER, walls[i], walls[i + 1], walls[i + 2], walls[i + 3], y, y + CEILING);
  }
}

/** Metres a real metre of height is drawn as: a building whose storeys layout.json fits lower than the walked 4 m (AB, 2.9 m)
 * is stretched, or the ceiling of the floor below stands in the corridor and the floor above under its ceiling. */
function stretch(b: Built) {
  const y = b.floors.map((f) => f.y).sort((a, c) => a - c), storey = Math.max(...y.slice(1).map((v, i) => v - y[i]));
  return storey > 1 ? Math.max(1, 4 / storey) : 1;
}

/** The outline of one space: a wall up from the ceiling to the first floor beside it, then on each floor beside it a slab
 * edge with a glass rail or a wall up to the next one, and the cap. Islands (hole rings) are lower rooms: no wall above them. */
function outline(parts: Parts, glass: Parts, s: Tall, floors: Map<string, BuiltFloor>, w: BuiltFloor, tall: number, paint: number) {
  const y = (id: string) => (floors.get(id)!.y - w.y) * tall, top = (s.top - w.y) * tall;
  const beside = Object.keys(s.edges).filter((id) => floors.has(id)).sort((a, b) => y(a) - y(b));
  const first = beside.length ? y(beside[0]) - SLAB : top;
  const outer = s.rings[0];
  if (first > y(s.floor) + CEILING)
    outer.forEach(([ax, az], i) => parts.wall(paint, ax, az, ...outer[(i + 1) % outer.length], y(s.floor) + CEILING, first));
  beside.forEach((id, k) => {
    const hi = k + 1 < beside.length ? y(beside[k + 1]) - SLAB : top, floor = y(id);
    for (const [ax, az, bx, bz, kind, ring] of s.edges[id]) {
      if (kind === CLEAR) continue;
      if (kind === NONE) { // no slab of this floor beside it: a wall, or nothing round an island
        if (!ring) parts.wall(paint, ax, az, bx, bz, floor - SLAB, hi);
        continue;
      }
      parts.wall(EDGE, ax, az, bx, bz, floor - SLAB, floor);
      if (kind !== RAIL) parts.wall(paint, ax, az, bx, bz, floor, hi);
      else {
        if (hi > floor + CEILING) parts.wall(paint, ax, az, bx, bz, floor + CEILING, hi); // the gallery's ceiling meets the void: solid above it
        glass.wall(GLASS, ax, az, bx, bz, floor, floor + RAIL_H);
        parts.wall(HANDRAIL, ax, az, bx, bz, floor + RAIL_H - 0.06, floor + RAIL_H);
      }
    }
  });
  lay(parts, CEIL, top, triangulate(s.rings), false);
}

/** `holes`: outlines to cut out of its ceiling. `lit`: whether a ceiling fixture may stay. `open(i)`: wall `i` of `w.walls` lies
 * on a void edge, so it has no facade. `pit`: outlines of spaces reaching below the ground, cut out of it (carve.ts).
 * `high`: each space's outline, and its lowest and highest metres over `w` past `w`'s own storey: cut out of the outside model.
 * `among`: the floors `others` are drawn for real, so not as scenery; not `walked`: another floor of the building draws the spaces. */
export interface TallScene { holes: Point[][]; lit(x: number, z: number): boolean; open(i: number): boolean; among(others: Set<string>, walked: boolean): void; pit: Point[][]; high: High[]; dispose(): void }
export interface High { ring: Point[]; low: number; high: number }

/** What floor `w` shows of the tall spaces of its building, or null when it has none (the hand-built Engineering hall draws its own: of that building only those drawn by hand). `away`: outward planes round what it leaves out. */
export function* tallScene(b: Built, w: BuiltFloor, all: Tall[], away: THREE.Plane[] | null = null): Steps<TallScene | null> {
  const hall = b.floors.some((f) => HALL_LEVELS[f.id] != null);
  if (hall) all = all.filter((s) => s.through);
  const { stand, beside } = around(b, w, all), near = [...stand, ...beside];
  // the rest of a hall that comes in pieces, seen through them
  const spaces = [...near, ...all.filter((s) => s.through && !near.includes(s) && near.some((o) => o.through && o.hall === s.hall))];
  if (!spaces.length) return null;
  const floors = new Map(b.floors.map((f) => [f.id, { ...f, ...f.walls && unrailed(f.walls, shellStart(f), all, f.id) }]));
  const built: Point[][] = hall ? [[[OUT[0], OUT[1]], [OUT[2], OUT[1]], [OUT[2], OUT[3]], [OUT[0], OUT[3]]]] : [];
  const parts = new Parts(), other = new Map<string, Parts>(), glass = new Parts(), tall = stretch(b), paint = parseInt(look(w.id.split("/")[0]).paint.slice(1), 16);
  const ids = new Set(spaces.flatMap((s) => [s.floor, ...Object.keys(s.edges)]));
  ids.delete(w.id);
  for (const id of ids) {
    const g = floors.get(id);
    const holes = all.filter((s) => s.floor === id && (spaces.includes(s) || !s.rings.length)).flatMap((s) => s.cut);
    if (g) yield* scenery(other.set(id, new Parts()).get(id)!, g, (g.y - w.y) * tall, holes, spaces.flatMap((s) => s.edges[id] ?? []), paint, [...voids(all, id), ...built], hall ? inHall : () => false);
  }
  for (const s of spaces) if (s.rings.length) yield, outline(parts, glass, s, floors, w, tall, paint);
  const solid = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, clippingPlanes: away, clipIntersection: true });
  const pane = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.3, depthWrite: false, clippingPlanes: away, clipIntersection: true });
  const floorsDrawn = new Map([...other].map(([id, p]) => [id, p.mesh(solid)]));
  const own = [parts.mesh(solid), glass.mesh(pane)], meshes = [...own, ...floorsDrawn.values()];
  w.group.add(...meshes);
  const rings = stand.flatMap((s) => s.rings);
  return {
    holes: stand.flatMap((s) => s.cut),
    lit: (x: number, z: number) => rings.filter((r) => inside([x, z], r)).length % 2 === 0,
    open: alongPieces(w.walls ?? new Float32Array(), spaces.flatMap((s) => s.edges[w.id] ?? [])),
    among(others, walked) {
      for (const m of own) m.visible = walked;
      for (const [id, m] of floorsDrawn) m.visible = walked && !others.has(id);
    },
    high: spaces.flatMap((s): High[] => s.rings.length ? [{ ring: s.rings[0], low: stand.includes(s) ? CEILING : (floors.get(s.floor)!.y - w.y) * tall, high: (s.top - w.y) * tall }] : []),
    pit: beside.filter((s) => floors.get(s.floor)!.y < 0).map((s) => s.rings[0]),
    dispose() {
      for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); }
      solid.dispose();
      pane.dispose();
    },
  };
}
