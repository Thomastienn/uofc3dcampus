// Where the kerbs run: the asphalt's outline (paved.ts) sampled every few steps, each with the kerb's height there (none at a path's
// mouth, a crossing, a rail, a bridge) and what lies behind it. Pure; run by the bake alone.
import type { Point } from "../../../../../schema/floorplan";
import { inside } from "../../../geometry.ts";
import { colorOf, lifted, MAP_KINDS, project, type OsmGround } from "../osmGround.ts";
import { PAVING } from "../outdoor.ts";
import { segDist, type Seg } from "../placing.ts";
import { LAND } from "../terrain.ts";
import { cells, cosTo, nearLines, segBox, segsOf, type Line } from "./paved.ts";

/** A point of a kerb. p on the asphalt's edge; n outward, over 1 long at a corner; s metres along; full 1 a whole kerb, 0 flush;
 *  base the asphalt's height over the terrain; behind the fill at its back: its height and colour, how far the bank up to the kerb reaches (w),
 *  how near a kerb it is at BANK of that way (off, 0..1 of the way down to the fill), and the least height it ends at. */
export interface Spot { p: Point; n: Point; s: number; full: number; base: number; behind: { y: number; color: number; w: number; off: number[]; end: number } }

const REACH = 900, STEP = 0.4; // m round the world origin that has kerbs; m between spots
const WING = 1.1, SHY = 0.25; // m a kerb takes to come down beside a mouth; m a mouth is wider than its path
const LAWN = 1.9, WALK = 1.1; // m the bank behind a kerb reaches over a lawn, over paving
export const BANK = [0.4, 0.72, 1]; // where a bank's cross-section bends, share of its reach
export const STONE = 0.16; // m: a kerb's width
const FREE = /^(motorway|trunk)/; // roads with a shoulder, not a kerb; nor has an alley one
const HARD = new Set(["path", "plaza", "platform", "island", "parking", "road"]);

/** The topmost fill at a point, asphalt left out (it ends at the kerb). */
function fills(doc: Pick<OsmGround, "areas">, lines: Line[]) {
  const areas = doc.areas.filter((a) => a.kind !== "parking" && a.kind !== "road").map((a) => ({ a, rings: a.rings.map((r) => r.map(project)), y: MAP_KINDS[a.kind].y, color: PAVING[a.osm ?? ""] ?? colorOf(a) }));
  const areaAt = cells(areas, ({ rings }) => { const r = rings.flat(); return [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))]; }); // all rings: a square in parts may have a small one first
  const paths = lines.filter((l) => l.kind === "path").flatMap((l) => segsOf([l]).map((s) => ({ s, y: l.crossing ? MAP_KINDS.road.y - 0.01 : MAP_KINDS.path.y, color: colorOf(l) })));
  const pathAt = cells(paths, ({ s }) => segBox(s));
  return (p: Point) => {
    let top = { y: LAND, color: MAP_KINDS.grass.color as number, hard: false };
    for (const { a, rings, y, color } of areaAt(p)) if (y > top.y && rings.filter((r) => inside(p, r)).length % 2) top = { y, color, hard: HARD.has(a.kind) };
    for (const { s, y, color } of pathAt(p)) if (y > top.y && segDist(p, s) < s[2]) top = { y, color, hard: true };
    return top;
  };
}

