// Interior finishes of a building, by its materials (materials.ts). Small repeating textures
// keep the texel density independent of the size of the building.
import * as THREE from "three";
import type { Steps } from "../../../../paced.ts";
import { carpet, ceiling, hallway, tiles } from "./flats.ts";
import { look } from "../palette.ts";
import { walls } from "./walls.ts";

export const BAY = 3.6; // six 60 cm tiles per light

type Finishes = Record<"wall" | "corridor" | "room" | "tile" | "ceiling", THREE.DataTexture>;
// Kept on the GPU between storeys, for the buildings walked last (four can be drawn at once), and released when the session ends.
const kept = new Map<string, Finishes>();
const KEEP = 5;

export function finishes(building: string): Finishes {
  const old = kept.get(building), l = look(building);
  kept.delete(building);
  const set = old ?? asAsked({ wall: () => walls(l), corridor: () => hallway(l), room: () => carpet(l), tile: tiles, ceiling: () => ceiling(l) });
  kept.set(building, set);
  for (const [id, maps] of kept) if (kept.size > KEEP) free(maps), kept.delete(id);
  return set;
}

/** Each texture is painted when first read, so readyFinishes can pause between them. */
function asAsked(paint: Record<keyof Finishes, () => THREE.DataTexture>) {
  const set = {} as Finishes;
  for (const k of Object.keys(paint) as (keyof Finishes)[])
    Object.defineProperty(set, k, { enumerable: true, configurable: true, get() { const value = paint[k](); Object.defineProperty(set, k, { enumerable: true, value }); return value; } });
  return set;
}

/** Paint a building's finishes ahead of their first use. */
export function* readyFinishes(building: string): Steps<void> {
  const set = finishes(building);
  for (const k of Object.keys(set) as (keyof Finishes)[]) void set[k], yield;
}

const free = (set: Finishes) => Object.values(Object.getOwnPropertyDescriptors(set)).forEach((map) => map.value?.dispose()); // the painted ones

export function disposeFinishes() {
  kept.forEach(free);
  kept.clear();
}
