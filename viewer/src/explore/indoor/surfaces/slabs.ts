// The floor and ceiling of a walked storey, cut to its outline.
import * as THREE from "three";
import type { Point } from "../../../../../schema/floorplan";
import type { Area } from "../../../campus/selection/underTap.ts";
import type { BuiltFloor } from "../../../campus/scene";
import { triangulate } from "../../../geometry.ts";
import type { Cut } from "../../hall/plan.ts";
import type { Steps } from "../../../paced.ts";
import type { Fixture } from "../lighting";
import { within } from "../nearby.ts";
import type { CeilingKind, FloorKind } from "../../../interior/roomUse/looks.ts";
import { triangles as cutTriangles, without } from "../../stairs/wells.ts";
import { kindOf, type Face } from "./faces.ts";
import { lookOf, type Style } from "./looks.ts";
import { BAY, finishes, flats } from "./textures/finishes.ts";
import { look, mix } from "./palette.ts";
import { occlusion } from "./textures/shade.ts";
import { whiteCeiling, whiteFloor } from "./textures/white.ts";
import { shine } from "./shine.ts";

export const CEILING = 3.2;
/** Metres a space's floor runs on under its walls. The slab must lie under all of it: the space writes no depth, and what is drawn later shows through. */
export const UNDER = 0.05;
/** What the stairs and the ways to other buildings leave out of a floor and of the ceiling over it, as convex outlines. `wallTop`: how high walls may stand at x, z. */
export interface Gone { floor: Point[][]; ceiling: Point[][]; wallTop?: (x: number, z: number) => number }

/** Shell edges are the closed rings from bakeBuilding, in drawing order.
 * Scanned plans with traced walls have no shell. Use their movement bounds.
 * `holes` (outlines of tall spaces) are cut from `ceiling`, not from the floor. */
export function slabPlan(walls: Float32Array, shell: number, holes: Point[][] = []) {
  const rings: Point[][] = [];
  let x = Infinity, z = Infinity, right = -Infinity, bottom = -Infinity;
  let east = 0, south = 0;
  for (let i = 0; i < walls.length; i += 4) {
    const ax = walls[i], az = walls[i + 1], bx = walls[i + 2], bz = walls[i + 3];
    x = Math.min(x, ax, bx);
    right = Math.max(right, ax, bx);
    z = Math.min(z, az, bz);
    bottom = Math.max(bottom, az, bz);
    // Dominant wall bearing modulo a quarter turn, weighted by length.
    const a = 4 * Math.atan2(bz - az, bx - ax), length = Math.hypot(bx - ax, bz - az);
    east += length * Math.cos(a);
    south += length * Math.sin(a);
    if (i < shell) continue;
    const ring = rings.at(-1);
    if (!ring || ax !== walls[i - 2] || az !== walls[i - 1] || (ring[0][0] === ax && ring[0][1] === az)) rings.push([[ax, az]]);
    else ring.push([ax, az]);
  }
  const surround: Point[] = [];
  if (!rings.length) {
    surround.push([x, z], [right, z], [right, bottom], [x, bottom]);
    rings.push(surround);
  }
  const span = Math.max(right - x, bottom - z);
  const triangles = span > 0 ? triangulate(rings) : [];
  const ceiling = span > 0 && holes.length ? triangulate([...rings, ...holes]) : triangles;
  return { triangles, ceiling, surround, x, z, span, angle: Math.atan2(south, east) / 4 };
}

/** How far a corner moves when both its edges move 1 m along their normals (a sharp one is cut short). */
function corner(ax: number, az: number, bx: number, bz: number): Point {
  const k = 1 / Math.max(0.4, 1 + ax * bx + az * bz);
  return [(ax + bx) * k, (az + bz) * k];
}

