// The wall faces of a walked storey, floor to ceiling, with their windows, and the wall over each door.
import * as THREE from "three";
import type { Point, SpaceKind } from "../../../../../schema/floorplan";
import { SHELL_H, SILL } from "../../../campus/building.ts";
import type { BuiltFloor } from "../../../campus/scene";
import type { Steps } from "../../../paced.ts";
import type { DoorSet } from "./doorSets.ts";
import { kindOf, type Face } from "./faces.ts";
import { wallOf, type Style } from "./looks.ts";
import { EXPOSED, type LightMap } from "./slabs.ts";
import { BAY, finishes, flats } from "./textures/finishes.ts";
import type { Glazing } from "./palette.ts";
import { kindV, wallV, type Row } from "./textures/walls.ts";
import { whiteWall } from "./textures/white.ts";
import type { WallLook } from "../../../interior/roomUse/looks.ts";

const BIT = 0.25; // m, how finely a wall follows the steps over it
const LIFT = 0.01; // m, how far the two faces of a wall without thickness stand apart
const RAIL_AT = [0.98, 1.1]; // m, a chair rail's foot and top
const OFF = 0.6; // m from a wall to where its light is read (shade.ts darkens the floor up to 0.55)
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
export function* paneling(group: THREE.Group, f: BuiltFloor, all: Face[], glazing: Glazing, doors: DoorSet[], lining: number[], surround: [Point, Point][], { finish, rooms }: Style, light: LightMap | undefined, middle: Point, wall?: THREE.Mesh, top?: (x: number, z: number) => number): Steps<void> {
  const building = f.id.split("/")[0], flat = finish === "plain" ? flats(building).wall : null, tint = new THREE.Color();
  const sheet = () => ({ pos: [] as number[], uv: [] as number[], lit: [] as number[], color: [] as number[] }), own = sheet(), white = sheet();
  /** One corner: `u` metres along the wall. `off`: from the wall to where its light is read, clear of the shade at its foot. */
  function corner(row: Row, seen: WallLook | undefined, x: number, h: number, z: number, u: number, shade: number, [ox, oz]: Point) {
    const s = seen && !flat ? white : own, c = seen ? seen.color : flat?.[row];
    s.pos.push(x, h, z);
    s.uv.push(u / BAY, seen ? kindV(seen.kind, h) : wallV(row, h));
    if (light) s.lit.push(...light.at(x + ox, z + oz));
    tint.set(c ?? "#ffffff").multiplyScalar(shade);
    s.color.push(tint.r, tint.g, tint.b);
  }
  /** Into the storey, where a piece does not say which way it looks. */
  const inward = (x: number, z: number): Point => { const l = Math.hypot(middle[0] - x, middle[1] - z) || 1; return [OFF * (middle[0] - x) / l, OFF * (middle[1] - z) / l]; };
  /** A flat piece from a to b (ground plan) between two heights. */
  function piece(row: Row, seen: WallLook | undefined, ax: number, az: number, bx: number, bz: number, low: number, high: number, off: Point) {
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
    if (length < 1e-3 || high <= low) return;
    const start = (ax * dx + az * dz) / length, shade = 0.8 + 0.2 * Math.abs((dx + 0.35 * dz) / length);
    const ends = heads([ax, az], [bx, bz], low, high, top), cut = ends.length - 1;
    for (let i = 0; i < cut; i++) for (const [k, h] of [[0, low], [1, low], [1, ends[i + 1]], [0, low], [1, ends[i + 1]], [0, ends[i]]]) {
      const t = (i + k) / cut;
      corner(row, seen, ax + t * dx, h, az + t * dz, start + t * length, shade, off);
    }
  }
  /** The same, in the bands photos show: another colour under the rail, and the rail. */
  function panel(row: Row, ax: number, az: number, bx: number, bz: number, low: number, high = SHELL_H, off = inward((ax + bx) / 2, (az + bz) / 2), seen?: WallLook) {
    const { rail, dado } = seen ?? {};
    if (!seen || !rail && !dado) return piece(row, seen, ax, az, bx, bz, low, high, off);
    const [from, to] = rail ? RAIL_AT : [RAIL_AT[0], RAIL_AT[0]], paint = (c: string): WallLook => ({ kind: seen.kind, color: c });
    piece(row, paint(dado ?? seen.color), ax, az, bx, bz, low, Math.min(high, from), off);
    if (rail) piece(row, { kind: "paint", color: rail }, ax, az, bx, bz, Math.max(low, from), Math.min(high, to), off);
    piece(row, paint(seen.color), ax, az, bx, bz, Math.max(low, to), high, off);
  }
  /** The sill or the head of a window: flat, plain paint. */
  function shelf(a: Point, b: Point, c: Point, d: Point, h: number, shade: number, off: Point) {
    for (const [x, z] of [a, b, c, a, c, d]) corner("room", undefined, x, h, z, 0.3 * BAY, shade, off);
  }
  for (const face of all) {
    yield;
    const { x, z, ux, uz, nx, nz, length, panes } = face, row = rowOf(face), lift = face.shared ? LIFT : 0, seen = wallOf(rooms, face);
    const at = (s: number, off = lift): Point => [x + ux * s + nx * off, z + uz * s + nz * off], off: Point | undefined = nx || nz ? [nx * OFF, nz * OFF] : undefined;
    let done = 0;
    for (const { from, to, deep, full } of panes) {
      const a = at(from), b = at(to), c = at(to, -deep), d = at(from, -deep), sill = full ? 0.02 : SILL;
      panel(row, ...at(done), ...a, 0, SHELL_H, off, seen);
      panel(row, ...a, ...b, 0, sill, off, seen);
      panel(row, ...a, ...b, glazing.head, SHELL_H, off, seen);
      shelf(a, b, c, d, sill, 1, off ?? inward(...a));
      shelf(a, b, c, d, glazing.head, 0.82, off ?? inward(...a));
      panel("room", ...a, ...d, sill, glazing.head, off);
      panel("room", ...b, ...c, sill, glazing.head, off);
      done = to;
    }
    panel(row, ...at(done), ...at(length), 0, SHELL_H, off, seen);
  }
  for (let i = 0; i < lining.length; i += 4) panel("room", lining[i], lining[i + 1], lining[i + 2], lining[i + 3], SILL);
  // Avoid looking into empty space past a traced plan's movement bounds.
  for (const [a, b] of surround) panel("room", ...a, ...b, 0);
  // A doorway in the drawing breaks the whole wall up to the ceiling. Close it over the door, level with the wall on both sides.
  yield;
  for (const { x, z, rot, width, sides } of doors) for (const { off, face } of sides) {
    const ux = Math.cos(rot) * width / 2, uz = -Math.sin(rot) * width / 2, cx = x + Math.sin(rot) * off, cz = z + Math.cos(rot) * off;
    panel(face ? rowOf(face) : "room", cx - ux, cz - uz, cx + ux, cz + uz, 2.2, SHELL_H, face && [face.nx * OFF, face.nz * OFF], wallOf(rooms, face));
  }
  const source = wall?.material as THREE.Material | undefined;
  for (const [s, map] of [[own, flat ? null : finishes(building).wall], [white, flat ? null : whiteWall]] as const) {
    if (!s.pos.length) continue;
    yield;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(s.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(s.uv, 2));
    if (light) g.setAttribute("uv1", new THREE.Float32BufferAttribute(s.lit, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(s.color, 3));
    group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({
      map: typeof map === "function" ? map() : map, color: light ? new THREE.Color().setScalar(EXPOSED) : 0xffffff, aoMap: light?.map ?? null, aoMapIntensity: 0.75, side: THREE.DoubleSide, vertexColors: true,
      clippingPlanes: source?.clippingPlanes ?? null, clipIntersection: true,
    })));
  }
}
