// The pictures a shared link shows of a room or place inside (its floor plan with a pin) and of a walk (the campus map with the way on it), as SVG.
// bake/cards.ts makes them into the PNGs the Worker serves. North up, in world metres. Pure.
import type { Floor } from "../../../schema/floorplan.ts";
import { toWorld, type Xform } from "../geometry.ts";
import { esc } from "./page.ts";

export type P = [number, number];
export const W = 1200, H = 630;
const LINE = "#c2410c", TINT = "#f3b89f", INK = "#1f1f1f", SOFT = "#474747", WALL = "#a9a49c";
const FILL: Record<string, string> = { room: "#ffffff", corridor: "#fbf1dc", stair: "#d9e3ec", elevator: "#d9e3ec", washroom: "#e3dcea" };
const n1 = (v: number) => +v.toFixed(1);
const path = (ps: P[], close = true) => `M${ps.map((p) => p.map((v) => +v.toFixed(2)).join(" ")).join("L")}${close ? "Z" : ""}`;
/** The width of bold text, near enough for a box round it. */
const wide = (s: string, size: number) => s.length * size * 0.56;

/** What of the world a picture shows: its middle and pixels per metre. */
export interface View { x: number; z: number; k: number }
const box = (ps: P[]): Box => ({ x0: Math.min(...ps.map((p) => p[0])), x1: Math.max(...ps.map((p) => p[0])), z0: Math.min(...ps.map((p) => p[1])), z1: Math.max(...ps.map((p) => p[1])) });
const px = (v: View, [x, z]: P): P => [(x - v.x) * v.k + W / 2, (z - v.z) * v.k + H / 2];
const sees = (v: View, b: Box) => b.x1 > v.x - W / 2 / v.k && b.x0 < v.x + W / 2 / v.k && b.z1 > v.z - H / 2 / v.k && b.z0 < v.z + H / 2 / v.k;

const text = (x: number, y: number, s: string, size: number, color = INK, anchor = "middle") =>
  `<text x="${n1(x)}" y="${n1(y + size * 0.35)}" font-family="Figtree" font-weight="700" font-size="${size}" fill="${color}" text-anchor="${anchor}">${esc(s)}</text>`;
