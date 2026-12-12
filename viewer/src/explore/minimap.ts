import type { CampusScene } from "../campus/scene";
import { mapLines, type MoverLines } from "../life/movers/lines.ts";
import { MAP_KINDS, type MapKind } from "../map/ground/osmGround.ts";
import type { CollisionWorld } from "./collision";
import { buildingAt } from "./places.ts";
import type { Point } from "./motion";

type Grid = CollisionWorld["grid"];
type Extent = { x: number; z: number; width: number; depth: number };
const ORANGE = "#c2410c", INK = "#26363a", DPR = 2;
let streets: MoverLines | undefined;
mapLines.then((lines) => (streets = lines));

/** North up, so world +z is down. Clicks and labels share the same projection, independent of pixel ratio. */
export function projection(width: number, height: number, x: number, z: number, span: number, bounds: Extent) {
  const expanded = width >= 260;
  const scale = expanded ? Math.min((width - 32) / bounds.width, (height - 32) / bounds.depth) : width / span;
  const cx = expanded ? bounds.x : x, cz = expanded ? bounds.z : z;
  const left = cx - width / (2 * scale), top = cz - height / (2 * scale);
  return {
    expanded, left, top, scale, width, height,
    pixel: (x: number, z: number) => ({ x: (x - cx) * scale + width / 2, z: (z - cz) * scale + height / 2 }),
    pick: (u: number, v: number) => ({ x: cx + (u - 0.5) * width / scale, z: cz + (v - 0.5) * height / scale }),
  };
}

/** Keep an off-screen goal along its bearing from the player. Leave space for the north badge. */
export function goalPosition(dx: number, dz: number, halfWidth: number, halfHeight: number) {
  const k = Math.min(1, (halfWidth - 10) / (Math.abs(dx) || 1), (halfHeight - 10) / (Math.abs(dz) || 1));
  const t = dz < 0 && Math.abs(k * dx) < 18 ? Math.min(k, (halfHeight - 29) / -dz) : k;
  return { x: dx * t, z: dz * t, outside: t < 1 };
}

function player(c: CanvasRenderingContext2D, yaw: number, length: number) {
  c.rotate(-yaw); // three.js looks along (-sin yaw, -cos yaw)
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
}

type View = ReturnType<typeof projection>;
type Label = (name: string, p: Point, color?: string) => boolean | void;
type Tile = { image: HTMLCanvasElement; left: number; top: number; scale: number; source?: object };
type Tiles = { local?: Tile; overview?: Tile };
// Both maps use the same canvas. Skip an unchanged frame only while that map still owns the pixels.
const owner = new WeakMap<HTMLCanvasElement, symbol>();

/** Cache a padded patch under the moving map and a separate overview with all its labels.
 * The local labels still dodge the edges, pointer and goal as the map scrolls. */
