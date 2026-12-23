// What is under a tap that misses every tag: a room of the shown floor, or a building's drawn body.
import * as THREE from "three";
import type { Point, SpaceKind } from "../../../../schema/floorplan";
import { pixelRay } from "../../camera/flat.ts";
import { inside } from "../../geometry.ts";
import type { Stage } from "../../stage";
import { WALL_H, type BakedArea } from "../building.ts";
import type { campusExteriors } from "../exterior";
import type { Room } from "../floors";
import type { Built, BuiltFloor, CampusScene } from "../scene";

/** An outline on a floor, world [x, z] (m). `id`: the space id (Room[3]) of a room a tap picks; none where a tap picks nothing: a corridor, an unlabelled space, the floor's plate.
 *  `label`: its printed number, corridors' too; `kind`: what the plan draws it as, none for the plate. */
export interface Area { id?: string; label?: string; kind?: SpaceKind; ring: Point[] }

/** An area as bake.ts wrote it. */
export function readArea({ steps, ...area }: BakedArea): Area {
  const ring: Point[] = [];
  for (let i = 0, x = 0, z = 0; i < steps.length; i += 2) ring.push([(x += steps[i]) / 10, (z += steps[i + 1]) / 10]);
  return { ...area, ring };
}

/** The first of `floors` the ray meets, each a level plane at height y with areas on it, and the area met. */
export function floorUnder<F extends { areas?: Area[] }>({ origin: o, direction: d }: THREE.Ray, floors: Iterable<{ f: F; y: number }>) {
  let hit: { f: F; area: Area; t: number } | null = null;
  for (const { f, y } of floors) {
    const t = (y - o.y) / d.y;
    if (!(t > 0 && t < (hit?.t ?? Infinity))) continue;
    const at: Point = [o.x + d.x * t, o.z + d.z * t], area = f.areas?.find((a) => inside(at, a.ring));
    if (area) hit = { f, area, t };
  }
  return hit;
}

/** A point of a cut-open building's outside is left standing: under the topmost of `floors` there, or beside its plan (plan/cut.ts cuts the drawing by the same rule). */
export function stands(p: THREE.Vector3, floors: { f: { areas?: Area[] }; y: number }[]) {
  const top = (x: number, z: number) => Math.max(...floors.filter(({ f }) => f.areas?.some((a) => inside([x, z], a.ring))).map(({ y }) => y));
  const here = top(p.x, p.z), near = Math.max(here, ...[0.7, 2].flatMap((r) => (r > 1 && here > -Infinity ? [] : [0, 1, 2, 3, 4, 5, 6, 7].map((i) => top(p.x + r * Math.cos((i * Math.PI) / 4), p.z + r * Math.sin((i * Math.PI) / 4))))));
  return p.y < (near < here + 1 ? here - 0.25 : near + WALL_H);
}

/** px a tap may miss a building by while none is open: a finger covers the gap, and a miss there does nothing. */
const REACH = 8;

/** Looks under a click as campus/tags.ts hit() does for a tag: the room, or else the building id; null for neither.
 *  `model`: the code of the model right under it that is no building (a residence, art, a bridge): tags.ts knows which have a card.
 *  The open building with a floor shown gives rooms only, so a tap on its corridors stays a miss. */
export function underTap({ camera, renderer }: Stage, campus: CampusScene, exteriors: Pick<ReturnType<typeof campusExteriors>, "visible" | "pick">) {
  const ray = new THREE.Ray();
  function* drawn() {
    for (const b of campus.buildings())
      if (b.group.visible && !exteriors.visible(b.id)) for (const f of b.floors) if (f.group.visible) yield { f, y: campus.y(f) };
  }
  function at(px: number, py: number): { room?: [Built, BuiltFloor, Room]; id: string | null; model?: string } {
    const el = renderer.domElement.getBoundingClientRect();
    pixelRay(camera, ((px - el.left) / el.width) * 2 - 1, -((py - el.top) / el.height) * 2 + 1, ray);
    const shown = campus.current?.floors.find((f) => f.tags?.visible);
    let floor = floorUnder(ray, drawn());
    if (shown && !(floor?.f === shown && floor.area.id)) {
      const wall = floorUnder(ray, [{ f: shown, y: campus.y(shown) + WALL_H }]);
      if (wall?.area.id && wall.t < (floor?.t ?? Infinity)) floor = wall; // on the room's wall, which hides the corridor behind it
    }
    const model = exteriors.pick(ray, floor?.t ?? Infinity, (p) => stands(p, [...drawn()])); // in front of the floor, if any
    const b = model ? campus.get(model) : floor && campus.buildingOf(floor.f.id);
    if (!b) return { id: null, model };
    if (b !== campus.current || !shown) return { id: b.id };
    const room = !model && floor?.f === shown && shown.rooms.find((r) => r[3] === floor.area.id);
    return room ? { room: [b, shown, room], id: null } : { id: null };
  }
  return (e: MouseEvent) => {
    const hit = at(e.clientX, e.clientY);
    if (hit.id || campus.current) return hit;
    for (let a = 0; a < 2 * Math.PI; a += Math.PI / 4) {
      const beside = at(e.clientX + REACH * Math.cos(a), e.clientY + REACH * Math.sin(a));
      if (beside.id) return { ...beside, model: hit.model };
    }
    return hit;
  };
}
