// Near-white finishes by kind, for the rooms known from photos (looks.ts): the colour comes from each room, so all share these.
import type * as THREE from "three";
import type { CeilingKind, FloorKind } from "../../../../interior/roomUse/looks.ts";
import { carpet, ceiling, hallway } from "./flats.ts";
import { whiteWalls } from "./walls.ts";

const FLOORS: Record<FloorKind, () => THREE.DataTexture> = {
  carpet: () => carpet({ carpet: "#f2f2f2" }),
  vinyl: () => hallway({ floor: { kind: "vinyl", a: "#efefef", b: "#ffffff" } }),
  tile: () => hallway({ floor: { kind: "tile", a: "#f2f2f2", b: "#ffffff", grout: "#bdbdbd", n: 12 } }),
  poured: () => hallway({ floor: { kind: "poured", color: "#f8f8f8" } }),
  terrazzo: () => hallway({ floor: { kind: "terrazzo", color: "#f2f2f2", chips: ["#b4b4b4", "#ffffff", "#cccccc", "#9c9c9c"], strip: "#d6d6d6" } }),
  wood: () => ceiling({ ceiling: { kind: "slats", a: "#e2e2e2", b: "#ffffff", gap: "#a8a8a8" } }),
};
const CEILINGS: Record<CeilingKind, () => THREE.DataTexture> = {
  tiles: () => ceiling({ ceiling: { kind: "tiles", color: "#ffffff", joint: "#b9bcbc", n: 6 } }),
  open: () => ceiling({ ceiling: { kind: "open", color: "#f0f0f0", duct: "#e6e6e6" } }),
  smooth: () => ceiling({ ceiling: { kind: "smooth", color: "#ffffff" } }),
  slats: () => ceiling({ ceiling: { kind: "slats", a: "#e2e2e2", b: "#ffffff", gap: "#5a5a5a" } }),
  coffers: () => ceiling({ ceiling: { kind: "coffers", color: "#ffffff" } }),
};

const kept = new Map<string, THREE.DataTexture>();
const once = (key: string, paint: () => THREE.DataTexture) => kept.get(key) ?? kept.set(key, paint()).get(key)!;
export const whiteWall = () => once("wall", whiteWalls);
export const whiteFloor = (kind: FloorKind) => once("floor " + kind, FLOORS[kind]);
export const whiteCeiling = (kind: CeilingKind) => once("ceiling " + kind, CEILINGS[kind]);
export const isWhite = (map: THREE.Texture) => [...kept.values()].includes(map as THREE.DataTexture);
export function disposeWhites() {
  kept.forEach((t) => t.dispose());
  kept.clear();
}
