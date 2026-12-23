// Illustrative interior finishes of a building, by its family (palette.ts). Small repeating textures
// keep the texel density independent of the size of the building.
import * as THREE from "three";
import { SHELL_H } from "../../../campus/building.ts";
import type { Steps } from "../../../paced.ts";
import type { Fixture } from "../lighting";
import { look, mix, type Look } from "./palette.ts";

const SIZE = 512;
export const BAY = 3.6; // six 60 cm tiles per light

/** Rows of the wall texture, top to bottom, each a whole storey high. */
const ROWS = { corridor: 0, room: 1, washroom: 2, stair: 3 };
export type Row = keyof typeof ROWS;
const COUNT = Object.keys(ROWS).length, ROW = 512; // px a row
/** Texture v of a height (m) on a wall of this row, half a pixel inside it. */
export const wallV = (row: Row, h: number) => 1 - (ROWS[row] + 1 - Math.min(1 - 1 / ROW, Math.max(1 / ROW, h / SHELL_H))) / COUNT;

type Finishes = Record<"wall" | "corridor" | "room" | "tile" | "ceiling", THREE.CanvasTexture>;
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
function asAsked(paint: Record<keyof Finishes, () => THREE.CanvasTexture>) {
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

function paint(width = SIZE, height = SIZE) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}

/** A still random number 0..1 for a brick, a plank or a tile. */
const chance = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;

/** Fine surface grain. A fixed seed keeps it still between visits. */
function finish(c: CanvasRenderingContext2D, grain: number) {
  const pixels = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
  let seed = 98;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    const n = seed * grain / 2147483648;
    pixels.data[i] += n;
    pixels.data[i + 1] += n;
    pixels.data[i + 2] += n;
  }
  c.putImageData(pixels, 0, 0);
  const t = new THREE.CanvasTexture(c.canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function walls(l: Look) {
  const W = 256, c = paint(W, ROW * COUNT), px = ROW / SHELL_H;
  let top = 0;
  /** A strip between two heights in metres, over part of the bay (px). */
  function band(low: number, high: number, color: string, x = 0, w = W) {
    c.fillStyle = color;
    c.fillRect(x, top + ROW - high * px, w, (high - low) * px);
  }
  function row(name: Row, color: string, base = l.frame) {
    top = ROWS[name] * ROW;
    band(0, SHELL_H, color);
    // light falls off towards the floor, and a shadow line parts the wall from the ceiling
    const g = c.createLinearGradient(0, top, 0, top + ROW);
    g.addColorStop(0.1, "rgba(30,26,22,.2)");
    g.addColorStop(0.2, "rgba(30,26,22,0)");
    g.addColorStop(0.55, "rgba(30,26,22,.02)");
    g.addColorStop(1, "rgba(30,26,22,.16)");
    return () => {
      c.fillStyle = g;
      c.fillRect(0, top, W, ROW);
      band(0, 0.1, mix(base, "#22252a", 0.45));
    };
  }

  const hall = row("corridor", l.paint);
  if (l.family === "brick") {
    // running bond to the door heads, 22.5 by 7.5 cm
    band(0, 2.25, "#c6b19c");
    for (let j = 0; j < 30; j++) for (let i = -1; i < 16; i++)
      band(j * 0.075 + 0.01, j * 0.075 + 0.072, mix("#a3705a", "#b98b6e", chance(j * 31 + (i + 16) % 16)), i * 16 + (j % 2) * 8, 15);
    band(2.25, 2.31, mix(l.paint, "#6b4a36", 0.6));
  } else if (l.family === "wood") {
    for (let i = 0; i < 32; i++) band(0, 1.05, mix("#b98457", "#cfa074", chance(i + 3)), i * 8, 8);
    for (let i = 0; i < W; i += 64) band(0, 1.05, "#7f5434", i, 1);
    band(1.05, 1.11, "#6b4a30");
    band(1.11, 1.13, "#e8d3b8");
  } else if (l.family === "concrete") {
    // cast panels with their joints and tie holes, and a painted stripe that runs the length of the hall
    band(0, SHELL_H, mix("#b4b3ae", l.accent, 0.04));
    for (let i = 0; i < 2; i++) band(0, SHELL_H, `rgba(255,255,255,${0.05 + 0.08 * i})`, i * 128, 128);
    for (const i of [0, 128]) band(0, SHELL_H, "#8f8e89", i, 1.5);
    for (const h of [0.6, 1.8, 2.7]) for (const i of [28, 98, 156, 226]) band(h, h + 0.04, "#85847f", i, 3);
    band(2.2, 2.215, "#8f8e89");
    band(1.0, 1.13, mix(l.accent, "#8f8e89", 0.15));
  } else if (l.family === "glass") {
    // large white panels with open joints, and a fine line at the door heads
    for (const i of [0, 128]) band(0, SHELL_H, "#c6c9c9", i, 1.5);
    band(2.24, 2.3, l.accent);
  } else {
    // wipe-down lower wall and a bumper rail
    band(0, 0.95, mix("#bccbd0", l.accent, 0.12));
    band(0.95, 1.12, l.accent);
    band(0.95, 0.965, "rgba(0,0,0,.3)");
    band(1.09, 1.12, "rgba(255,255,255,.35)");
  }
  hall();
  const room = row("room", mix(l.paint, "#ffffff", 0.25));
  room();
  const wet = row("washroom", "#c9d2d3");
  for (let j = 0; j < 16; j++) for (let i = 0; i < 24; i++) // 15 cm tiles
    band(j * 0.15 + 0.008, j * 0.15 + 0.146, j === 8 ? l.accent : mix("#eef3f3", "#dfe8e9", chance(i + j * 24)), i * W / 24, W / 24 - 1);
  band(2.4, SHELL_H, "#f0f2f0");
  wet();
  const stair = row("stair", l.paint);
  band(0, 1.25, mix(l.accent, "#ffffff", 0.12));
  band(1.25, 1.29, mix(l.accent, "#000000", 0.35));
  stair();
  return finish(c, 4);
}

/** Joints every 3.6 m / `n`. */
function grid(c: CanvasRenderingContext2D, n: number, color: string, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  for (let i = 0; i <= n; i++) {
    const t = i * SIZE / n;
    c.beginPath();
    c.moveTo(t, 0);
    c.lineTo(t, SIZE);
    c.moveTo(0, t);
    c.lineTo(SIZE, t);
    c.stroke();
  }
}

/** One of `colors` per tile, `n` tiles to 3.6 m. */
function checks(c: CanvasRenderingContext2D, n: number, a: string, b: string) {
  const s = SIZE / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    c.fillStyle = mix(a, b, chance(i + j * n + 1));
    c.fillRect(i * s, j * s, s, s);
  }
}