/** A white box with words, its middle at x, y. */
const tag = (x: number, y: number, s: string, size: number, color = INK) => {
  const w = wide(s, size) + size * 1.1, h = size * 1.75;
  return `<rect x="${n1(x - w / 2 - 1.5)}" y="${n1(y - h / 2)}" width="${n1(w + 3)}" height="${n1(h + 4)}" rx="${n1(h / 2.6)}" fill="#0000002e"/><rect x="${n1(x - w / 2)}" y="${n1(y - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="${n1(h / 2.6)}" fill="#fff"/>${text(x, y, s, size, color)}`;
};
interface Box { x0: number; x1: number; z0: number; z1: number }
const meets = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const around = (x: number, y: number, w: number, h: number): Box => ({ x0: x - w / 2, x1: x + w / 2, z0: y - h / 2, z1: y + h / 2 });
/** What a pin with its tip at x, y covers. */
const marked = ([x, y]: P) => around(x, y - 36, 58, 76);
/** Pins with their names, each name above, below or beside its pin: where it covers least of `line` (points every few pixels), of the other pins and of the names before it. taken: what they all cover. */
function pins(at: P[], names: string[], size: number, line: P[] = []): { body: string; taken: Box[] } {
  const marks = at.map(marked), taken: Box[] = [];
  const body = at.map(([x, y], i) => {
    const w = wide(names[i], size) + size * 1.1, h = size * 1.75;
    const spots = [[x, y - 78 - h / 2], [x, y + 12 + h / 2], [x + 36 + w / 2, y - 36], [x - 36 - w / 2, y - 36]].map(([a, b]): P => [Math.min(Math.max(a, w / 2 + 12), W - w / 2 - 12), b]);
    const cost = ([a, b]: P) => {
      const r = around(a, b, w, h);
      return line.filter((p) => meets(r, around(...p, 12, 12))).length + 200 * (marks.filter((m) => meets(r, m)).length + taken.filter((t) => meets(r, t)).length + +(r.z0 < 8 || r.z1 > H - 8));
    };
    const [a, b] = spots.reduce((m, s) => (cost(s) < cost(m) ? s : m));
    taken.push(around(a, b, w, h));
    return `<path transform="translate(${n1(x)} ${n1(y)})" d="M0 0C-7 -16 -24 -26 -24 -44A24 24 0 1 1 24 -44C24 -26 7 -16 0 0Z" fill="${LINE}" stroke="#fff" stroke-width="4"/><circle cx="${n1(x)}" cy="${n1(y - 44)}" r="9" fill="#fff"/>${tag(a, b, names[i], size, LINE)}`;
  }).join("");
  return { body, taken: [...marks, ...taken] };
}
const svg = (back: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${back}"/>${body}</svg>`;
const world = (v: View, body: string) => `<g transform="matrix(${v.k} 0 0 ${v.k} ${n1(W / 2 - v.x * v.k)} ${n1(H / 2 - v.z * v.k)})" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;

export interface Space { label: string | null; kind: string; ring: P[]; at: P; box: Box }
/** A floor ready to draw. */
export interface Plan { spaces: Space[]; box: Box; under: string; over: string }
export function plan(floor: Pick<Floor, "spaces">, x: Xform): Plan {
  const spaces = floor.spaces.filter((s) => s.polygon.length > 2).map((s): Space => {
    const ring = s.polygon.map((p) => toWorld(x, p[0], p[1]));
    return { label: s.label, kind: s.kind, ring, at: toWorld(x, s.centroid[0], s.centroid[1]), box: box(ring) };
  });
  const all = spaces.map((s) => path(s.ring)).join("");
  return { spaces, box: box(spaces.flatMap((s) => s.ring)), under: `<path d="${all}" fill="#6f6a63" stroke="#6f6a63" stroke-width="1.3"/>`,
    over: spaces.map((s) => `<path d="${path(s.ring)}" fill="${FILL[s.kind] ?? "#fff"}"/>`).join("") + `<path d="${all}" fill="none" stroke="${WALL}" stroke-width=".18"/>` };
}

/** The most and fewest metres across a floor plan's picture: near enough to read, far enough to see where on the floor it is. */
const FAR = 95, NEAR = 45;
/** Floor `p`, with a pin at `spot.at` that says its name and `spot.room` coloured; with no spot, the whole floor. where: "Mathematical Sciences, floor 2". */
export function floorSvg(p: Plan, where: string, spot?: { name: string; at: P; room?: Space }): string {
  /** Pixels at the foot for `where`, which would cover the plan of a whole floor. */
  const foot = spot ? 0 : 84, b = p.box, whole = Math.max(b.x1 - b.x0, ((b.z1 - b.z0) * W) / (H - foot)) + 8, across = spot ? Math.min(Math.max(whole, NEAR), FAR) : whole, k = W / across;
  /** The middle along one axis: on the pin, but no farther out than the floor goes. */
  const mid = (c: number, lo: number, hi: number, size: number) => (hi - lo + 8 <= size ? (lo + hi) / 2 : Math.min(Math.max(c, lo - 4 + size / 2), hi + 4 - size / 2));
  const at = spot?.at ?? [0, 0], v = { x: mid(at[0], b.x0, b.x1, across), z: mid(at[1], b.z0, b.z1, (across * H) / W) + foot / 2 / k, k };
  const mark = spot ? pins([px(v, at)], [spot.name], Math.min(46, Math.floor(900 / (spot.name.length * 0.56)))) : { body: "", taken: [] };
  const says = [around(28 + (wide(where, 30) + 33) / 2, H - 52, wide(where, 30) + 33, 53), ...mark.taken];
  const names = p.spaces.filter((s) => s.kind === "room" && s.label && sees(v, s.box) && (s.box.x1 - s.box.x0) * k > wide(s.label, 20) + 4 && (s.box.z1 - s.box.z0) * k > 24)
    .flatMap((s) => { const [x, y] = px(v, s.at); return says.some((t) => meets(t, around(x, y, wide(s.label!, 20), 20))) ? [] : text(x, y, s.label!, 20, "#6f6a63"); }).join("");
  const lit = spot?.room ? `<path d="${path(spot.room.ring)}" fill="${TINT}" stroke="${LINE}" stroke-width="${(5 / k).toFixed(2)}"/>` : "";
  return svg("#e9ede2", world(v, p.under + p.over + lit) + names + tag((says[0].x0 + says[0].x1) / 2, H - 52, where, 30, SOFT) + mark.body);
}

