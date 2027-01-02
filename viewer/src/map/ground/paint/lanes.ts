// Lines and symbols along the roads, from their OSM tags: yellow centre lines, white lane and edge lines, turn arrows, bicycles.
// Where OSM does not say, SEEN (seen.ts) does, read off the aerials. Pure.
import type { Point } from "../../../../../schema/floorplan";
import { SEEN, type Centre } from "./seen.ts";
import { along, arcs, dashes, runs, shift, strip, unit, type Mark, type Tone } from "./stripe.ts";
import { arrow, bike, put, sharrow } from "./symbols.ts";

/** A car road as drawn: OSM id, class, line in world metres, half width (m), one way along the line. */
export interface Way { id: string; cls: string; pts: Point[]; h: number; one: boolean; tags: Record<string, string> }
/** A painted crosswalk or stop bar: lines stop before it. u: across the walk; reach: m kept clear each side of p along u. */
export interface Band { p: Point; u: Point; reach: number; half: number }

export const LINE = 0.13, EDGE = 0.15; // m wide; Calgary paints 0.1, which the map's 6 cm steps would break up
export const DASH: [number, number] = [3, 6]; // m: lane lines on Crowchild Trail and 32 Avenue, off the aerial
const LANE = 3.5, TWIN = 0.3; // m: a lane (osmGround.ts); between the two lines of a double centre line
const SET_BACK = 3, SOLID = 30; // m: lines end this far off a crossing road's kerb; a turn lane's line is solid this far back
const CROSSING = Math.sin(25 * Math.PI / 180), LEAD = 6; // roads meeting flatter than this merge; m from the end of a lane's line to its arrow
const RANK: Record<string, number> = { motorway: 5, trunk: 5, primary: 4, secondary: 4, tertiary: 3, unclassified: 2, residential: 2 };
const rank = (w: Way) => (w.cls.endsWith("_link") ? 1.5 : RANK[w.cls] ?? 1);
const FAST = /^(motorway|trunk)/;
const level = ({ tags }: Way) => Number(tags.layer) || (tags.bridge && tags.bridge !== "no" ? 1 : tags.tunnel && tags.tunnel !== "no" ? -1 : 0);

/** The lanes of a road across it: line offsets (m right of the centre line) and the middle of every lane with its turn. */
export function layout({ h, one, tags }: Pick<Way, "h" | "one" | "tags">) {
  const list = (k: string) => tags[`turn:lanes${k}`]?.split("|");
  const n = Number(tags.lanes) || (one ? Math.max(1, Math.round((2 * h - 1) / LANE)) : 2);
  const f = Number(tags["lanes:forward"]) || list(":forward")?.length, b = Number(tags["lanes:backward"]) || list(":backward")?.length;
  const back = one ? 0 : b ?? (f ? n - f : n % 2 ? null : n / 2);
  if (back === null) return { centre: 0, lines: [], lanes: [], side: (n * LANE) / 2 }; // an odd lane no tag places
  const x = (i: number) => (i - n / 2) * LANE, turns = one ? list("") : undefined;
  const lanes = Array.from({ length: n }, (_, i) => i < back ? { mid: x(i + 0.5), fwd: false, turn: list(":backward")?.[back - 1 - i] ?? "" }
    : { mid: x(i + 0.5), fwd: true, turn: (turns ?? list(":forward"))?.[i - back] ?? "" });
  const lines = Array.from({ length: n - 1 }, (_, i) => i + 1).filter((i) => one || i !== back)
    .map((i) => ({ off: x(i), fwd: i > back, turn: only(lanes[i - 1].turn) !== only(lanes[i].turn) }));
  return { centre: one ? null : x(back), lines, lanes, side: (n * LANE) / 2 };
}
const only = (t: string) => /left|right/.test(t) && !/through|merge/.test(t);

/** How a two-way road's middle is painted. */
export function centreOf({ id, cls, tags, h }: Pick<Way, "id" | "cls" | "tags" | "h">): Centre {
  const seen = SEEN[id]?.centre;
  if (seen) return seen;
  if (tags.lane_markings === "no" || tags.junction) return "none";
  if (tags.lane_markings === "yes" || (RANK[cls] ?? 0) > 2 || (cls === "unclassified" && tags.lanes)) return h > 6 ? "double" : "solid";
  return "none";
}