/** An outline `d` metres larger. */
export function grown(outline: Point[], d: number): Point[] {
  const ring = outline.filter(([x, z], i) => { const [px, pz] = outline.at(i - 1)!; return x !== px || z !== pz; });
  const turn = Math.sign(ring.reduce((s, [x, z], i) => s + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * z, 0));
  const normal = (i: number): Point => {
    const [ax, az] = ring[(i + ring.length) % ring.length], [bx, bz] = ring[(i + 1) % ring.length], l = Math.hypot(bx - ax, bz - az) || 1;
    return [turn * (bz - az) / l, -turn * (bx - ax) / l];
  };
  return ring.map(([x, z], i) => {
    const [mx, mz] = corner(...normal(i - 1), ...normal(i));
    return [x + d * mx, z + d * mz];
  });
}

const BAND = [0.12, 0.24], LONG = 0.5; // m from the wall, and the shortest wall with a stripe (not the side of a doorway)
/** The stripe along the walls of the corridors, as triangles: broken at every doorway, so the way through and the ways off it show in the floor. */
export function bands(all: Face[]): Point[][] {
  const hall = all.filter((f) => f.space && kindOf(f.space) === "corridor" && f.length > LONG), ends = new Map<string, Face[]>();
  const tips = (f: Face): Point[] => [[f.x, f.z], [f.x + f.ux * f.length, f.z + f.uz * f.length]];
  for (const f of hall) for (const p of tips(f)) ends.set(p.join(), [...ends.get(p.join()) ?? [], f]);
  return hall.flatMap((f) => {
    const [a, b] = tips(f).map((p) => {
      const met = ends.get(p.join())!, o = met.length === 2 ? met.find((g) => g !== f)! : f;
      const [mx, mz] = corner(f.nx, f.nz, o.nx, o.nz);
      return BAND.map((d): Point => [p[0] + d * mx, p[1] + d * mz]);
    });
    return [[a[0], b[0], b[1]], [a[0], b[1], a[1]]];
  });
}

/** The light of the storey (shade.ts), and where on it a point of the plan is. The map takes from a surface everywhere but under a lamp:
 * `gain` gives it back on the whole, as an eye used to the room does. */
export interface LightMap { map: THREE.Texture; at(x: number, z: number): Point; gain: THREE.Color }

