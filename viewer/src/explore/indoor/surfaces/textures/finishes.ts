// Interior finishes of a building, by its materials (materials.ts). Small repeating textures
// keep the texel density independent of the size of the building.
import * as THREE from "three";
import type { Steps } from "../../../../paced.ts";
import { carpet, ceiling, hallway, tiles } from "./flats.ts";
import { walls, type Row } from "./walls.ts";
import { disposeWhites } from "./white.ts";
import { look, mix, type Look } from "../palette.ts";
import type { Graphics } from "../../../../quality.ts";

export const BAY = 3.6; // six 60 cm tiles per light

/** How far a walked floor is drawn: `plain`, flat colours alone (Very low), `painted`, with these textures and the baked light, or `lit`,
 * with hard floors that shine too (High). */
export type Finish = "plain" | "painted" | "lit";
export const finishOf = (g: Graphics): Finish => (!g.textures ? "plain" : g.lighting ? "lit" : "painted");

/** The one colour of a wall, floor or ceiling that has no texture. */
const flatOf = (s: Look["wall"] | Look["floor"] | Look["ceiling"]) => ("a" in s ? mix(s.a, s.b, 0.5) : s.color);
/** A building's finishes as plain colours. */
export function flats(building: string): Record<"corridor" | "room" | "tile" | "ceiling", string> & { wall: Record<Row, string> } {
  const l = look(building);
  return { corridor: flatOf(l.floor), room: l.carpet, tile: "#e6ebea", ceiling: flatOf(l.ceiling),
    wall: { corridor: flatOf(l.wall), room: mix(l.paint, "#ffffff", 0.25), washroom: "#e6eded", stair: mix(l.accent, l.paint, 0.6) } };
}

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
  disposeWhites();
}