/** Every kerb: runs of spots, the asphalt on the left of travel. shape: paved(). */
export function kerbLines(doc: Pick<OsmGround, "lines" | "areas" | "points" | "homes" | "crossings">, shape: { x: number; y: number }[][]): Spot[][] {
  const lines = nearLines(doc), roads = lines.filter((l) => l.kind === "road"), fill = fills(doc, lines);
  const roadAt = cells(roads.flatMap((l) => segsOf([l]).map((s) => ({ s, none: lifted(l) || FREE.test(l.highway ?? "") || l.tags?.service === "alley" }))), ({ s }) => segBox(s, 2));
  const railAt = cells(segsOf(lines.filter((l) => l.kind === "rail")), (s) => segBox(s, 2)), pathAt = cells(segsOf(lines.filter((l) => l.kind === "path" && !lifted(l))), (s) => segBox(s));
  const homeAt = cells((doc.homes ?? []).map((h) => h.map(project)), (r) => [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))]);
  const raised = (doc.points ?? []).filter((q) => q.tags.kerb === "raised").map((q) => project(q.at));
  /** What stands on the asphalt's edge: a kerb, a mouth, or neither. */
  const what = (p: Point, u: Point) => {
    if (Math.hypot(...p) > REACH || homeAt(p).some((h) => inside(p, h)) || railAt(p).some((s) => segDist(p, s) < s[2] + 0.6)) return "none";
    let best: { d: number; none: boolean } = { d: 0.7, none: false };
    for (const { s, none } of roadAt(p)) { const d = segDist(p, s) - s[2]; if (d < best.d) best = { d, none }; }
    if (best.none) return "none";
    const over = pathAt(p).some((s: Seg) => cosTo(s, u) < 0.75 && segDist(p, s) < s[2] + SHY);
    return over && !raised.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.5) ? "mouth" : "kerb"; // the map says where a kerb stands before a path
  };
  const base = (p: Point) => (roadAt(p).some(({ s }) => segDist(p, s) < s[2] + 1.8) ? MAP_KINDS.road.y : MAP_KINDS.parking.y);
  const edgeAt = cells(shape.flatMap((r) => r.map((a, i): Seg => [[a.x, a.y], [r[(i + 1) % r.length].x, r[(i + 1) % r.length].y], 0])), (s) => segBox(s, LAWN), 8);
  const edge = (q: Point) => edgeAt(q).reduce((m, s) => Math.min(m, segDist(q, s)), LAWN);
  const behind = (p: Point, n: Point): Spot["behind"] => {
    const at = (d: number): Point => [p[0] + n[0] * d, p[1] + n[1] * d], own = fill(at(STONE + 0.1)), far = own.hard ? WALK : LAWN;
    let w = far, end = own.y;
    for (let d = STONE + 0.2; d < far; d += 0.1) {
      const mid = edge(at(d)) < 0.93 * d - 0.02, f = mid ? own : fill(at(d)); // another kerb is nearer: its bank takes over from here
      if (mid || f.color !== own.color || f.y !== own.y) { (w = mid ? d + 0.1 : d), (end = Math.max(f.y, own.y)); break; }
    }
    // the way down goes by the nearest kerb, so the banks of a median or a corner meet at one height
    const off = BANK.map((k) => { const q = at(STONE + (w - STONE) * k); return Math.min(1, Math.max(0, edge(q) - STONE) / (far - STONE)); });
    return { y: own.y, color: own.color, w, off, end: end - 0.005 };
  };
  return shape.flatMap((ring) => {
    if (ring.every(({ x, y }) => Math.hypot(x, y) > REACH)) return [];
    const spots: { p: Point; n: Point; s: number; is: string }[] = [], N = ring.length, un = (a: { x: number; y: number }, b: { x: number; y: number }): Point => { const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.x - a.x) / l, (b.y - a.y) / l]; };
    let s = 0;
    for (let i = 0; i <= N; i++) {
      const a = ring[(i + N - 1) % N], b = ring[i % N], c = ring[(i + 1) % N], u = un(a, b), v = un(b, c), l = Math.hypot(c.x - b.x, c.y - b.y);
      const m: Point = [u[1] + v[1], -u[0] - v[0]], k = 2 / Math.max(1, m[0] ** 2 + m[1] ** 2); // mitred, at most twice as far
      spots.push({ p: [b.x, b.y], n: [m[0] * k, m[1] * k], s, is: what([b.x, b.y], v) });
      if (i < N) for (let q = 1, n = Math.ceil(l / STEP); q < n; q++) { const p: Point = [b.x + ((c.x - b.x) * q) / n, b.y + ((c.y - b.y) * q) / n]; spots.push({ p, n: [v[1], -v[0]], s: s + (l * q) / n, is: what(p, v) }); }
      s += l;
    }
    // metres to the nearest spot with no kerb, along the ring both ways
    const len = s, off = spots.map((q) => (q.is === "kerb" ? Infinity : 0));
    for (const [from, to, dir] of [[0, spots.length * 2, 1], [spots.length * 2 - 1, -1, -1]]) {
      let last = NaN;
      for (let i = from; i !== to; i += dir) { const j = i % spots.length, at = spots[j].s + (i >= spots.length ? len : 0); if (spots[j].is !== "kerb") last = at; else if (!Number.isNaN(last)) off[j] = Math.min(off[j], Math.abs(at - last)); }
    }
    const runs: Spot[][] = [[]];
    spots.forEach(({ p, n, s, is }, i) => {
      if (is === "none") return void (runs.at(-1)!.length && runs.push([]));
      const t = Math.min(1, off[i] / WING);
      runs.at(-1)!.push({ p, n, s, full: t * t * (3 - 2 * t), base: base(p), behind: behind(p, n) });
    });
    return runs.filter((r) => r.length > 2);
  });
}
