import type { BBox, Color, Floor, PathCommand, Primitive } from "../../schema/floorplan";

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

const images = new Map<string, Promise<HTMLImageElement | null>>();
function image(src: string): Promise<HTMLImageElement | null> {
  let p = images.get(src);
  if (!p) {
    p = new Promise((ok) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => ok(null); // missing image: skip it, keep the rest of the floor
      img.src = "/" + src;
    });
    images.set(src, p);
  }
  return p;
}

/**
 * Paint a floor's lossless primitives (paths, text, images, clips) in page order,
 * cropped to `region` (page pt). `skip` filters primitives out (context, furniture).
 */
export async function drawFloor(floor: Floor, region: BBox, maxPx: number, skip: (p: Primitive) => boolean) {
  const [x0, y0, x1, y1] = region;
  const k = Math.min(maxPx / (x1 - x0), maxPx / (y1 - y0), 12);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((x1 - x0) * k);
  canvas.height = Math.ceil((y1 - y0) * k);
  const ctx = canvas.getContext("2d")!;

  const prims = floor.primitives.filter((p) => !skip(p));
  const imgs = new Map<string, HTMLImageElement | null>();
  await Promise.all(prims.flatMap((p) => (p.kind === "image" ? [image(p.src).then((i) => imgs.set(p.src, i))] : [])));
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
