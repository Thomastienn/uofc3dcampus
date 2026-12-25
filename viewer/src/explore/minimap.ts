import type { CampusScene } from "../campus/scene";
import { mapLines, type MoverLines } from "../life/movers/lines.ts";
import { MAP_KINDS } from "../map/ground/osmGround.ts";
import { LAND } from "../map/ground/terrain.ts";
import type { CollisionWorld } from "./collision";
import { buildingAt } from "./places.ts";
import { clamp, type Point } from "./motion.ts";

type Grid = CollisionWorld["grid"];
type Extent = { x: number; z: number; width: number; depth: number };
/** The theme's accent and walker blue (DESIGN.md), as the route minimap has them. */
const ACCENT = "#c2410c", WALKER = "#1d4ed8", DPR = 2;
/** Laid over the day's colours in the dark theme: they keep their order, and the tags and the walker stand out. */
const NIGHT = "#5e6579";
/** How far the small map and the large one zoom, as a share of their first and their whole view. */
const NEAR = [0.35, 3], FAR = [1, 10];
let streets: MoverLines | undefined;
mapLines.then((lines) => (streets = lines));

/** `x`, `z` in the middle, north up, so world +z is down. Clicks and labels share the same projection, independent of pixel ratio. */
export function projection(width: number, height: number, x: number, z: number, scale: number) {
  return {
    left: x - width / (2 * scale), top: z - height / (2 * scale), scale, width, height,
    pixel: (px: number, pz: number) => ({ x: (px - x) * scale + width / 2, z: (pz - z) * scale + height / 2 }),
    pick: (u: number, v: number) => ({ x: x + (u - 0.5) * width / scale, z: z + (v - 0.5) * height / scale }),
  };
}

/** The large map, `zoom` times as close as where all of `bounds` fits. It moves no farther than the edge of those. */
export function framed(width: number, height: number, bounds: Extent, zoom: number, at: Point) {
  const scale = zoom * Math.min((width - 32) / bounds.width, (height - 32) / bounds.depth);
  const slack = (size: number, view: number) => Math.max(0, (size + (32 - view) / scale) / 2);
  const x = slack(bounds.width, width), z = slack(bounds.depth, height);
  return projection(width, height, clamp(at.x, bounds.x - x, bounds.x + x), clamp(at.z, bounds.z - z, bounds.z + z), scale);
}

function player(c: CanvasRenderingContext2D, yaw: number, length: number, night: boolean) {
  c.rotate(-yaw); // three.js looks along (-sin yaw, -cos yaw)
  const cone = c.createRadialGradient(0, 0, 0, 0, 0, length);
  cone.addColorStop(0, WALKER + "90");
  cone.addColorStop(1, WALKER + "00");
  c.fillStyle = cone;
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, length, -Math.PI * 0.69, -Math.PI * 0.31);
  if (night) c.globalCompositeOperation = "lighter"; // a beam on the dark ground
  c.fill();
  c.globalCompositeOperation = "source-over";
  c.beginPath();
  c.moveTo(0, -10);
  c.lineTo(7, 8);
  c.lineTo(0, 5);
  c.lineTo(-7, 8);
  c.closePath();
  c.lineWidth = 4;
  c.strokeStyle = "#fff";
  c.stroke();
  c.fillStyle = WALKER;
  c.fill();
}

type View = ReturnType<typeof projection> & { expanded: boolean };
/** `fit`: the pixels a label may take, any when left out. `chip`: on a tag as the map's, filled with the accent when hot, or with `fill`.
 *  `hold`: moved inside the edge of the map instead of left out. `toward`: the tag points that way. */
type Style = { color?: string; fit?: number; chip?: "plain" | "hot"; fill?: string; hold?: boolean; toward?: Point };
export type Label = (name: string, p: Point, style?: Style) => Box | undefined;
type Box = { x: number; z: number; half: number };
/** Keeps a square of `half` pixels each way free of labels, and gives the canvas to draw it on unless it is taken. */
type Reserve = (p: Point, half: number) => CanvasRenderingContext2D | void;
type Tile = { image: HTMLCanvasElement; left: number; top: number; scale: number; source?: object };
type Tiles = { local?: Tile; overview?: Tile; near?: number };
/** What a press would pick: its name, and where to land when that is not the spot pressed. */
export type Spot = { id: string; name: string; at?: Point };
type Chart = {
  bounds: Extent;
  /** Metres across the small map before any zoom, and the zoom the large one opens at. */
  span: number; open?: number;
  paint(c: CanvasRenderingContext2D, view: View): void;
  names(view: View, label: Label, reserve: Reserve, hot?: Spot): void;
  /** What lies at a point of the world, drawn at `px` on the map. */
  spot(at: Point, px: Point): Spot | undefined;
  /** Over the map and under its names. */
  under?(c: CanvasRenderingContext2D, view: View, at: Point, hot?: Spot): void;
};
export type NorthMap = ReturnType<typeof northMap>;
// Both maps use the same canvas. Skip an unchanged frame only while that map still owns the pixels.
const owner = new WeakMap<HTMLCanvasElement, symbol>();

