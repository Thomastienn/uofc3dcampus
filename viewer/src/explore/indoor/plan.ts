import { FILL, ICONS, isShaft, ROOM, WALL, type Amenity } from "../../campus/plan/key.ts";
import type { BuiltFloor } from "../../campus/scene";
import { inside, toWorld } from "../../geometry.ts";
import { northMap } from "../minimap.ts";
import type { Point } from "../motion";
import { around, compass, type Landmark } from "../outlook.ts";
import type { Location } from "../places";
import { shellStart } from "./walking/partitions.ts";
import { floorNumber } from "./signs/landmarks.ts";
import { kindOf } from "./surfaces/faces.ts";
import { accent } from "./surfaces/palette.ts";
import type { Mark } from "./where.ts";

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
 *  segments. The small one names the building and, at its edges, the `landmarks` around it. */
export function createPlan(canvas: HTMLCanvasElement, floor: BuiltFloor, marks: Mark[], here: Location, landmarks: Landmark[]) {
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
    return { id, name, x, z, kind: space?.kind, fit: space ? 1.5 * Math.sqrt(space.size) : Infinity };
  }).sort((a, b) => b.fit - a.fit || a.name.length - b.name.length);
  const icons = [...marks].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  const under = ({ x, z }: Point) => spaces.find((a) => inside([x, z], a.ring));
  const map = northMap(canvas, { bounds: floorBounds(floor), span: 29, paint(c, { width, height, scale, left, top }) {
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
  }, names(view, label, reserve) {
    const { pixel, scale, expanded, width } = view, n = floorNumber(here.level);
    if (!expanded) compass(label, view, around(landmarks, view.pick(0.5, 0.5), here.id, width < 145 ? 3 : 4),
      width < 145 ? [`${here.id} ${n}`] : [`${here.name} ${n}`, `${here.id} ${n}`], accent(here.id));
    const half = expanded ? 8 : 7;
    for (const { kind, x, z } of icons) {
      const at = pixel(x, z), c = reserve(at, half);
      if (c) tile(c, at, kind, half);
    }
    for (const { name, x, z, kind, fit } of rooms) {
      const plain = !kind || kind === "room", at = pixel(x, z);
      if (plain) label(name, at, { fit: fit * scale });
      else if (expanded) label(name, kind === "corridor" ? at : { ...at, z: at.z + 15 }, { color: kind === "corridor" ? "#7d5a10" : undefined, fit: fit * scale });
    }
  }, spot(at) {
    const space = under(at), name = space && (rooms.find((r) => r.id === space.id)?.name ?? space.label);
    return space && { id: String(spaces.indexOf(space)), name: name ?? "" };
  }, under(c, { scale, left, top }, at, hot) {
    c.save();
    c.scale(scale, scale);
    c.translate(-left, -top);
    // the space pointed at in the accent, the walker's own in the blue of the walker
    const own = under(at), aim = hot && spaces[+hot.id];
    for (const [space, fill, line] of [[own === aim ? undefined : own, "#c9d6fb", "#1d4ed8"], [aim, "#ffd3b0", "#c2410c"]] as const) {
      if (!space) continue;
      c.globalCompositeOperation = "multiply"; // keeps the lines under it dark
      c.fillStyle = fill;
      c.fill(space.path);
      c.globalCompositeOperation = "source-over";
      c.strokeStyle = line;
      c.lineWidth = 2 / scale;
      c.stroke(space.path);
    }
    c.restore();
  } });
  if (floor.walls) last.set(canvas, { walls: floor.walls, map });
  return map;
}
