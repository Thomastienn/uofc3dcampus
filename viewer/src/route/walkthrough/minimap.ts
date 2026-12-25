// Route minimap: a north-up plan that follows the walker, with the buildings, the walker's floor and the route around them.
import type { NavNode } from "../../../../schema/floorplan";
import type { CampusScene } from "../../campus/scene";
import { exteriorKind } from "../../ui/settings/models.ts";
import { ui, type View } from "../../ui/store.ts";
import type { Track } from "./walk";

/** Canvas pixels per metre: a 180 px card shows 120 m, the walker's building and the ones beside it. */
const SCALE = 1.5;
const ROUTE = "#c2410c", WALKER = "#1d4ed8";

export type Triangles = (f: (code: string, ax: number, az: number, bx: number, bz: number, cx: number, cz: number) => void) => void;
/** `image`: the outline drawn for `look` (sprite()). */
interface Outline { code: string; path: Path2D; x0: number; x1: number; z0: number; z1: number; image?: HTMLCanvasElement; look?: string }

/** A point relative to the card's centre, pulled in along its direction to at most `half` from it on either axis. */
export function pullIn(x: number, y: number, half: number): [number, number] {
  const k = Math.min(1, half / Math.max(Math.abs(x), Math.abs(y), 1e-9));
  return [x * k, y * k];
}

/** Route segments (k: node k to k + 1) to draw solid from segment `seg` on: still ahead, and not on another floor of the
 *  walker's building, which would lie over this one. */
export function aheadHere(floors: string[], seg: number, building: (floorId: string) => string | undefined): boolean[] {
  const here = floors[seg], b = building(here);
  const other = (f: string) => f !== here && !!b && building(f) === b;
  return floors.slice(1).map((f, k) => k >= seg && !other(floors[k]) && !other(f));
}

/** Buildings seen from above, from their exterior models; none until those are in. */
export function outlinesOf(triangles: Triangles): Outline[] {
  const by = new Map<string, Outline>();
  triangles((code, ax, az, bx, bz, cx, cz) => {
    if (exteriorKind(code) !== "buildings" || code.startsWith("STN_")) return;
    const turn = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(turn) < 0.02) return; // a wall, seen from above
    let o = by.get(code);
    if (!o) by.set(code, (o = { code, path: new Path2D(), x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }));
    // all turned one way: opposite ones would cancel out under the nonzero fill rule
    o.path.moveTo(ax, az);
    if (turn > 0) o.path.lineTo(bx, bz), o.path.lineTo(cx, cz);
    else o.path.lineTo(cx, cz), o.path.lineTo(bx, bz);
    o.path.closePath();
    o.x0 = Math.min(o.x0, ax, bx, cx), o.x1 = Math.max(o.x1, ax, bx, cx);
    o.z0 = Math.min(o.z0, az, bz, cz), o.z1 = Math.max(o.z1, az, bz, cz);
  });
  return [...by.values()];
}

