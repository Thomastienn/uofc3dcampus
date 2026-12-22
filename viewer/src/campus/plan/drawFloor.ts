import type { BBox, Color, Floor, PathCommand } from "../../../../schema/floorplan";
import type { Drawn } from "./cutaway";

const rgba = (c: Color, a = 1) => `rgba(${c[0] * 255},${c[1] * 255},${c[2] * 255},${a})`;
const CAP: CanvasLineCap[] = ["butt", "round", "square"];
const JOIN: CanvasLineJoin[] = ["miter", "round", "bevel"];

function path2d(cmds: PathCommand[]): Path2D {
  const p = new Path2D();
  for (const c of cmds) {
    if (c[0] === "M") p.moveTo(c[1], c[2]);
    else if (c[0] === "L") p.lineTo(c[1], c[2]);
    else if (c[0] === "C") p.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
    else p.closePath();
  }
  return p;
}

/** PDF dash string "[3 2] 0" -> [3, 2]. */
function dashes(s: string): number[] {
  return (s.match(/\[([^\]]*)\]/)?.[1] ?? "").trim().split(/\s+/).filter(Boolean).map(Number);
}

// not cached across calls: decoded images are large, let them go once the floor is painted
function image(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null); // missing image: skip it, keep the rest of the floor
    img.src = "/" + src;
  });
}

/**
 * Make near-white RGBA pixels transparent only where they connect to the image border,
 * so the page around a building vanishes but its white floor stays opaque and hides the floors below.
 */
export function clearOutside(px: Uint8ClampedArray, w: number, h: number) {
  const white = (i: number) => px[i * 4] > 240 && px[i * 4 + 1] > 240 && px[i * 4 + 2] > 240;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (i: number) => {
    if (seen[i] || !white(i)) return;
    seen[i] = 1;
    stack.push(i);
  };
  for (let x = 0; x < w; x++) push(x), push((h - 1) * w + x);
  for (let y = 0; y < h; y++) push(y * w), push(y * w + w - 1);
  while (stack.length) {
    const i = stack.pop()!;
    px[i * 4 + 3] = 0;
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (h - 1)) push(i + w);
  }
}

/**
 * Paint a floor's lossless primitives (paths, text, images, clips) in page order,
 * cropped to `region` (page pt). bake.ts already dropped context and map furniture.
 * `willReadFrequently`: CPU canvas, for callers that read the pixels back (bakeRaster.ts).
 */
export async function drawFloor(floor: Pick<Floor, "clips"> & { primitives: Drawn[] }, region: BBox, maxPx: number, willReadFrequently = false) {
  const [x0, y0, x1, y1] = region;
  const k = Math.min(maxPx / (x1 - x0), maxPx / (y1 - y0), 12);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((x1 - x0) * k);
  canvas.height = Math.ceil((y1 - y0) * k);
  const ctx = canvas.getContext("2d", { willReadFrequently })!;

  const prims = floor.primitives;
  const srcs = new Set(prims.flatMap((p) => (p.kind === "image" ? [p.src] : [])));
  const imgs = new Map(await Promise.all([...srcs].map(async (s) => [s, await image(s)] as const)));
  const clips = new Map(floor.clips.map((c) => [c.id, c]));

  for (const p of prims) {
    ctx.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    ctx.save();
    const clip = p.clipId ? clips.get(p.clipId) : undefined;
    if (clip) ctx.clip(path2d(clip.commands), clip.evenOdd ? "evenodd" : "nonzero");
    if (p.kind === "path") {
      const path = path2d(p.commands);
      if (p.fill) {
        ctx.fillStyle = rgba(p.fill, p.fillOpacity);
        ctx.fill(path, p.evenOdd ? "evenodd" : "nonzero");
      }
      if (p.stroke) {
        ctx.strokeStyle = rgba(p.stroke, p.strokeOpacity);
        ctx.lineWidth = Math.max(p.strokeWidth, 0.25);
        ctx.lineCap = CAP[p.lineCap] ?? "butt";
        ctx.lineJoin = JOIN[p.lineJoin] ?? "miter";
        ctx.setLineDash(dashes(p.dashes));
        if (p.op) ctx.globalCompositeOperation = p.op;
        ctx.stroke(path);
      }
    } else if (p.kind === "text") {
      ctx.translate(p.origin[0], p.origin[1]);
      ctx.rotate(Math.atan2(p.dir[1], p.dir[0]));
      // shortcut: Gotham is not bundled, a narrow system sans stands in; ship the font if exact glyphs matter.
      const bold = /Bold|Black|Medium/.test(p.font) ? "bold " : "";
      ctx.font = `${bold}${p.size}px "Arial Narrow", "Roboto Condensed", "Liberation Sans Narrow", sans-serif`;
      ctx.fillStyle = rgba(p.color);
      ctx.fillText(p.text, 0, 0);
    } else {
      const img = imgs.get(p.src);
      if (img) {
        ctx.transform(...p.transform);
        ctx.drawImage(img, 0, 0, 1, 1);
      }
    }
    ctx.restore();
  }
  return canvas;
}
