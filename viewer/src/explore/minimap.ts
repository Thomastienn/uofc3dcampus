import type { CampusScene } from "../campus/scene";
import { mapLines, type Road } from "../life/movers/lines.ts";
import type { CollisionWorld } from "./collision";

type Grid = CollisionWorld["grid"];
type Point = { x: number; z: number };
const ORANGE = "#c2410c", INK = "#26363a";
const TILE = 256; // metres, wider than the disc so only a long walk needs a repaint
/** The map already has these OSM lines for the plow and traffic. A single stroke per width. */
function paths(roads: Road[]) {
  const batches = new Map<number, Path2D>();
  for (const { pts, w } of roads) {
    let path = batches.get(w);
    if (!path) batches.set(w, (path = new Path2D()));
    path.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) path.lineTo(pts[i], pts[i + 1]);
  }
  return batches;
}
let streets: { paths: Map<number, Path2D>; roads: Map<number, Path2D> } | undefined;
mapLines.then((lines) => (streets = { paths: paths(lines.paths ?? []), roads: paths(lines.roads) }));

/** North up, so +z is down. A distant destination sits on the rim, keeping its bearing. */
function onDisc(dx: number, dz: number, radius: number) {
  const d = Math.hypot(dx, dz);
  const k = d > radius ? radius / d : 1;
  return { x: dx * k, z: dz * k, outside: d > radius };
}

/** Leave room for the north badge as a distant goal passes it, without changing the bearing. */
export function goalPosition(dx: number, dz: number, radius: number) {
  const top = 29 - radius;
  if (dz < top) {
    const p = onDisc(dx * top / dz, top, radius - 9);
    return { ...p, outside: true };
  }
  return onDisc(dx, dz, radius - 9);
}

/** Paint the collision mask first, with paths, roads and grass behind it. This avoids reading pixels back. */
function paintTile(tile: HTMLCanvasElement, grid: Grid, left: number, top: number) {
  const { cells, step, x0, z0, w, h } = grid;
  const n = tile.width, ox = Math.round((left - x0) / step), oz = Math.round((top - z0) / step);
  const ctx = tile.getContext("2d")!, image = ctx.createImageData(n, n);
  const edge = [121, 132, 142, 255], roof = [199, 204, 211, 255], shade = [81, 95, 92, 75];
  for (let j = 0; j < n; j++) {
    if (oz + j < 0 || oz + j >= h) continue;
    for (let i = Math.max(0, -ox); i < n && ox + i < w; i++) {
      const k = (oz + j) * w + ox + i, id = cells[k], offset = (j * n + i) * 4;
      if (id) {
        const rim = cells[k - 1] !== id || cells[k + 1] !== id || cells[k - w] !== id || cells[k + w] !== id;
        image.data.set(rim ? edge : roof, offset);
      } else if (cells[k - 4 * w - 2]) image.data.set(shade, offset);
    }
  }
  ctx.putImageData(image, 0, 0);
  ctx.globalCompositeOperation = "destination-over";
  ctx.setTransform(1 / step, 0, 0, 1 / step, -left / step, -top / step);
  ctx.lineJoin = ctx.lineCap = "round";
  if (streets) {
    ctx.strokeStyle = "#fffaf0";
    for (const [w, path] of streets.paths) ctx.lineWidth = w, ctx.stroke(path);
    ctx.strokeStyle = "#e8e3d9";
    for (const [w, path] of streets.roads) ctx.lineWidth = w, ctx.stroke(path);
  }
  ctx.fillStyle = "#afd1b2";
  ctx.fillRect(left, top, TILE, TILE);
}

function player(c: CanvasRenderingContext2D, yaw: number, radius: number) {
  c.save();
  c.rotate(-yaw); // three.js looks along (-sin yaw, -cos yaw)
  const length = radius * 0.8;
  const cone = c.createRadialGradient(0, 0, 0, 0, 0, length);
  cone.addColorStop(0, "#ff7a24b0");
  cone.addColorStop(1, "#ff7a2400");
  c.fillStyle = cone;
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, length, -Math.PI * 0.69, -Math.PI * 0.31);
  c.fill();
  c.beginPath();
  c.moveTo(0, -10);
  c.lineTo(7, 8);
  c.lineTo(0, 5);
  c.lineTo(-7, 8);
  c.closePath();
  c.lineWidth = 4;
  c.strokeStyle = "#fff";
  c.stroke();
  c.fillStyle = ORANGE;
  c.fill();
  c.restore();
}