/** The corridors' floor. */
function hallway({ family }: Look) {
  const c = paint();
  if (family === "brick") {
    // terrazzo with brass strips
    checks(c, 1, "#c3b7a4", "#c3b7a4");
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = ["#8d7a66", "#e6dccb", "#a5583f", "#6f6a62"][i % 4];
      c.fillRect(chance(i) * SIZE, chance(i + 0.5) * SIZE, 1.5, 1.5);
    }
    grid(c, 3, "#9a7b45", 1.5);
  } else if (family === "wood") {
    checks(c, 6, "#bfa988", "#c8b494");
    grid(c, 6, "rgba(80,55,30,.22)", 1);
  } else if (family === "concrete") {
    checks(c, 2, "#a3a39f", "#aaaaa5");
    grid(c, 2, "#83837f", 1.5);
  } else if (family === "glass") {
    checks(c, 4, "#cfd0cd", "#d6d7d4");
    grid(c, 4, "#b3b5b3", 1.5);
  } else {
    checks(c, 12, "#a9b8bd", "#bccacd");
    grid(c, 12, "rgba(50,70,80,.2)", 1);
  }
  return finish(c, 5);
}

/** The rooms' floor: carpet tiles in a quiet tint of the accent. */
function carpet({ carpet }: Look) {
  const c = paint();
  checks(c, 6, mix(carpet, "#000000", 0.05), mix(carpet, "#ffffff", 0.06));
  return finish(c, 16);
}

/** Small tiles, 15 cm: washrooms, and with a tint and a larger scale the stairs. */
function tiles() {
  const c = paint();
  checks(c, 24, "#dde3e2", "#eef2f1");
  grid(c, 24, "#a9b3b4", 1.5);
  return finish(c, 3);
}

function ceiling({ family }: Look) {
  const c = paint();
  if (family === "concrete") {
    // coffers, 1.8 m
    checks(c, 1, "#c9c8c3", "#c9c8c3");
    for (const x of [0, 256]) for (const y of [0, 256]) {
      for (const [inset, color] of [[24, "#8f8e8a"], [34, "#b5b4af"]] as const) {
        c.fillStyle = color;
        c.fillRect(x + inset, y + inset, 256 - 2 * inset, 256 - 2 * inset);
      }
    }
  } else if (family === "glass") {
    // pale wood slats, 15 cm, with a dark gap between two
    for (let i = 0; i < 24; i++) {
      c.fillStyle = mix("#dcc7a4", "#e8d7b9", chance(i + 7));
      c.fillRect(0, i * SIZE / 24, SIZE, SIZE / 24);
      c.fillStyle = "#8d7a5e";
      c.fillRect(0, i * SIZE / 24, SIZE, 3);
    }
  } else if (family === "wood") {
    checks(c, 6, "#efe9dc", "#f3eee3");
    grid(c, 6, "#b9ab95", 2);
  } else {
    checks(c, 6, "#eceeec", "#f4f5f3");
    grid(c, family === "lab" ? 3 : 6, "#aeb2b1", 2);
  }
  return finish(c, 3);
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
