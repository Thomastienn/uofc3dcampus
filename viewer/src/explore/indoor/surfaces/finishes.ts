// Interior finishes of a building, by its materials (materials.ts). Small repeating textures
// keep the texel density independent of the size of the building.
import * as THREE from "three";
import type { Fixture } from "../lighting";
import { carpet, ceiling, hallway, tiles } from "./flats.ts";
import { paint } from "./grain.ts";
import { look } from "./palette.ts";
import { walls } from "./walls.ts";

export const BAY = 3.6; // six 60 cm tiles per light

type Finishes = Record<"wall" | "corridor" | "room" | "tile" | "ceiling", THREE.CanvasTexture>;
// Kept on the GPU between storeys, for the buildings walked last (four can be drawn at once), and released when the session ends.
const kept = new Map<string, Finishes>();
const KEEP = 5;

export function finishes(building: string): Finishes {
  const old = kept.get(building), l = look(building);
  kept.delete(building);
  const set = old ?? { wall: walls(l), corridor: hallway(l), room: carpet(l), tile: tiles(), ceiling: ceiling(l) };
  kept.set(building, set);
  for (const [id, maps] of kept) if (kept.size > KEEP) free(maps), kept.delete(id);
  return set;
}

const free = (set: Finishes) => Object.values(set).forEach((map) => map.dispose());

export function disposeFinishes() {
  kept.forEach(free);
  kept.clear();
}

/** Soft contact shading along all walls, shared by the floor and ceiling.
 * One channel at up to ~10 pixels per metre, even on large plans. */
export function occlusion(walls: Float32Array, x: number, z: number, span: number, lights: Fixture[]) {
  const size = Math.min(1024, Math.ceil(span * 10));
  const c = paint();
  c.canvas.width = c.canvas.height = size;
  c.fillStyle = lights.length ? "#a9a9ad" : "#fff";
  c.fillRect(0, 0, size, size);
  c.scale(size / span, size / span);
  c.translate(-x, -z);
  for (const { x, z, length } of lights) {
    const r = 1.6 + length * 0.65;
    const g = c.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, "#fff");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(x-r, z-r, 2*r, 2*r);
  }
  c.lineCap = "round";
  c.beginPath();
  for (let i = 0; i < walls.length; i += 4) {
    c.moveTo(walls[i], walls[i + 1]);
    c.lineTo(walls[i + 2], walls[i + 3]);
  }
  for (const width of [1.1, 0.74, 0.47, 0.28, 0.16]) {
    c.lineWidth = width;
    c.strokeStyle = "rgba(0,0,0,.18)";
    c.stroke();
  }
  const t = new THREE.CanvasTexture(c.canvas);
  t.format = THREE.RedFormat;
  t.channel = 1;
  return t;
}
