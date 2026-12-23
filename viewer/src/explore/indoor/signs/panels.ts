// Draws the signs of a storey: every board, blade and plate in one mesh, with one atlas of their white lettering (as interior/placeSigns.ts).
import * as THREE from "three";
import { ATLAS_W, maskMaterial } from "../../../interior/placeSigns.ts";
import type { Steps } from "../../../paced.ts";
import { drawArrow, icon, type Icon } from "./pictograms.ts";

export type Part = { text: string } | { icon: Icon };
/** One line: `arrow` in eighths of a turn clockwise from up; `size` its share of the height, 1 when absent. */
export interface Row { arrow?: number; parts: Part[]; size?: number }
/** What one side shows: big marks as tall as the sign, then rows. */
export interface Face { marks?: Part[]; rows: Row[]; mural?: { big: string; name: string } }
/** A flat box of w by h by d metres, its bottom centre at (x, y, z), turned by `rot` so that `front` faces local +z.
 *  `rods`: hung from the ceiling at this height. */
export interface Panel { x: number; y: number; z: number; rot: number; w: number; h: number; d: number; color: string; front?: Face; back?: Face; rods?: number }

const pad = (h: number) => Math.min(0.12 * h, 0.045); // m inside the edge of a sign h high
const FONT = 0.86; // of a row's height
const GAP = 4; // px between two faces, so mipmaps do not bleed one into the next

const share = (rows: Row[]) => rows.reduce((s, r) => s + (r.size ?? 1), 0);
/** How wide a row of the given height is, by the width of its letters at a font size. */
const rowWidth = (r: Row, size: number, letters: (text: string, font: number) => number) =>
  (r.arrow === undefined ? 0 : 1.15 * size) + r.parts.reduce((s, p) => s + ("text" in p ? letters(p.text, FONT * size) : size) + 0.25 * size, -0.25 * size);

/** Metres a face needs at height h. The letters are guessed: signs are laid out before there is a canvas to measure them. */
export function faceWidth({ marks = [], rows }: Face, h: number) {
  const inner = h - 2 * pad(h), guess = (text: string, font: number) => 0.58 * font * text.length;
  return 2 * pad(h) + (marks.length ? rowWidth({ parts: marks }, inner, guess) + (rows.length ? 0.2 * inner : 0) : 0)
    + Math.max(0, ...rows.map((r) => rowWidth(r, inner * (r.size ?? 1) / share(rows), guess)));
}

/** Painted letters over the whole face, and the building's name under them, on two lines if it is long. */
function paint(c: CanvasRenderingContext2D, { big, name }: NonNullable<Face["mural"]>, x: number, y: number, w: number, h: number) {
  const font = (weight: number, px: number) => `${weight} ${px}px Figtree, system-ui, sans-serif`;
  c.font = font(800, h * 0.86);
  c.fillText(big, x, y + h * 0.36, w);
  c.fillRect(x + w * 0.01, y + h * 0.7, w * 0.12, h * 0.02);
  c.font = font(600, h * 0.13);
  const words = name.split(" "), half = words.findIndex((_, i) => words.slice(0, i + 1).join(" ").length >= name.length / 2) + 1;
  if (c.measureText(name).width <= w || half >= words.length) c.fillText(name, x + w * 0.01, y + h * 0.82, w * 0.98);
  else [words.slice(0, half), words.slice(half)].forEach((line, i) => c.fillText(line.join(" "), x + w * 0.01, y + h * (0.8 + 0.13 * i), w * 0.98));
}

function draw(c: CanvasRenderingContext2D, { marks = [], rows, mural }: Face, x: number, y: number, w: number, h: number, edge: number) {
  if (mural) return paint(c, mural, x, y, w, h);
  const font = (px: number) => `600 ${px}px system-ui, sans-serif`, inner = h - 2 * edge, right = x + w - edge;
  const letters = (text: string, px: number) => (c.font = font(px), c.measureText(text).width);
  /** One row from `left`, squeezed if it is too long. */
  function line(r: Row, left: number, top: number, size: number, centred: boolean) {
    const need = rowWidth(r, size, letters), room = right - left, fit = Math.min(1, room / need);
    c.save();
    c.translate(centred ? left + (room - need * fit) / 2 : left, top);
    c.scale(fit, 1);
    let at = 0;
    if (r.arrow !== undefined) drawArrow(c, r.arrow, 0, 0.08 * size, 0.84 * size), at = 1.15 * size;
    for (const p of r.parts) {
      if ("icon" in p) icon(c, p.icon, at, 0.08 * size, 0.84 * size);
      else c.font = font(FONT * size), c.fillText(p.text, at, 0.54 * size);
      at += ("icon" in p ? size : letters(p.text, FONT * size)) + 0.25 * size;
    }
    c.restore();
    return need * fit;
  }
  let left = x + edge, top = y + edge;
  if (marks.length) left += line({ parts: marks }, left, top, inner, !rows.length) + 0.2 * inner;
  for (const r of rows) {
    const size = inner * (r.size ?? 1) / share(rows);
    line(r, left, top, size, !marks.length && r.arrow === undefined);
    top += size;
  }
}