export function* slabs(group: THREE.Group, f: BuiltFloor, all: Face[], walls: Float32Array, plan: ReturnType<typeof slabPlan>, lights: Fixture[], holes: Point[][], { finish, rooms }: Style, cut?: Cut, gone?: Gone): Steps<LightMap | undefined> {
  const { x, z, span, angle } = plan, building = f.id.split("/")[0], maps = finish === "plain" ? null : finishes(building), flat = flats(building), { accent, frame, floor: hard } = look(building);
  const at = (px: number, pz: number): Point => [(px - x) / span, 1 - (pz - z) / span];
  const cos = Math.cos(angle), sin = Math.sin(angle);
  /** `parts`: triangles, their colour and the size of the pattern on them. */
  function geometry(parts: { triangles: Point[][]; color?: string; scale?: number }[], holes = gone?.floor) {
    const pos: number[] = [], uv: number[] = [], shade: number[] = [], color: number[] = [], tint = new THREE.Color();
    for (const { triangles, color: c = "#ffffff", scale = 1 } of parts) {
      tint.set(c);
      for (const tri of holes?.length ? cutTriangles(without(triangles, holes)) : triangles) for (const [px, pz] of tri) {
        const dx = px - x, dz = pz - z;
        pos.push(px, 0, pz);
        uv.push((dx * cos + dz * sin) / BAY / scale, (dz * cos - dx * sin) / BAY / scale);
        shade.push(...at(px, pz));
        color.push(tint.r, tint.g, tint.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("uv1", new THREE.Float32BufferAttribute(shade, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
    return g;
  }
  yield;
  const aoMap = maps && (yield* occlusion(walls, x, z, span, lights)), gain = new THREE.Color().setScalar(aoMap && lights.length ? 1.22 : 1);
  yield;
  // The hall's drawing replaces the floor under the court and the ceiling over the open hall (clip boxes, as walkClip's doorway).
  function slab(g: THREE.BufferGeometry, y: number, map: THREE.Texture | null | undefined, aoMapIntensity: number, away?: THREE.Plane[], kind?: string) {
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: map ?? null, color: gain, aoMap, aoMapIntensity, vertexColors: true, toneMapped: false, side: THREE.DoubleSide,
      clippingPlanes: away ?? null, clipIntersection: true }));
    if (finish === "lit" && kind && lights.length) shine(mesh.material, kind, CEILING - y, span);
    mesh.position.y = y;
    group.add(mesh);
    return mesh;
  }
  const spaces = (f.areas ?? []).filter((a) => a.kind);
  // Between the spaces (a doorway) the floor is a dark threshold. Traced plans are too rough for that.
  const base = slab(geometry([{ triangles: plan.triangles, color: spaces.length && !plan.surround.length ? mix(frame, "#8a8a86", 0.4) : maps ? undefined : flat.corridor }]), 0.005, maps?.corridor, 1, cut?.floor);
  base.renderOrder = -4;
  yield;
  // The spaces lie flat on each other: drawn larger first (corridors, then the rooms on them) without depth, right after the slab that has it.
  const lay = (kinds: (Area["kind"])[], tint: (a: Area) => { color?: string; scale?: number }) => spaces.filter((a) => kinds.includes(kindOf(a))).reverse()
    .map((a) => ({ triangles: triangulate([grown(a.ring, UNDER)]), ...tint(a) }));
  let order = base.renderOrder;
  /** Rooms whose `part` photos show, by its kind. */
  const seen = <K extends "floor" | "ceiling">(part: K) => {
    const by = new Map<string, { a: Area; color: string }[]>();
    for (const a of spaces) {
      const s = kindOf(a) === "room" ? lookOf(rooms, a)?.[part] : undefined;
      if (s) by.set(s.kind, [...by.get(s.kind) ?? [], { a, color: s.color }]);
    }
    return [...by].map(([kind, list]) => ({ kind, parts: list.map(({ a, color }) => ({ triangles: triangulate([grown(a.ring, UNDER)]), color })) }));
  };
  for (const { map, parts, kind } of [
    { map: maps?.corridor, kind: hard.kind as string | undefined, parts: [...lay(["corridor", "unknown"], () => maps ? {} : { color: flat.corridor }), { triangles: bands(all), color: mix(accent, "#8a8a86", 0.2) }] },
    { map: maps?.room, kind: undefined, parts: lay(["room"], () => maps ? {} : { color: flat.room }) },
    ...seen("floor").map(({ kind, parts }) => ({ map: maps && whiteFloor(kind as FloorKind), kind, parts })),
    { map: maps?.tile, kind: "tile", parts: lay(["stair", "washroom", "elevator"], (a) => a.kind === "washroom" ? maps ? {} : { color: flat.tile } : { color: mix(accent, "#6d7175", 0.5), scale: 4 }) },
  ]) {
    yield;
    order += 0.25;
    if (!parts.some((p) => p.triangles.length)) continue;
    const mesh = slab(geometry(parts), 0.015, map, 1, cut?.floor, kind);
    mesh.material.depthWrite = false;
    mesh.renderOrder = order;
  }
  yield;
  const top = slab(geometry([{ triangles: plan.ceiling, color: maps ? undefined : flat.ceiling }], gone?.ceiling), CEILING, maps?.ceiling, 0.58, cut?.ceiling);
  top.renderOrder = -2;
  const open = holes.map((h) => within(h));
  for (const { kind, parts } of seen("ceiling")) {
    yield;
    // none over a room that is open to the floor above
    const under = parts.filter(({ triangles }) => !triangles.some((t) => open.some((has) => has((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3))));
    if (!under.length) continue;
    const mesh = slab(geometry(under, gone?.ceiling), CEILING - 0.01, maps && whiteCeiling(kind as CeilingKind), 0.58, cut?.ceiling);
    mesh.material.depthWrite = false;
    mesh.renderOrder = -1;
  }
  return aoMap ? { map: aoMap, at, gain } : undefined;
}