/** Whether a road's lines may run at a point: off every road that crosses it, joins it or passes over it. */
export function clearOf(ways: Way[], bands: Band[]) {
  const CELL = 25, grid = new Map<string, { w: Way; a: Point; u: Point; l: number }[]>(), near = new Map<string, Band[]>();
  const key = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  const put = <T>(m: Map<string, T[]>, [x0, z0]: Point, [x1, z1]: Point, r: number, v: T) => {
    for (let x = Math.floor((Math.min(x0, x1) - r) / CELL); x <= Math.floor((Math.max(x0, x1) + r) / CELL); x++)
      for (let z = Math.floor((Math.min(z0, z1) - r) / CELL); z <= Math.floor((Math.max(z0, z1) + r) / CELL); z++) {
        const k = `${x},${z}`;
        (m.get(k) ?? m.set(k, []).get(k)!).push(v);
      }
  };
  for (const w of ways) w.pts.slice(1).forEach((b, i) => put(grid, w.pts[i], b, w.h + SET_BACK, { w, a: w.pts[i], u: unit(w.pts[i], b), l: Math.hypot(b[0] - w.pts[i][0], b[1] - w.pts[i][1]) }));
  for (const b of bands) put(near, b.p, b.p, b.half + b.reach, b);
  // the roads that carry straight on from each end of a road: the same road, cut in two in OSM
  const ends = new Map<string, { w: Way; out: Point }[]>(), id = (p: Point) => p.map((v) => v.toFixed(2)).join();
  for (const w of ways) for (const l of [w.pts, [...w.pts].reverse()]) (ends.get(id(l[0])) ?? ends.set(id(l[0]), []).get(id(l[0]))!).push({ w, out: unit(l[0], l[1]) });
  const same = new Map(ways.map((w) => [w, new Set([w])]));
  for (const e of ends.values()) for (const a of e) for (const b of e) if (a.w !== b.w && a.out[0] * b.out[0] + a.out[1] * b.out[1] < -0.85) same.get(a.w)!.add(b.w);
  return (w: Way, p: Point, u: Point) => {
    for (const { w: o, a, u: v, l } of grid.get(key(...p)) ?? []) {
      const up = level(o) - level(w);
      if (same.get(w)!.has(o) || up < 0 || (!up && rank(o) < Math.min(rank(w), 1.5))) continue;
      const k = Math.max(0, Math.min(l, (p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1])), d = Math.hypot(p[0] - a[0] - v[0] * k, p[1] - a[1] - v[1] * k);
      const cross = !up && Math.abs(u[0] * v[1] - u[1] * v[0]) > CROSSING;
      if (d < o.h + (cross ? SET_BACK : 0) && (up || cross || rank(o) >= rank(w))) return false;
    }
    return !(near.get(key(...p)) ?? []).some((b) => {
      const d: Point = [p[0] - b.p[0], p[1] - b.p[1]], s = d[0] * b.u[0] + d[1] * b.u[1];
      return Math.abs(s) < b.reach && Math.hypot(...d) < b.half + b.reach;
    });
  };
}

/** Every line and symbol painted along the roads. */
export function lanePaint(ways: Way[], bands: Band[]): Mark[] {
  const out: Mark[] = [], clear = clearOf(ways, bands);
  const add = (color: Tone, rings: Point[][]) => { for (const ring of rings) out.push({ ring, color, on: "road" }); };
  for (const w of ways) {
    if (SEEN[w.id]?.plain) continue;
    const { centre, lines, lanes, side } = layout(w), keep = (p: Point, u: Point) => clear(w, p, u);
    const paint = (off: number, color: Tone, wide: number, dash?: [number, number]) => {
      const l = shift(w.pts, off);
      for (const r of runs(l, keep)) for (const d of dash ? dashes(r, dash) : [r]) add(color, strip(l, d, wide));
    };
    const mid = centre === null ? "none" : centreOf(w);
    if (mid !== "none") for (const o of mid === "double" ? [-TWIN / 2, TWIN / 2] : [0]) paint(centre! + o, "yellow", LINE, mid === "broken" ? DASH : undefined);
    if (w.tags.lane_markings === "no") continue;
    for (const { off, fwd, turn } of lines) {
      const l = shift(w.pts, off);
      for (const [a, b] of runs(l, keep)) {
        const len = turn ? Math.min(SOLID, b - a) : 0, solid: [number, number] = fwd ? [b - len, b] : [a, a + len], rest: [number, number] = fwd ? [a, b - len] : [a + len, b];
        if (len) add("white", strip(l, solid, LINE));
        for (const d of dashes(rest, DASH)) add("white", strip(l, d, LINE));
      }
    }
    if (FAST.test(w.cls)) paint(-side - 0.1, "yellow", EDGE), paint(side + 0.1, "white", EDGE);
    for (const { mid: off, fwd, turn } of lanes) {
      const sym = arrow(turn);
      if (!sym) continue;
      const l = shift(w.pts, off), r = runs(l, keep), run = fwd ? r[r.length - 1] : r[0];
      if (!run || run[1] - run[0] < 2 * LEAD) continue;
      for (const back of run[1] - run[0] > 60 ? [LEAD, LEAD + 25] : [LEAD]) {
        const { p, u } = along(l, fwd ? run[1] - back : run[0] + back);
        add("white", put(sym, p, fwd ? u : [-u[0], -u[1]]));
      }
    }
    cycling(w, side, keep).forEach(([color, rings]) => add(color, rings));
  }
  return out;
}

const BIKE_LANE = 1.5, EVERY = 60; // m: width of a painted bike lane; between its symbols
/** Bike lanes (a white line and bicycles beside the kerb) and shared lanes (sharrows), on the sides the tags name. */
function cycling(w: Way, side: number, keep: (p: Point, u: Point) => boolean): [Tone, Point[][]][] {
  const { tags } = w, of = (s: string) => tags[`cycleway:${s}`] ?? tags["cycleway:both"] ?? (w.one && s === "left" ? undefined : tags.cycleway), out: [Tone, Point[][]][] = [];
  for (const [s, sign] of [["right", 1], ["left", -1]] as const) {
    const kind = of(s);
    if (kind !== "lane" && kind !== "shared_lane") continue;
    const edge = Math.max(w.h - 0.4, side), lane = shift(w.pts, sign * (kind === "lane" ? edge - BIKE_LANE / 2 : side - LANE / 2 + 0.6)), line = shift(w.pts, sign * (edge - BIKE_LANE));
    if (kind === "lane") for (const r of runs(line, keep)) out.push(["white", strip(line, r, LINE)]);
    const at = arcs(lane), back = sign < 0 && !w.one;
    for (const [a, b] of runs(lane, keep)) for (let k = a + 8; k < b - 4; k += EVERY) {
      const { p, u } = along(lane, k, at);
      out.push(["white", put(kind === "lane" ? bike : sharrow, p, back ? [-u[0], -u[1]] : u)]);
    }
  }
  return out;
}
