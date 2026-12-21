import type { BuiltFloor } from "../../campus/scene";
import { inside, toWorld } from "../../geometry.ts";
import { northMap } from "../minimap.ts";
import type { Point } from "../motion";
import { shellStart } from "./partitions.ts";
import { kindOf } from "./surfaces/faces.ts";
import { isShaft, type Amenity, type Mark } from "./where.ts";

/** Use the actual wall extents. Only plans without linework need their rotated page bounds. */
export function floorBounds(floor: Pick<BuiltFloor, "walls" | "x" | "rooms" | "region">) {
  const walls = floor.walls ?? [];
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  function include(x: number, z: number) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, z);
    bottom = Math.max(bottom, z);
  }
  for (let i = 0; i < walls.length; i += 2) include(walls[i], walls[i + 1]);
  if (!walls.length) {
    const [x0, y0, x1, y1] = floor.region;
    for (const x of [x0, x1]) for (const y of [y0, y1]) include(...toWorld(floor.x, x, y));
  }
  for (const [, x, z] of floor.rooms) include(x, z);
  return { x: (left + right) / 2, z: (top + bottom) / 2, width: Math.max(8, right - left), depth: Math.max(8, bottom - top) };
}

/** The plan's own colours, the corridor's cream deeper so that it reads at this size. */
const FILL: Record<string, string> = { corridor: "#ffeebc", stair: "#ffa927", elevator: "#d92c3c", washroom: "#5b9fe0", service: "#d5d9db" };
const ROOM = "#ffffff", WALL = "#98a2a9";
/** Lucide's stairs, elevator, toilet and log-out, on a tile in the colour of the sign. */
const ICONS: Record<Amenity, [string, string]> = {
  stair: ["#a85400", "M2 21h4a1 1 0 0 0 1-1v-3a1 1 0 0 1 1-1h3a1 1 0 0 0 1-1v-3a1 1 0 0 1 1-1h3a1 1 0 0 0 1-1V7a1 1 0 0 1 1-1h4M5 3h4v4M9 3 3 9"],
  elevator: ["#b3132a", "m7 9 5-6 5 6M7 15l5 6 5-6"],
  washroom: ["#1666b5", "M7 12h13a1 1 0 0 1 1 1 5 5 0 0 1-5 5h-.598a.5.5 0 0 0-.424.765l1.544 2.47a.5.5 0 0 1-.424.765H5.402a.5.5 0 0 1-.424-.765L7 18M8 18a5 5 0 0 1-5-5V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8"],
  exit: ["#177a3c", "m16 17 5-5-5-5M21 12H9M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"],
};
/** Exits and washrooms first: where two tiles would overlap, the rarer one stays. */
const ORDER: Amenity[] = ["exit", "washroom", "elevator", "stair"];

function tile(c: CanvasRenderingContext2D, { x, z }: Point, kind: Amenity, half: number) {
  const [color, glyph] = ICONS[kind];
  c.save();
  c.translate(x - half, z - half);
  c.fillStyle = color;
  c.strokeStyle = "#fff";
  c.lineWidth = 1.5;
  c.beginPath();
  c.roundRect(0, 0, 2 * half, 2 * half, 4);
  c.stroke();
  c.fill();
  c.scale(half / 12, half / 12);
  c.translate(3.6, 3.6);
  c.scale(0.7, 0.7);
  c.lineWidth = 3.2;
  c.stroke(new Path2D(glyph));
  c.restore();
}

function outline(ring: [number, number][]) {
  const path = new Path2D();
  for (const [x, z] of ring) path.lineTo(x, z);
  path.closePath();
  return path;
}
const size = (ring: [number, number][]) => Math.abs(ring.reduce((s, [x, z], i) => s + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * z, 0)) / 2;

// The floor and campus tabs share one canvas. Retain only the most recent plan while switching.
const last = new WeakMap<HTMLCanvasElement, { walls: Float32Array; map: ReturnType<typeof northMap> }>();