/** A north-up disc. Only the labels, destination and camera pointer need fresh art each frame. */
export function createMinimap(canvas: HTMLCanvasElement, campus: CampusScene, grid: Grid) {
  const c = canvas.getContext("2d")!, font = getComputedStyle(canvas).fontFamily;
  const tile = document.createElement("canvas");
  tile.width = tile.height = Math.round(TILE / grid.step);
  const { cells, step, x0, z0, w, codes } = grid;
  let left = Infinity, top = Infinity, painted: typeof streets;
  let lastX = NaN, lastZ = NaN, lastYaw = NaN, lastGoal: Point | null = null;
  return function draw(x: number, z: number, yaw: number, goal: Point | null) {
    const size = canvas.clientWidth;
    if (!size) return;
    const pixels = Math.round(size * Math.max(2, devicePixelRatio));
    if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
    else if (lastX === x && lastZ === z && lastYaw === yaw && goal === lastGoal && streets === painted) return;
    lastX = x, lastZ = z, lastYaw = yaw, lastGoal = goal;
    const r = size / 2, scale = r / (size < 130 ? 72 : 90), d = pixels / size;
    if (Math.max(Math.abs(x - left - TILE / 2), Math.abs(z - top - TILE / 2)) > TILE / 2 - r / scale || streets !== painted) {
      left = Math.round(x / step) * step - TILE / 2;
      top = Math.round(z / step) * step - TILE / 2;
      paintTile(tile, grid, left, top);
      painted = streets;
    }
    c.setTransform(d, 0, 0, d, pixels / 2, pixels / 2);
    c.drawImage(tile, (left - x) * scale, (top - z) * scale, TILE * scale, TILE * scale);
    c.lineJoin = "round";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 ${size < 130 ? 10 : 11}px ${font}`;
    const pin = goal && goalPosition((goal.x - x) * scale, (goal.z - z) * scale, r);
    const north = 12 - r;
    const occupied = [{ x: 0, z: 0, half: 12 }, { x: 0, z: north, half: 10 }];
    if (pin) occupied.push({ ...pin, half: 9 });
    for (const { entry, id } of campus.buildings()) {
      const [bx, bz] = entry.center;
      if (Math.hypot(bx - x, bz - z) > r / scale + Math.max(...entry.size) / 2) continue;
      // Pull labels of partially visible buildings onto the disc only while over their own footprint.
      const half = c.measureText(id).width / 2 + 3;
      const p = onDisc((bx - x) * scale, (bz - z) * scale, r - half - 5);
      const col = Math.floor((x + p.x / scale - x0) / step), row = Math.floor((z + p.z / scale - z0) / step);
      if (p.outside && codes[cells[row * w + col]] !== id) continue;
      if (occupied.some((o) => Math.abs(o.x - p.x) < half + o.half && Math.abs(o.z - p.z) < 17)) continue;
      occupied.push({ ...p, half });
      c.lineWidth = 3;
      c.strokeStyle = "#fffffff0";
      c.strokeText(id, p.x, p.z);
      c.fillStyle = INK;
      c.fillText(id, p.x, p.z);
    }
    const disc = (px: number, py: number, color: string, radius: number) => {
      c.beginPath();
      c.arc(px, py, radius, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = "#fff";
      c.lineWidth = 2;
      c.stroke();
    };
    disc(0, north, INK, 8.5);
    c.fillStyle = "#fff";
    c.fillText("N", 0, north);
    if (pin) {
      disc(pin.x, pin.z, ORANGE, 6);
      if (pin.outside) {
        c.save();
        c.translate(pin.x, pin.z);
        c.rotate(Math.atan2(pin.x, -pin.z));
        c.beginPath();
        c.moveTo(-3, 1.5);
        c.lineTo(0, -2);
        c.lineTo(3, 1.5);
        c.stroke();
        c.restore();
      }
    }
    player(c, yaw, r);
  };
}