/** Cache a padded patch under the moving map. The names dodge the edges and each other as it scrolls. */
export function northMap(canvas: HTMLCanvasElement, { bounds, span, open = 1, paint, names, spot, under }: Chart, tiles: Tiles = {}) {
  const c = canvas.getContext("2d")!, look = getComputedStyle(canvas);
  const key = Symbol();
  let last: { x: number; z: number; yaw: number; source?: object } = { x: bounds.x, z: bounds.z, yaw: 0 };
  let stale = true, zoomed = open, centre: Point | null = null, hot: Spot | undefined;

  const large = () => canvas.clientWidth >= 260;
  function view(): View {
    const width = canvas.clientWidth, height = canvas.clientHeight, expanded = large();
    return { expanded, ...expanded ? framed(width, height, bounds, zoomed, centre ?? last)
      : projection(width, height, last.x, last.z, width / span * (tiles.near ?? 1)) };
  }
  function draw(x: number, z: number, yaw: number, source?: object) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const d = DPR;
    if (canvas.width !== width * d || canvas.height !== height * d) {
      canvas.width = width * d;
      canvas.height = height * d;
    } else if (!stale && last.x === x && last.z === z && last.yaw === yaw &&
      last.source === source && owner.get(canvas) === key) return;
    stale = false;
    last = { x, z, yaw, source };
    owner.set(canvas, key);
    if (!large()) zoomed = open, centre = null, hot = undefined; // folded: it opens afresh
    const now = view(), { pixel, expanded } = now;
    const at = pixel(x, z), ink = look.color, card = look.backgroundColor, night = look.colorScheme === "dark";
    const occupied: Box[] = [{ x: width / 2, z: 13, half: 10 }];
    if (!expanded) occupied.push({ ...at, half: 12 }, { x: width - 16, z: height - 16, half: 16 }); // the walker, the expand icon
    if (!expanded && width >= 145) occupied.push({ x: width - 22, z: 22, half: 16 }, { x: width - 22, z: 50, half: 16 }); // the zoom buttons
    c.setTransform(d, 0, 0, d, 0, 0);
    c.lineJoin = c.lineCap = "round";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 ${width < 145 ? 10 : width >= 500 ? 12 : 11}px ${look.fontFamily}`;
    const mode = expanded ? "overview" : "local", pad = 48;
    let tile = tiles[mode];
    const tw = width + 2 * pad, th = height + 2 * pad;
    if (!tile || tile.image.width !== tw * d || tile.image.height !== th * d ||
        tile.scale !== now.scale || tile.source !== source ||
        Math.max(Math.abs(tile.left - now.left), Math.abs(tile.top - now.top)) * now.scale > pad - 1) {
      const image = tile?.image ?? document.createElement("canvas");
      image.width = tw * d;
      image.height = th * d;
      const layer = image.getContext("2d")!;
      layer.scale(d, d);
      layer.lineJoin = layer.lineCap = "round";
      paint(layer, { ...now, width: tw, height: th, left: now.left - pad / now.scale, top: now.top - pad / now.scale });
      tile = tiles[mode] = { image, left: now.left, top: now.top, scale: now.scale, source };
    }
    c.drawImage(tile.image, (tile.left - now.left) * now.scale - pad, (tile.top - now.top) * now.scale - pad, tw, th);
    if (night) {
      c.globalCompositeOperation = "multiply";
      c.fillStyle = NIGHT;
      c.fillRect(0, 0, width, height);
      c.globalCompositeOperation = "source-over";
    }
    under?.(c, now, { x, z }, hot);
    names(now, label, reserve, hot);

    function reserve(p: Point, half: number) {
      if (p.x < half || p.x > width - half || p.z < half || p.z > height - half) return;
      if (occupied.some((o) => Math.abs(o.x - p.x) < half + o.half && Math.abs(o.z - p.z) < 2 * half)) return;
      occupied.push({ ...p, half });
      return c;
    }
    function label(name: string, p: Point, { color = ink, fit = Infinity, chip, fill, hold, toward }: Style = {}) {
      const half = c.measureText(name).width / 2 + (chip ? 6 : 2);
      if (2 * half > fit) return;
      if (hold) p = { x: clamp(p.x, half + 9, width - half - 9), z: clamp(p.z, 16, height - 16) };
      if (p.x < 0 || p.x > width || p.z < 10 || p.z > height - 10) return;
      if (p.x < half || p.x > width - half) return;
      if (occupied.some((o) => Math.abs(o.x - p.x) < half + o.half && Math.abs(o.z - p.z) < (chip ? 19 : 14))) return;
      const box = { ...p, half };
      occupied.push(box);
      if (chip) {
        c.beginPath();
        c.roundRect(p.x - half, p.z - 9, 2 * half, 18, 9);
        if (toward) {
          const { x: u, z: v } = toward, t = Math.min(half / Math.abs(u || 1e-6), 9 / Math.abs(v || 1e-6));
          const x = p.x + u * (t - 3), z = p.z + v * (t - 3), wide = 5;
          c.moveTo(x + v * wide, z - u * wide); // the way round the tag is drawn, or the two cut each other out
          c.lineTo(p.x + u * (t + 6), p.z + v * (t + 6));
          c.lineTo(x - v * wide, z + u * wide);
        }
        c.fillStyle = fill ?? (chip === "hot" ? ACCENT : card);
        c.shadowColor = "#0004";
        c.shadowBlur = 3 * d;
        c.shadowOffsetY = d;
        c.fill();
        c.shadowColor = "transparent";
      } else {
        c.lineWidth = 3;
        c.strokeStyle = card;
        c.strokeText(name, p.x, p.z);
      }
      c.fillStyle = fill || chip === "hot" ? "#fff" : night ? ink : color;
      c.fillText(name, p.x, p.z + (chip ? 0.5 : 0));
      return box;
    }
    c.save();
    c.translate(at.x, at.z);
    player(c, yaw, expanded ? 40 : height * 0.4, night);
    c.restore();
    c.beginPath();
    c.arc(width / 2, 13, 8.5, 0, Math.PI * 2);
    c.fillStyle = card;
    c.fill();
    c.fillStyle = ink;
    c.fillText("N", width / 2, 13.5);
  }
  /** Draw a new zoom, middle, theme or spot pointed at, without a frame of the scene behind it. */
  function again() {
    stale = true;
    draw(last.x, last.z, last.yaw, last.source);
  }
  function aimed(u: number, v: number) {
    const at = view().pick(u, v);
    return { at, found: spot(at, { x: u * canvas.clientWidth, z: v * canvas.clientHeight }) };
  }
  return {
    draw, again,
    pick(u: number, v: number): Point {
      const { at, found } = aimed(u, v);
      return found?.at ?? at;
    },
    /** Light up what a press at (u, v) would pick. Its name, if it has one. */
    point(u?: number, v?: number) {
      const found = u === undefined || v === undefined ? undefined : aimed(u, v).found;
      if (found?.id !== hot?.id) hot = found, again();
      return found?.name;
    },
    /** Closer by a factor, holding the spot at (u, v) of the large map still. The small one keeps the walker in the middle. */
    zoom(by: number, u = 0.5, v = 0.5) {
      if (large()) {
        const held = view().pick(u, v);
        zoomed = clamp(zoomed * by, FAR[0], FAR[1]);
        const { scale, width, height } = view();
        centre = { x: held.x - (u - 0.5) * width / scale, z: held.z - (v - 0.5) * height / scale };
      } else tiles.near = clamp((tiles.near ?? 1) * by, NEAR[0], NEAR[1]);
      again();
    },
    /** Move the large map by pixels, as dragged. */
    pan(dx: number, dy: number) {
      const { pick, scale } = view(), { x, z } = pick(0.5, 0.5);
      centre = { x: x - dx / scale, z: z - dy / scale };
      again();
    },
  };
}

/** One native-endian word per RGBA pixel, avoiding a typed-array copy per sample. */
const rgba = (rgb: number, alpha = 255) => new Uint32Array(Uint8Array.of(rgb >> 16, rgb >> 8, rgb, alpha).buffer)[0];
const hex = (rgb: number) => `#${rgb.toString(16).padStart(6, "0")}`;
/** Centimetres in footing.bin identify the ground layers (footing.ts). */
const terrain = new Uint32Array(256);
for (const { color, y } of Object.values(MAP_KINDS)) terrain[Math.round(100 * (y - LAND))] = rgba(color);

/** Sample the collision and ground grids once at the displayed resolution. */
function paintTile(ctx: CanvasRenderingContext2D, grid: Grid, { left, top, scale, width, height }: View, samples?: Uint8Array) {
  const { cells, step, x0, z0, w, h } = grid;
  const dx = 1 / (DPR * scale * step), stride = Math.max(1, Math.round(dx));
  const ox = (left - x0) / step + dx / 2, oz = (top - z0) / step + dx / 2;
  const columns = width * DPR, rows = height * DPR;
  const image = ctx.createImageData(columns, rows), pixels = new Uint32Array(image.data.buffer);
  const edge = rgba(0x6a6a6a), roof = rgba(0x9b9b9b), shade = rgba(0x474747, 60);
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
    ctx.strokeStyle = hex(MAP_KINDS.path.color);
    ctx.lineJoin = ctx.lineCap = "round";
    for (const { w, pts } of [...streets.roads, ...(streets.paths ?? [])]) {
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.stroke();
    }
  }
  ctx.fillStyle = hex(MAP_KINDS.grass.color);
  ctx.fillRect(left, top, width / scale, height / scale);
  ctx.restore();
}