/** Where each face goes in the atlas, px, packed in rows from the highest; equal faces share a place. */
function pack(panels: Panel[]) {
  const at = new Map<string, { face: Face; x: number; y: number; w: number; h: number; edge: number }>();
  const key = (p: Panel, f: Face) => JSON.stringify([f, p.w.toFixed(2), p.h]);
  const all = panels.flatMap((p) => [p.front, p.back].flatMap((face) => face ? [{ p, face }] : [])).sort((a, b) => b.p.h - a.p.h);
  let x = 8, y = 0, tall = 8; // the first corner stays black: the plain sides of every sign
  for (const { p, face } of all) {
    const k = key(p, face), scale = p.w > 1 ? 128 : 200, w = Math.round(p.w * scale), h = Math.round(p.h * scale);
    if (at.has(k)) continue;
    if (x + w > ATLAS_W) x = 0, y += tall + GAP, tall = 0;
    at.set(k, { face, x, y, w, h, edge: pad(p.h) * scale });
    x += w + GAP;
    tall = Math.max(tall, h);
  }
  return { at, height: y + tall, find: (p: Panel, f: Face) => at.get(key(p, f))! };
}

export function* signMesh(panels: Panel[]): Steps<THREE.Mesh> {
  const { at, height, find } = pack(panels);
  const canvas = Object.assign(document.createElement("canvas"), { width: ATLAS_W, height });
  const c = canvas.getContext("2d")!;
  c.fillRect(0, 0, ATLAS_W, height);
  c.fillStyle = c.strokeStyle = "#fff";
  c.textBaseline = "middle";
  c.lineJoin = c.lineCap = "round";
  for (const { face, x, y, w, h, edge } of at.values()) {
    yield;
    draw(c, face, x, y, w, h, edge);
  }

  const pos: number[] = [], uv: number[] = [], col: number[] = [], tint = new THREE.Color();
  for (const p of panels) {
    yield;
    const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
    /** A box about the sign's own axes, its two large faces lettered if given. */
    function box(cx: number, y0: number, y1: number, w: number, d: number, front?: Face, back?: Face) {
      const x0 = cx - w / 2, x1 = cx + w / 2, a = d / 2;
      const quad = (shade: number, corners: number[][], face?: Face) => {
        const r = face && find(p, face), u = r ? [r.x, r.x + r.w] : [2, 2], v = r ? [r.y + r.h, r.y] : [2, 2];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          const [lx, y, lz] = corners[k];
          pos.push(p.x + lx * cos + lz * sin, y, p.z - lx * sin + lz * cos);
          uv.push(u[k === 1 || k === 2 ? 1 : 0] / ATLAS_W, 1 - v[k > 1 ? 1 : 0] / height);
          col.push(tint.r * shade, tint.g * shade, tint.b * shade);
        }
      };
      quad(1, [[x0, y0, a], [x1, y0, a], [x1, y1, a], [x0, y1, a]], front);
      quad(1, [[x1, y0, -a], [x0, y0, -a], [x0, y1, -a], [x1, y1, -a]], back);
      quad(0.7, [[x1, y0, a], [x1, y0, -a], [x1, y1, -a], [x1, y1, a]]);
      quad(0.7, [[x0, y0, -a], [x0, y0, a], [x0, y1, a], [x0, y1, -a]]);
      quad(0.5, [[x0, y0, -a], [x1, y0, -a], [x1, y0, a], [x0, y0, a]]);
      quad(0.8, [[x0, y1, a], [x1, y1, a], [x1, y1, -a], [x0, y1, -a]]);
    }
    tint.set(p.color);
    box(0, p.y, p.y + p.h, p.w, p.d, p.front, p.back);
    tint.set("#6b7073");
    if (p.rods) for (const s of [-1, 1]) box(s * (p.w / 2 - 0.12), p.y + p.h, p.rods, 0.02, 0.02);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(g, maskMaterial(canvas));
  mesh.name = "signs";
  return mesh;
}