/** The campus map under every walk: shapes with their boxes, drawn in this order. */
export interface Shape { d: string; fill?: string; line?: string; width?: number; box: Box }
export const area = (rings: P[][], fill: string, line?: string): Shape => ({ d: rings.map((r) => path(r)).join(""), fill, line, width: line ? 0.6 : undefined, box: box(rings.flat()) });
export const way = (ps: P[], line: string, width: number): Shape => ({ d: path(ps, false), line, width, box: box(ps) });
export interface Base { shapes: Shape[]; codes: { code: string; at: P }[] }

/** The walk along `ps` between two places, on the map; `min`: about how many minutes. One name alone: the map round that place. */
export function mapSvg(base: Base, ps: P[], names: string[], min?: number): string {
  const b = box(ps), v: View = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, k: Math.min((W - 260) / Math.max(b.x1 - b.x0, 1), (H - 290) / Math.max(b.z1 - b.z0, 1), W / (names.length > 1 ? 330 : 620)) };
  v.z -= 40 / v.k; // the pins stand above their places
  const shapes = base.shapes.filter((s) => sees(v, s.box)).map((s) => `<path d="${s.d}" fill="${s.fill ?? "none"}"${s.line ? ` stroke="${s.line}" stroke-width="${s.width}"` : ""}/>`).join("");
  const walk = names.length > 1 ? ps.map((p) => px(v, p)) : [], ends = names.length > 1 ? [walk[0], walk.at(-1)!] : [px(v, ps[0])];
  const dots = walk.flatMap((p, i) => {
    const q = walk[i + 1] ?? p, n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 8);
    return Array.from({ length: n }, (_, j): P => [p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]);
  });
  const mark = pins(ends, names, 36, dots), taken = [...mark.taken, around(150, H - 20, 300, 40)];
  const says = min ? `About ${min} min walk` : "", w = wide(says, 30) + 33;
  if (min) taken.push(around(W - 28 - w / 2, H - 52, w, 53));
  const codes = base.codes.flatMap((c) => {
    const [x, y] = px(v, c.at), r = around(x, y, wide(c.code, 22) + 6, 26);
    if (r.x0 < 0 || r.x1 > W || r.z0 < 0 || r.z1 > H || taken.some((t) => meets(t, r)) || dots.some((d) => meets(r, around(...d, 14, 14)))) return [];
    taken.push(r);
    return text(x, y, c.code, 22, "#6f6a63");
  }).join("");
  const line = walk.length ? [["#fff", 17], [LINE, 10]].map(([c, s]) => `<path d="${path(walk, false)}" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke="${c}" stroke-width="${s}"/>`).join("") : "";
  return svg("#eef0e8", world(v, shapes) + codes + line + (min ? tag(W - 28 - w / 2, H - 52, says, 30, SOFT) : "") + `<rect y="${H - 34}" width="292" height="34" fill="#ffffffcc"/>${text(12, H - 17, "© OpenStreetMap contributors", 18, SOFT, "start")}` + mark.body);
}
