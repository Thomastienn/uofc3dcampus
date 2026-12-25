// The sheet's map: the buildings, the walkways and each way, north up. Only the shapes: SheetPage.tsx lays the marks and names over it as
// text, so they stay sharp on paper. The colours keep their order in grey, for a black and white printer.
import type { NavGraph } from "../../../../schema/floorplan";
import { outlinesOf, type Triangles } from "../walkthrough/minimap";

export type P = [number, number];
/** Pixels: 200 to the inch at the width of a page. The page shows the middle of the height, as much as its words leave room for; with less room than
 *  the ways take (KEPT, sheet.css) it shrinks the picture, whose EDGE at each side then shows. */
export const WIDE = 1700, TALL = 1300;
const EDGE = 450, FULL = WIDE + 2 * EDGE, KEPT = 870;
/** Room round the ways, pixels: for their marks, for the place's name and building on its side, and for what the page may cut off; and the fewest metres
 *  across, so a short walk still shows what is round it. */
const SIDE = 170, NAME = 380, OVER = 300, LEAST = 220;
/** Pixels: a mark's middle to the place's or another mark's, at least; the width of a letter of its name. */
const APART = 105, LETTER = 33;
/** Each way's stroke: they are told apart with no colour. */
const DASHES = [[], [34, 26], [2, 24]];
/** Pixels: the place's own mark, from its middle. */
const HERE_R = 26;
const LINE = "#c2410c", HERE = "#f3b89f";

/** Points as shares of the map's width and height. from: each way's start; to: the place, and label the middle of its name. */
export interface SheetMap { src: string; from: P[]; to: P; label: P | null }

/** What fits all the points, the last of them the place: the middle in world metres, and pixels per metre. */
export function fit(points: P[]) {
  const [xs, zs] = [0, 1].map((k) => points.map((p) => p[k])), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const k = Math.min((WIDE - SIDE - NAME) / Math.max(x1 - x0, 1), (TALL - 2 * OVER) / Math.max(z1 - z0, 1), WIDE / LEAST), left = xs.at(-1)! < (x0 + x1) / 2;
  return { x: (x0 + x1) / 2 + ((left ? -1 : 1) * (NAME - SIDE)) / 2 / k, z: (z0 + z1) / 2, k };
}

/** Where a name `w` by `h` goes beside a mark: where it covers none of the points and stays in what the page surely shows; null for nowhere. */
export function nameSpot([x, y]: P, w: number, h: number, points: P[]): P | null {
  const dx = w / 2 + 12, dy = h / 2 + 12;
  const spots: P[] = [[x - HERE_R - dx, y], [x + HERE_R + dx, y], ...[y - HERE_R - dy, y + HERE_R + dy].flatMap((b) => [0, 1, -1].map((k): P => [x + (k * w) / 3, b]))];
  return spots.find(([a, b]) => a > dx && a < WIDE - dx && Math.abs(b - TALL / 2) < KEPT / 2 - dy && !points.some((p) => Math.abs(p[0] - a) < dx && Math.abs(p[1] - b) < dy)) ?? null;
}

/** The marks where the ways start, moved off the place and each other where they would touch. */
export function apart(starts: P[], to: P): P[] {
  const taken = [to];
  return starts.map((s) => {
    const touches = (p: P) => taken.some((t) => Math.hypot(t[0] - p[0], t[1] - p[1]) < APART);
    const away = Math.atan2(s[1] - to[1], s[0] - to[0]);
    let p = s;
    for (let turn = 0; touches(p) && turn < 8; turn++) { // on the side it is on already first
      const a = away + (Math.ceil(turn / 2) * (turn % 2 ? 1 : -1) * Math.PI) / 4;
      p = [to[0] + APART * Math.cos(a), to[1] + APART * Math.sin(a)];
    }
    taken.push(p);
    return p;
  });
}

/** `ways`: lines in world metres, all ending at the place called `name`; `b`: its building. */
export function drawMap(ways: P[][], name: string, b: string | undefined, graph: NavGraph, triangles: Triangles): SheetMap {
  const canvas = Object.assign(document.createElement("canvas"), { width: FULL, height: TALL }), c = canvas.getContext("2d")!;
  const at = fit(ways.flat()), px = ([x, z]: P): P => [(x - at.x) * at.k + WIDE / 2, (z - at.z) * at.k + TALL / 2], share = ([x, y]: P): P => [(x + EDGE) / FULL, y / TALL];
  const line = (pts: P[], width: number, color: string, dash: number[] = []) => {
    c.beginPath();
    pts.forEach((p) => c.lineTo(...p));
    c.lineWidth = width, c.strokeStyle = color;
    c.setLineDash(dash);
    c.stroke();
  };
  c.fillStyle = "#fff";
  c.fillRect(0, 0, FULL, TALL);
  c.translate(EDGE, 0);
  c.lineCap = c.lineJoin = "round";
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const e of graph.edges) {
    const p = nodes.get(e.from), q = nodes.get(e.to);
    if (p?.floorId === "outdoor" && q?.floorId === "outdoor") line([px(p.point as P), px(q.point as P)], 6, "#e6e6e6");
  }
  const seen = outlinesOf(triangles);
  c.save();
  c.setTransform(at.k, 0, 0, at.k, EDGE + WIDE / 2 - at.x * at.k, TALL / 2 - at.z * at.k);
  c.setLineDash([]);
  // the edge first, under every fill: a path holds the roof's triangles, whose inner edges the fill covers
  for (const o of seen) (c.lineWidth = 6 / at.k), (c.strokeStyle = o.code === b ? LINE : "#adadad"), c.stroke(o.path);
  for (const o of seen) (c.lineWidth = 1 / at.k), (c.fillStyle = c.strokeStyle = o.code === b ? HERE : "#ececec"), c.fill(o.path), c.stroke(o.path);
  c.restore();
  const lines = ways.map((w) => w.map(px));
  // the first way, solid, last: where they meet, one line goes on
  for (const [i, l] of [...lines.entries()].reverse()) line(l, 24, "#fff"), line(l, 14, LINE, DASHES[i]);

  const to = lines[0].at(-1)!, from = apart(lines.map((l) => l[0]), to);
  /** What no name may cover: the lines, a point every few pixels, and the marks. */
  const points = lines.flatMap((l) => l.flatMap((p, i) => {
    const q = l[i + 1] ?? p, n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 10);
    return Array.from({ length: n + 1 }, (_, k): P => [p[0] + ((q[0] - p[0]) * k) / (n || 1), p[1] + ((q[1] - p[1]) * k) / (n || 1)]);
  }));
  const ring = ([x, y]: P, r: number) => [0, 1, 2, 3, 4, 5, 6, 7].map((k): P => [x + r * Math.cos((k * Math.PI) / 4), y + r * Math.sin((k * Math.PI) / 4)]);
  points.push(...from.flatMap((p) => ring(p, 50)), ...ring(to, 24));
  const wide = name.length * LETTER + 50, label = nameSpot(to, wide, 76, points);
  return { src: canvas.toDataURL("image/png"), from: from.map(share), to: share(to), label: label && share(label) };
}
