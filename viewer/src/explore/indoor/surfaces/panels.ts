// The wall faces of a walked storey, floor to ceiling, with their windows, and the wall over each door.
import * as THREE from "three";
import type { Point, SpaceKind } from "../../../../../schema/floorplan";
import { SHELL_H, SILL } from "../../../campus/building.ts";
import type { BuiltFloor } from "../../../campus/scene";
import type { Steps } from "../../../paced.ts";
import type { DoorSet } from "./doorSets.ts";
import { kindOf, type Face } from "./faces.ts";
import { BAY, finishes } from "./textures/finishes.ts";
import type { Glazing } from "./palette.ts";
import { wallV, type Row } from "./textures/walls.ts";

const BIT = 0.25; // m, how finely a wall follows the steps over it
const LIFT = 0.01; // m, how far the two faces of a wall without thickness stand apart
const ROWS: Partial<Record<SpaceKind, Row>> = { corridor: "corridor", elevator: "corridor", washroom: "washroom", stair: "stair" };
const rowOf = (f: Face): Row => (f.space && ROWS[kindOf(f.space)!]) ?? "room";

/** The heights a wall from a to b ends at, evenly along it: `high` at both ends, or at every bit of it where `top` is lower. */
export function heads([ax, az]: Point, [bx, bz]: Point, low: number, high: number, top?: (x: number, z: number) => number) {
  const n = top ? Math.ceil(Math.hypot(bx - ax, bz - az) / BIT) : 1;
  const all = Array.from({ length: n + 1 }, (_, i) => Math.max(low, Math.min(high, top?.(ax + i / n * (bx - ax), az + i / n * (bz - az)) ?? high)));
  return all.some((h) => h < high) ? all : [high, high];
}

/** Reuse walkClip's live door planes. Each face between two openings is a textured
 * rectangle, so its baseboard and panelling disappear with the opened door.
 * `lining`: outer walls to close above walkClip's sill. `top`: how high they may stand at x, z, under a stair or steps. */
export function* paneling(group: THREE.Group, f: BuiltFloor, all: Face[], glazing: Glazing, doors: DoorSet[], lining: number[], surround: [Point, Point][], wall?: THREE.Mesh, top?: (x: number, z: number) => number): Steps<void> {
  const pos: number[] = [], uv: number[] = [], color: number[] = [];
  /** A flat piece from a to b (ground plan) between two heights. */
  function panel(row: Row, ax: number, az: number, bx: number, bz: number, low: number, high = SHELL_H) {
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
    if (length < 1e-3) return;
    const start = (ax * dx + az * dz) / length, light = 0.8 + 0.2 * Math.abs((dx + 0.35 * dz) / length);
    const ends = heads([ax, az], [bx, bz], low, high, top), cut = ends.length - 1;
    for (let i = 0; i < cut; i++) for (const [k, h] of [[0, low], [1, low], [1, ends[i + 1]], [0, low], [1, ends[i + 1]], [0, ends[i]]]) {
      const t = (i + k) / cut;
      pos.push(ax + t * dx, h, az + t * dz);
      uv.push((start + t * length) / BAY, wallV(row, h));
      color.push(light, light, light);
    }
  }
  /** The sill or the head of a window: flat, plain paint. */
  function shelf(a: Point, b: Point, c: Point, d: Point, h: number, light: number) {
    for (const [x, z] of [a, b, c, a, c, d]) {
      pos.push(x, h, z);
      uv.push(0.3, wallV("room", 1.6));
      color.push(light, light, light);
    }
  }
  for (const face of all) {
    yield;
    const { x, z, ux, uz, nx, nz, length, panes } = face, row = rowOf(face), lift = face.shared ? LIFT : 0;
    const at = (s: number, off = lift): Point => [x + ux * s + nx * off, z + uz * s + nz * off];
    let done = 0;
    for (const { from, to, deep, full } of panes) {
      const a = at(from), b = at(to), c = at(to, -deep), d = at(from, -deep), sill = full ? 0.02 : SILL;
      panel(row, ...at(done), ...a, 0);
      panel(row, ...a, ...b, 0, sill);
      panel(row, ...a, ...b, glazing.head);
      shelf(a, b, c, d, sill, 1);
      shelf(a, b, c, d, glazing.head, 0.82);
      panel("room", ...a, ...d, sill, glazing.head);
      panel("room", ...b, ...c, sill, glazing.head);
      done = to;
    }
    panel(row, ...at(done), ...at(length), 0);
  }
  for (let i = 0; i < lining.length; i += 4) panel("room", lining[i], lining[i + 1], lining[i + 2], lining[i + 3], SILL);
  // Avoid looking into empty space past a traced plan's movement bounds.
  for (const [a, b] of surround) panel("room", ...a, ...b, 0);
  // A doorway in the drawing breaks the whole wall up to the ceiling. Close it over the door, level with the wall on both sides.
  yield;
  for (const { x, z, rot, width, sides } of doors) for (const { off, face } of sides) {
    const ux = Math.cos(rot) * width / 2, uz = -Math.sin(rot) * width / 2, cx = x + Math.sin(rot) * off, cz = z + Math.cos(rot) * off;
    panel(face ? rowOf(face) : "room", cx - ux, cz - uz, cx + ux, cz + uz, 2.2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  const source = wall?.material as THREE.Material | undefined;
  group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    map: finishes(f.id.split("/")[0]).wall, side: THREE.DoubleSide, vertexColors: true,
    clippingPlanes: source?.clippingPlanes ?? null, clipIntersection: true,
  })));
}