export function minimap(app: HTMLElement, campus: CampusScene, triangles: Triangles) {
  const mini = document.createElement("canvas");
  mini.className = "minimap";
  mini.hidden = true;
  mini.setAttribute("role", "img");
  mini.setAttribute("aria-label", "Route minimap, north up, centred on the walker");
  app.append(mini);

  let outlines: Outline[] = [];

  const wallPaths = new WeakMap<Float32Array, Path2D>();
  function wallPath(w: Float32Array) {
    let p = wallPaths.get(w);
    if (!p) {
      wallPaths.set(w, (p = new Path2D()));
      for (let i = 0; i < w.length; i += 4) p.moveTo(w[i], w[i + 1]), p.lineTo(w[i + 2], w[i + 3]);
    }
    return p;
  }

  /** Building o as an image at k pixels per metre with pad pixels round it, drawn again only for another look: its path holds every
   *  triangle of its model, which took a GPU tens of ms a frame on High. */
  function sprite(o: Outline, k: number, pad: number, ink: string, card: string, inside: boolean) {
    const look = [k, ink, card, inside].join(), image = (o.image ??= document.createElement("canvas"));
    if (o.look === look) return image;
    o.look = look;
    image.width = Math.ceil((o.x1 - o.x0) * k) + 2 * pad;
    image.height = Math.ceil((o.z1 - o.z0) * k) + 2 * pad;
    const c = image.getContext("2d")!;
    c.setTransform(k, 0, 0, k, pad - o.x0 * k, pad - o.z0 * k);
    c.lineJoin = c.lineCap = "round";
    c.lineWidth = 2 / SCALE;
    c.strokeStyle = ink;
    c.globalAlpha = 0.4;
    c.stroke(o.path);
    c.globalAlpha = 1;
    c.fillStyle = card;
    c.fill(o.path); // covers the strokes between the triangles, leaving the outer edge
    if (inside) return image;
    c.globalAlpha = 0.2;
    c.fillStyle = ink;
    c.fill(o.path);
    return image;
  }

  /** The walker at x, z on segment seg facing yaw: buildings and the walker's floor under the route, the part ahead solid. */
  function draw(t: Track, nodes: NavNode[], x: number, z: number, seg: number, yaw: number) {
    last = () => draw(t, nodes, x, z, seg, yaw);
    const size = mini.clientWidth, d = devicePixelRatio, mid = size / 2;
    if (!size) return; // hidden
    if (mini.width !== Math.round(size * d)) mini.width = mini.height = Math.round(size * d);
    if (!outlines.length) outlines = outlinesOf(triangles);
    const c = mini.getContext("2d")!, { color: ink, backgroundColor: card, fontFamily } = getComputedStyle(mini);
    const floorId = nodes[seg].floorId, inside = campus.buildingOf(floorId)?.id;
    const paint = (alpha: number, style: string, f: () => void) => ((c.globalAlpha = alpha), (c.fillStyle = c.strokeStyle = style), f());
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, mini.width, mini.height);
    paint(0.07, ink, () => c.fillRect(0, 0, mini.width, mini.height)); // the ground, so the walker's building stands out in the card's colour
    c.lineJoin = c.lineCap = "round";

    /** World metres; canvas y grows down like world z (south), so north is up. */
    const metres = () => c.setTransform(d * SCALE, 0, 0, d * SCALE, d * (mid - x * SCALE), d * (mid - z * SCALE));
    /** Pixels from the card's centre, where the walker is. */
    const pixels = () => c.setTransform(d, 0, 0, d, d * mid, d * mid);

    metres();
    const r = mid / SCALE, seen = outlines.filter((o) => o.x1 > x - r && o.x0 < x + r && o.z1 > z - r && o.z0 < z + r);
    const k = d * SCALE, pad = Math.ceil(d) + 1;
    c.globalAlpha = 1;
    for (const o of seen) {
      const image = sprite(o, k, pad, ink, card, o.code === inside);
      c.drawImage(image, o.x0 - pad / k, o.z0 - pad / k, image.width / k, image.height / k);
    }
    const walls = campus.floor(floorId)?.walls;
    c.lineWidth = 1 / SCALE;
    if (walls) paint(0.55, ink, () => c.stroke(wallPath(walls)));

    const solid = aheadHere(nodes.map((n) => n.floorId), seg, (f) => campus.buildingOf(f)?.id);
    c.lineWidth = 4 / SCALE;
    for (const on of [false, true]) {
      c.beginPath();
      solid.forEach((s, k) => {
        if (s !== on) return;
        const [a, b] = [t.pts[k], t.pts[k + 1]];
        if (on && k === seg) c.moveTo(x, z);
        else c.moveTo(a[0], a[2]);
        c.lineTo(b[0], b[2]);
      });
      paint(on ? 1 : 0.3, ROUTE, () => c.stroke());
    }

    pixels();
    const end = t.pts[t.pts.length - 1], ex = (end[0] - x) * SCALE, ey = (end[2] - z) * SCALE;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 12px ${fontFamily}`;
    const name = (s: string, px: number, py: number) => {
      c.lineWidth = 3;
      paint(1, card, () => c.strokeText(s, px, py));
      paint(1, ink, () => c.fillText(s, px, py));
    };
    for (const o of seen) {
      const half = c.measureText(o.code).width / 2 + 4;
      const fits = (px: number, py: number) => // clear of the arrow and the end dot, not cut off
        Math.hypot(px, py) > 20 && Math.hypot(px - ex, py - ey) > 20 && Math.abs(px) < mid - half && Math.abs(py) < mid - 10;
      const on = (px: number, py: number) => {
        metres();
        const hit = c.isPointInPath(o.path, (px + mid) * d, (py + mid) * d);
        pixels();
        return hit;
      };
      // in the middle of the part on the card, or just above or below; off the building there (a slanted or L-shaped one), in the middle of the whole
      const part = (a: number, b: number, at: number) => ((Math.max(a - at, -r) + Math.min(b - at, r)) / 2) * SCALE;
      const px = part(o.x0, o.x1, x), py = part(o.z0, o.z1, z), qx = ((o.x0 + o.x1) / 2 - x) * SCALE, qy = ((o.z0 + o.z1) / 2 - z) * SCALE;
      const dy = [0, -22, 22].find((dy) => fits(px, py + dy) && on(px, py + dy));
      if (dy !== undefined) name(o.code, px, py + dy);
      else if (fits(qx, qy)) name(o.code, qx, qy);
    }
    name("N", mid - 14, 14 - mid);

    const dot = (px: number, py: number, fill: string) => {
      c.beginPath();
      c.arc(px, py, 5, 0, 7);
      c.lineWidth = 2;
      paint(1, fill, () => c.fill());
      paint(1, "#fff", () => c.stroke());
    };
    dot((t.pts[0][0] - x) * SCALE, (t.pts[0][2] - z) * SCALE, "#16a34a");
    const [gx, gy] = pullIn(ex, ey, mid - 12);
    const shape = (fill: string, ps: [number, number][]) => {
      c.beginPath();
      for (const p of ps) c.lineTo(...p);
      c.closePath();
      c.lineWidth = 3;
      paint(1, "#fff", () => c.stroke());
      paint(1, fill, () => c.fill());
    };
    if (gx === ex && gy === ey) dot(ex, ey, ROUTE);
    else {
      // the destination is off the card: an arrowhead at the edge, pointing to it
      c.translate(gx, gy);
      c.rotate(Math.atan2(ex, -ey));
      shape(ROUTE, [[0, -9], [6, 6], [0, 3], [-6, 6]]);
      pixels();
    }
    c.rotate(-yaw); // camera looks along (-sin yaw, -cos yaw) in x, z
    shape(WALKER, [[0, -11], [7.5, 8], [0, 4], [-7.5, 8]]);
  }

  let last: (() => void) | null = null, night = ui.get().mood.night;
  ui.subscribe(() => {
    if (night === ui.get().mood.night) return;
    night = !night;
    requestAnimationFrame(() => last?.()); // in the new theme's colours, once the overlay has switched
  });

  return {
    /** Show it styled for a route view; null hides it. */
    view(v: View | null) {
      mini.hidden = !v;
      if (v) mini.dataset.view = v;
      else last = null;
    },
    draw,
  };
}
