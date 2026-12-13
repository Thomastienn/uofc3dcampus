import type { BuiltFloor } from "../../campus/scene";
import { toWorld } from "../../geometry.ts";
import { northMap } from "../minimap.ts";
import { shellStart } from "./partitions.ts";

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

// The floor and campus tabs share one canvas. Retain only the most recent plan while switching.
const last = new WeakMap<HTMLCanvasElement, { walls: Float32Array; map: ReturnType<typeof northMap> }>();

/** The baked floor outline is a series of closed wall runs. Keep each run a separate path
 *  so courtyards stay outside. The interior walls are independent segments. */
export function createPlan(canvas: HTMLCanvasElement, floor: BuiltFloor) {
  const cached = last.get(canvas);
  if (cached && cached.walls === floor.walls) return cached.map;
  const walls = floor.walls ?? [], start = shellStart(floor);
  const shell = new Path2D(), inside = new Path2D();
  for (let i = 0; i < walls.length; i += 4) {
    const path = i < start ? inside : shell;
    if (i <= start || walls[i] !== walls[i - 2] || walls[i + 1] !== walls[i - 1]) path.moveTo(walls[i], walls[i + 1]);
    path.lineTo(walls[i + 2], walls[i + 3]);
  }
  // Short room numbers before their suffixes when the labels would overlap.
  const rooms = [...floor.rooms].sort((a, b) => a[0].length - b[0].length);
  const map = northMap(canvas, floorBounds(floor), 29, (c, { width, height, scale, left, top }) => {
    c.fillStyle = start < walls.length ? "#dae6e8" : "#fffefa";
    c.fillRect(0, 0, width, height);
    c.save();
    c.scale(scale, scale);
    c.translate(-left, -top);
    c.fillStyle = "#fffefa";
    c.fill(shell, "evenodd");
    c.strokeStyle = "#334e60";
    c.lineWidth = 2 / scale;
    c.stroke(shell);
    c.strokeStyle = "#738a99";
    c.lineWidth = 1.1 / scale;
    c.stroke(inside);
    c.restore();
  }, (pixel, label) => {
    for (const [name, rx, rz, , washroom] of rooms) {
      label(washroom ? "WC" : name, pixel(rx, rz), washroom ? "#086795" : "#26363a");
    }
  });
  if (floor.walls) last.set(canvas, { walls: floor.walls, map });
  return map;
}
