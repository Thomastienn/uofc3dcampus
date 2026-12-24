// The elevators of a building for search (bake.ts puts them in its .bin): the graph's elevator nodes, those an elevator edge
// joins being one shaft. Shafts side by side that stop at the same floors are one, as people look for the place, not the car.
import type { NavGraph } from "../../../../schema/floorplan.ts";
import type { PoiRef } from "../../ui/store.ts";

export const LIFT_WORDS = ["elevator", "lift"];

/** Metres from the first shaft of a bank to its last: TFDL's three side by side span 6.7, SS's 7.0. */
const BANK = 8;

/** Each floor's elevators by floor id: [world x, world z, number of the bank in the building], x and z the same on all its floors. */
export function lifts({ nodes, edges }: Pick<NavGraph, "nodes" | "edges">): Map<string, [number, number, number][]> {
  const stops = nodes.filter((n) => n.kind === "elevator" && n.floorId), up = new Map(stops.map((n) => [n.id, n.id]));
  const root = (id: string): string => (up.get(id) === id ? id : root(up.get(id)!));
  for (const e of edges) if (e.kind === "elevator" && up.has(e.from) && up.has(e.to)) up.set(root(e.from), root(e.to));
  const shafts = new Map<string, typeof stops>();
  for (const n of stops) shafts.set(root(n.id), [...(shafts.get(root(n.id)) ?? []), n]);
  const banks: { at: number[]; floors: string }[] = [], out = new Map<string, [number, number, number][]>();
  for (const ns of shafts.values()) {
    const at = ns[0].point.map((v) => Math.round(v * 10) / 10), ids = [...new Set(ns.map((n) => n.floorId!))], floors = ids.sort().join();
    if (banks.some((b) => b.floors === floors && Math.hypot(b.at[0] - at[0], b.at[1] - at[1]) < BANK)) continue;
    banks.push({ at, floors });
    for (const f of ids) out.set(f, [...(out.get(f) ?? []), [at[0], at[1], banks.length - 1]]);
  }
  return out;
}

/** An elevator as a map place, at the floor asked for, which is in its name so a link or a recent place finds that floor again. levels: every floor it stops at, lowest first. */
export const liftRef = (b: { id: string }, floor: { id: string; level: string }, [x, z]: readonly number[], levels: string[]): PoiRef =>
  ({ kind: "elevator", name: `Elevator (${b.id} floor ${floor.level})`, sub: levels.length > 1 ? `Runs between floors ${levels[0]} and ${levels.at(-1)}` : "Elevator", x, z, floorId: floor.id });