export function northMap(canvas: HTMLCanvasElement, bounds: Extent, span: number,
  paint: (c: CanvasRenderingContext2D, view: View) => void,
  names: (pixel: View["pixel"], label: Label) => void, tiles: Tiles = {}) {
  const c = canvas.getContext("2d")!, font = getComputedStyle(canvas).fontFamily;
  const key = Symbol();
  let last: { x: number; z: number; yaw: number; goal: Point | null; source?: object } | undefined;
  function draw(x: number, z: number, yaw: number, goal: Point | null = null, source?: object) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const d = DPR;
    if (canvas.width !== width * d || canvas.height !== height * d) {
      canvas.width = width * d;
      canvas.height = height * d;
    } else if (last && last.x === x && last.z === z && last.yaw === yaw && last.goal === goal &&
      last.source === source && owner.get(canvas) === key) return;
    last = { x, z, yaw, goal, source };
    owner.set(canvas, key);
    const view = projection(width, height, x, z, span, bounds);
    const { pixel, expanded } = view;
    const at = pixel(x, z);
    const pin = goal && pixel(goal.x, goal.z);
    const marker = pin && goalPosition(pin.x - at.x, pin.z - at.z, width / 2, height / 2);
    if (pin && marker && !expanded) pin.x = at.x + marker.x, pin.z = at.z + marker.z;
    const occupied = [{ x: width / 2, z: 13, half: 10 }];
    if (!expanded) {
      occupied.push({ ...at, half: 12 });
      if (pin) occupied.push({ ...pin, half: 9 });
    }
    c.setTransform(d, 0, 0, d, 0, 0);
    c.lineJoin = c.lineCap = "round";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 ${width < 145 || (expanded && width < 400) ? 10 : width >= 500 ? 12 : 11}px ${font}`;
    const mode = expanded ? "overview" : "local", pad = expanded ? 0 : 48;
    let tile = tiles[mode];
    const tw = width + 2 * pad, th = height + 2 * pad;
    if (!tile || tile.image.width !== tw * d || tile.image.height !== th * d ||
        tile.scale !== view.scale || tile.source !== source ||
        !expanded && Math.max(Math.abs(tile.left - view.left), Math.abs(tile.top - view.top)) * view.scale > pad - 1) {
      const image = tile?.image ?? document.createElement("canvas");
      image.width = tw * d;
      image.height = th * d;
      const layer = image.getContext("2d")!;
      layer.scale(d, d);
      layer.lineJoin = layer.lineCap = "round";
      paint(layer, { ...view, width: tw, height: th, left: view.left - pad / view.scale, top: view.top - pad / view.scale });
      if (expanded) {
        layer.textAlign = "center";
        layer.textBaseline = "middle";
        layer.font = c.font;
        names(pixel, label(layer));
      }
      tile = tiles[mode] = { image, left: view.left, top: view.top, scale: view.scale, source };
    }
    c.drawImage(tile.image, (tile.left - view.left) * view.scale - pad, (tile.top - view.top) * view.scale - pad, tw, th);
    if (!expanded) names(pixel, label(c));

    function label(c: CanvasRenderingContext2D): Label {
      return (name, p, color = INK) => {
        if (p.x < 0 || p.x > width || p.z < 10 || p.z > height - 10) return;
        const half = c.measureText(name).width / 2 + 2;
        if (p.x < half || p.x > width - half) return;
        if (occupied.some((o) => Math.abs(o.x - p.x) < half + o.half && Math.abs(o.z - p.z) < (expanded ? 13 : 15))) return;
        occupied.push({ ...p, half });
        c.lineWidth = 3;
        c.strokeStyle = "#fffffff0";
        c.strokeText(name, p.x, p.z);
        c.fillStyle = color;
        c.fillText(name, p.x, p.z);
        return true;
      };
    }
    function disc(x: number, y: number, color: string, radius: number) {
      c.beginPath();
      c.arc(x, y, radius, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = "#fff";
      c.lineWidth = 2;
      c.stroke();
    }
    c.save();
    c.translate(at.x, at.z);
    if (expanded) c.scale(0.78, 0.78);
    player(c, yaw, expanded ? 40 : height * 0.4);
    c.restore();
    disc(width / 2, 13, INK, 8.5);
    c.fillStyle = "#fff";
    c.fillText("N", width / 2, 13);
    if (pin && marker) {
      disc(pin.x, pin.z, ORANGE, 6);
      if (!expanded && marker.outside) {
        c.save();
        c.translate(pin.x, pin.z);
        c.rotate(Math.atan2(marker.x, -marker.z));
        c.beginPath();
        c.moveTo(-3, 1.5);
        c.lineTo(0, -2);
        c.lineTo(3, 1.5);
        c.stroke();
        c.restore();
      }
    }
  }
  // A tap can arrive after expanding the map but before the next animation frame.
  function pick(u: number, v: number, at: Point) {
    return projection(canvas.clientWidth, canvas.clientHeight, at.x, at.z, span, bounds).pick(u, v);
  }
  return { draw, pick };
}

/** One native-endian word per RGBA pixel, avoiding a typed-array copy per sample. */
const rgba = (rgb: number, alpha = 255) => new Uint32Array(Uint8Array.of(rgb >> 16, rgb >> 8, rgb, alpha).buffer)[0];
/** Centimetres in footing.bin identify the ground layers (footing.ts). */
const terrain = new Uint32Array(256);
const color: Record<MapKind, number> = {
  grass: 0xafd1b2, wood: 0x8cba95, pitch: 0x95c99a, track: 0xd3a495, water: 0x93c7e4,
  parking: 0xe2e1db, plaza: 0xf6f1e8, platform: 0xe6dcd0, road: 0xfffefd, path: 0xfffaf0, rail: 0xa6a29f,
};
for (const [kind, { y }] of Object.entries(MAP_KINDS)) {
  terrain[Math.round(100 * (1 + y))] = rgba(color[kind as MapKind]);
}

/** Sample the collision and ground grids once at the displayed resolution. */
function paintTile(ctx: CanvasRenderingContext2D, grid: Grid, { left, top, scale, width, height }: View, samples?: Uint8Array) {
  const { cells, step, x0, z0, w, h } = grid;
  const dx = 1 / (DPR * scale * step), stride = Math.max(1, Math.round(dx));
  const ox = (left - x0) / step + dx / 2, oz = (top - z0) / step + dx / 2;
  const columns = width * DPR, rows = height * DPR;
  const image = ctx.createImageData(columns, rows), pixels = new Uint32Array(image.data.buffer);
  const edge = rgba(0x6f7f8e), roof = rgba(0xc0c9d3), shade = rgba(0x515f5c, 75);
  const fills = samples?.length === cells.length ? samples : null;
  const x = Int32Array.from({ length: columns }, (_, i) => Math.floor(ox + i * dx));
  const i0 = Math.max(0, Math.ceil(-ox / dx)), i1 = Math.min(columns, Math.ceil((w - ox) / dx));
  for (let j = 0; j < rows; j++) {
    const row = Math.floor(oz + j * dx);
    if (row < 0 || row >= h) continue;
    for (let i = i0; i < i1; i++) {
      const k = row * w + x[i], id = cells[k], offset = j * columns + i;
      if (id) {
        const rim = cells[k - stride] !== id || cells[k + stride] !== id || cells[k - w * stride] !== id || cells[k + w * stride] !== id;
        pixels[offset] = rim ? edge : roof;
      } else if (cells[k - 4 * stride * w - 2 * stride]) pixels[offset] = shade;
      else if (fills) pixels[offset] = terrain[fills[k]];
    }
  }
  ctx.putImageData(image, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = "destination-over";
  ctx.scale(scale, scale);
  ctx.translate(-left, -top);
  if (streets && !fills) {
    ctx.strokeStyle = "#fffaf0";
    ctx.lineJoin = ctx.lineCap = "round";
    for (const { w, pts } of [...streets.roads, ...(streets.paths ?? [])]) {
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#afd1b2";
  ctx.fillRect(left, top, width / scale, height / scale);
  ctx.restore();
}

// Reopening the campus overview reuses its image while the session still owns the collision grid.
const campusTiles = new WeakMap<Grid, Tiles>();

/** Small map follows the walker. Expanding it shows the entire playable main campus. */
export function createMinimap(canvas: HTMLCanvasElement, campus: CampusScene, grid: Grid, samples?: () => Uint8Array) {
  const { step, x0, z0, w, h } = grid;
  const width = w * step, depth = h * step;
  // Prefer landmarks and larger buildings. Keep alternative anchors on the building itself
  // so tapping a displaced label on a courtyard or L-shaped plan goes to the right place.
  const landmarks = new Set(["TFDL", "MSC", "ENG"]);
  const buildings = [...campus.buildings()].map(({ entry, id }) => {
    const [x, z] = entry.center, [w, d] = entry.size;
    const anchors = [{ x, z }];
    for (const offset of [0.18, 0.36]) for (const s of [-1, 1])
      anchors.push({ x, z: z + s * d * offset }, { x: x + s * w * offset, z });
    const valid = anchors.filter((p) => buildingAt(grid, p) === id);
    return { id, anchors: valid, priority: w * d + (landmarks.has(id) ? 1e6 : 0) };
  }).sort((a, b) => b.priority - a.priority);
  const tiles = campusTiles.get(grid) ?? {};
  campusTiles.set(grid, tiles);
  const map = northMap(canvas, { x: x0 + width / 2, z: z0 + depth / 2, width, depth }, 176,
    (c, view) => paintTile(c, grid, view, samples?.()), (pixel, label) => {
      for (const { id, anchors } of buildings)
        for (const p of anchors) if (label(id, pixel(p.x, p.z))) break;
    }, tiles);
  function draw(x: number, z: number, yaw: number, goal: Point | null) {
    const data = samples?.();
    map.draw(x, z, yaw, goal, data?.length ? data : streets);
  }
  return { draw, pick: map.pick };
}