// Reopening the campus overview reuses its image while the session still owns the collision grid.
const campusTiles = new WeakMap<Grid, Tiles>();

/** Small map follows the walker. Expanding it shows the playable main campus, from around the walker out to all of it. */
export function createMinimap(canvas: HTMLCanvasElement, campus: CampusScene, grid: Grid, samples?: () => Uint8Array): NorthMap {
  const { cells, codes, step, x0, z0, w, h } = grid;
  const width = w * step, depth = h * step;
  // Prefer landmarks and larger buildings. Keep alternative anchors on the building itself
  // so tapping a displaced label on a courtyard or L-shaped plan goes to the right place.
  const landmarks = new Set(["TFDL", "MSC", "ENG"]);
  const buildings = [...campus.buildings()].map(({ entry, id, name }) => {
    const [x, z] = entry.center, [w, d] = entry.size;
    const anchors = [{ x, z }];
    for (const offset of [0.18, 0.36]) for (const s of [-1, 1])
      anchors.push({ x, z: z + s * d * offset }, { x: x + s * w * offset, z });
    const valid = anchors.filter((p) => buildingAt(grid, p) === id);
    return { id, name, entry, anchors: valid, priority: w * d + (landmarks.has(id) ? 1e6 : 0) };
  }).sort((a, b) => b.priority - a.priority);
  const byId = new Map(buildings.map((b) => [b.id, b]));
  let chips: (Box & { id: string; at: Point })[] = [];
  const tiles = campusTiles.get(grid) ?? {};
  campusTiles.set(grid, tiles);
  const map = northMap(canvas, {
    bounds: { x: x0 + width / 2, z: z0 + depth / 2, width, depth }, span: 176, open: 2.5,
    paint: (c, view) => paintTile(c, grid, view, samples?.()),
    names({ pixel }, label, _, hot) {
      chips = [];
      const first = hot && byId.get(hot.id); // named even where it is too small to have a tag
      for (const b of first ? [first, ...buildings] : buildings) {
        if (b === first && chips.length) continue;
        for (const at of b.anchors) {
          const box = label(b.id, pixel(at.x, at.z), { chip: b === first ? "hot" : "plain" });
          if (box) { chips.push({ ...box, id: b.id, at }); break; }
        }
      }
    },
    spot(at, px) {
      const chip = chips.find((o) => Math.abs(o.x - px.x) <= o.half && Math.abs(o.z - px.z) <= 9);
      const b = byId.get(chip?.id ?? buildingAt(grid, at) ?? "");
      return b && { id: b.id, name: b.name, at: chip?.at };
    },
    under(c, { scale, left, top }, _, hot) {
      const b = hot && byId.get(hot.id), id = b ? codes.indexOf(b.id) : -1;
      if (!b || id < 0) return;
      const [x, z] = b.entry.center, reach = Math.max(...b.entry.size) / step; // models can stand past their plan's box
      const i0 = Math.max(0, Math.floor((x - x0) / step - reach)), i1 = Math.min(w, Math.ceil((x - x0) / step + reach));
      const j0 = Math.max(0, Math.floor((z - z0) / step - reach)), j1 = Math.min(h, Math.ceil((z - z0) / step + reach));
      c.fillStyle = ACCENT + "90";
      c.beginPath();
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
        const from = i;
        while (i < i1 && cells[j * w + i] === id) i++;
        if (i > from) c.rect((x0 + from * step - left) * scale, (z0 + j * step - top) * scale, (i - from) * step * scale, step * scale);
      }
      c.fill();
    },
  }, tiles);
  return { ...map, draw(x, z, yaw) {
    const data = samples?.();
    map.draw(x, z, yaw, data?.length ? data : streets);
  } };
}
