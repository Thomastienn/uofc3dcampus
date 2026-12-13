import type { Built, BuiltFloor, CampusScene } from "../campus/scene";
import { siteOf } from "../campus/sites.ts";
import type { Hit, Building } from "../ui/store";
import type { CollisionWorld } from "./collision";
import type { Door } from "./doors";
import type { Point } from "./motion";

export type Destination = { building: Built; floor: BuiltFloor; point?: Point; label?: string; bearing?: number; door?: Door } | { outside: Point };
export type Location = Building & { floor: string; level: string; label?: string };

/** Halls drawn from drawings and photos on their real floors: a spot in each and the way to look, for the shortcuts in Teleport
 * and `?explore=`. */
export const halls = {
  TFDL: { name: "Library", hint: "Learning commons, TFDL 151", floor: "TFDL/F01", label: "151", point: { x: -28.5, z: 46.5 }, bearing: -0.61 },
  MSC: { name: "Mac Hall", hint: "Food court, MSC 249", floor: "MSC/F02", label: "249", point: { x: -111.5, z: -29.5 }, bearing: 1.4 },
  TI: { name: "Taylor Institute", hint: "Atrium, TI 132Z", floor: "TI/F01", label: "132Z", point: { x: -88.85, z: -128.75 }, bearing: 4.17 },
  // the west end of the court, in the aisle between the two rows of seats
  ENG: { name: "Engineering", hint: "Atrium, ENG 122", floor: "ENG/F01", label: "122", point: { x: -153.6, z: -276.3 }, bearing: Math.PI / 2 },
};
export type Hall = keyof typeof halls;
export const isHall = (code: string | undefined): code is Hall => !!code && Object.hasOwn(halls, code);

/** The entry storey is the one at grade, which isn't always numbered 01. */
export function entrance(b: Built) {
  return b.floors.find((f) => f.y === 0) ?? b.floors.find((f) => f.order === 1) ?? b.floors[0];
}

export function inside(b: Built, floorId?: string | null, point?: Point, label?: string): Destination | undefined {
  const floor = floorId ? b.floors.find((f) => f.id === floorId) : entrance(b);
  if (floor && !siteOf(b.id)) return { building: b, floor, point, label };
}

export function locationOf(b: Built, floor: BuiltFloor, label?: string): Location {
  return { id: b.id, name: b.name, floor: floor.id, level: floor.level, label,
    floors: b.floors.map(({ id, level }) => ({ id, level })).reverse() };
}

export function buildingAt(grid: CollisionWorld["grid"], { x, z }: Point) {
  const { w, h, cells, step, codes, x0, z0 } = grid;
  const col = Math.floor((x - x0) / step), row = Math.floor((z - z0) / step);
  if (col < 0 || row < 0 || col >= w || row >= h) return;
  return codes[cells[row * w + col]] ?? "";
}

/** Only offer results where a teleport can land. A place known by building alone opens at the entrance. */
export function destination(campus: CampusScene, grid: CollisionWorld["grid"], h: Hit): Destination | undefined {
  if ("b" in h) {
    const r = campus.resolve(h);
    if (r) return inside(r[0], h.f, { x: r[2][1], z: r[2][2] }, h.room);
    return;
  }
  if ("id" in h) {
    const b = campus.get(h.id);
    return b && inside(b);
  }
  if (h.floorId || h.within) {
    const b = h.floorId ? campus.buildingOf(h.floorId) : campus.get(h.within!);
    return b && inside(b, h.floorId, h.floorId ? h : undefined);
  }
  if (buildingAt(grid, h) !== undefined) return { outside: h };
}