/** The floor in the plan's colours: spaces filled by kind, and the wall mass between them grey. The baked floor outline is a
 *  series of closed wall runs. Keep each run a separate path so courtyards stay outside. The interior walls are independent
 *  segments. */
export function createPlan(canvas: HTMLCanvasElement, floor: BuiltFloor, marks: Mark[]) {
  const cached = last.get(canvas);
  if (cached && cached.walls === floor.walls) return cached.map;
  const walls = floor.walls ?? [], start = shellStart(floor);
  const shell = new Path2D(), partitions = new Path2D();
  for (let i = 0; i < walls.length; i += 4) {
    const path = i < start ? partitions : shell;
    if (i <= start || walls[i] !== walls[i - 2] || walls[i + 1] !== walls[i - 1]) path.moveTo(walls[i], walls[i + 1]);
    path.lineTo(walls[i + 2], walls[i + 3]);
  }
  const spaces = (floor.areas ?? []).filter((a) => a.kind).map((a) => ({ ...a, kind: kindOf(a), path: outline(a.ring), size: size(a.ring) }));
  // Larger spaces label first, each only where its number fits in it.
  const rooms = floor.rooms.filter(([name]) => !isShaft(name)).map(([name, x, z, id]) => {
    const space = spaces.find((a) => a.id === id) ?? spaces.find((a) => a.label === name);
    return { name, x, z, kind: space?.kind, fit: space ? 1.5 * Math.sqrt(space.size) : Infinity };
  }).sort((a, b) => b.fit - a.fit || a.name.length - b.name.length);
  const icons = [...marks].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  const map = northMap(canvas, floorBounds(floor), 29, (c, { width, height, scale, left, top }) => {
    c.fillStyle = start < walls.length ? "#dae6e8" : ROOM;
    c.fillRect(0, 0, width, height);
    c.save();
    c.scale(scale, scale);
    c.translate(-left, -top);
    c.fillStyle = spaces.length ? WALL : ROOM;
    c.fill(shell, "evenodd");
    // Smallest first in the list, so that a space inside another is painted over it.
    for (const { kind, path } of [...spaces].reverse()) {
      c.fillStyle = FILL[kind!] ?? ROOM;
      c.fill(path);
    }
    c.strokeStyle = "#4d5f6b";
    c.lineWidth = 1.8 / scale;
    c.stroke(shell);
    c.strokeStyle = "#6d7b85";
    c.lineWidth = 1 / scale;
    c.stroke(partitions);
    c.restore();
  }, ({ pixel, scale, expanded }, label, reserve) => {
    const half = expanded ? 8 : 7;
    for (const { kind, x, z } of icons) {
      const at = pixel(x, z), c = reserve(at, half);
      if (c) tile(c, at, kind, half);
    }
    for (const { name, x, z, kind, fit } of rooms) {
      const plain = !kind || kind === "room", at = pixel(x, z);
      if (plain) label(name, at, undefined, fit * scale);
      else if (expanded) label(name, kind === "corridor" ? at : { ...at, z: at.z + 15 }, kind === "corridor" ? "#7d5a10" : "#26363a", fit * scale);
    }
  }, {}, (c, { scale, left, top }, { x, z }) => {
    const space = spaces.find((a) => inside([x, z], a.ring));
    if (!space) return;
    c.save();
    c.scale(scale, scale);
    c.translate(-left, -top);
    c.globalCompositeOperation = "multiply"; // keeps the numbers under it dark
    c.fillStyle = "#ffd3b0";
    c.fill(space.path);
    c.globalCompositeOperation = "source-over";
    c.strokeStyle = "#c2410c";
    c.lineWidth = 2 / scale;
    c.stroke(space.path);
    c.restore();
  });
  if (floor.walls) last.set(canvas, { walls: floor.walls, map });
  return map;
}
