// The lines the movers follow, cut from the OSM ground at bake time (bake.ts ships them in osm.bin) and handed over by
// map/dressing.ts once osm.bin is read. Pure (no three.js), as bake.ts runs it.
import { lineWidth, project, type OsmGround } from "../../map/ground/osmGround.ts";
import { nearestArc, path, sample } from "./path.ts";

/** A track as flat x, z (m) in the direction trains run; stops: arc distances (m) of the stations a train's middle halts at. */
export interface Track { pts: number[]; stops: number[] }
/** Road centrelines as flat x, z by OSM highway class, w: width (m); bus: a bus route runs on it (cars keep to its inner lane);
 *  oneway: drawn the way traffic runs. */
export interface Road { hw: string; w: number; pts: number[]; bus?: 1; oneway?: 1 }
/** A bus route: ways of one class chained end to end, flat x, z; the stops a bus halts at (arc distances, m) going there
 *  (stops right of the line) and coming back (left of it, measured from the far end). */
export interface BusLine { hw: string; w: number; pts: number[]; there: number[]; back: number[] }
export interface MoverLines { rail: Track[]; roads: Road[]; bus?: BusLine[] }

/** Red Line ways between University and Brentwood, one per direction, each drawn the way its trains run; chained on at shared ends. */
const SEEDS = ["way/1225411182", "way/1225411181"];
const STOPS = ["University", "Brentwood"];
const DRIVEN = new Set(["trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "trunk_link", "primary_link", "secondary_link", "tertiary_link"]);
const ROADS_R = 1500, RAIL_R = 2500; // m round the world origin (main campus)
const MIN_ROAD = 40; // m: shorter rail and bus runs are not worth a mover
const BUSSED = new Set(["trunk", "primary", "secondary", "tertiary", "unclassified"]); // residential: too narrow beside cars
const STOP_R = 6, MIN_BUS = 300, RAMP = 80, STOP_GAP = 30; // m: a stop this far past the kerb is the road's; shortest route; no stop
// this near a route end (path.ts schedule's ramp) or nearer another stop

/** m off the centre line: a bus keeps to the kerb lane, cars on its road to an inner lane clear of it (bus 2.6 m wide, cars to
 *  2.1 m, mirrors aside); on a narrow road with cars the bus rides a little over the kerb line. */
const CAR_IN = 1.05, BUS_HALF = 1.29;
export const busLane = (hw: string, w: number) => Math.max(w / 2 - BUS_HALF - 0.05, DRIVEN.has(hw) ? CAR_IN + 2.4 : 0);
/** A narrow one-way carriageway pulls cars in from the kerb (they still drive it both ways, see traffic.ts). */
export const carLane = (hw: string, w: number, bus?: 1) => Math.max(CAR_IN, Math.min(1.8, w / 2 - CAR_IN - 0.1, bus ? busLane(hw, w) - 2.4 : 1.8));

type Line = OsmGround["lines"][number] & { osm?: string };
const r1 = (v: number) => Math.round(v * 10) / 10;
const flat = (pts: number[][]) => pts.flatMap(([x, z]) => [r1(x), r1(z)]);

/** The seed way with the rail ways that continue it end to end, both ways; at a switch, the straightest. */
export function chain(seed: Line, rails: Line[], both = false): number[][] {
  const used = new Set([seed]);
  const dir = (a: number[], b: number[]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  /** The unused way that has its first point at p (dir d) and heads most along d; the line reversed when !fwd, either way round
   *  when both (roads are drawn either way). */
  const next = (p: number[], d: number[], fwd: boolean) => {
    let best: { w: Line; pts: number[][]; dot: number } | null = null;
    for (const w of rails) {
      if (used.has(w)) continue;
      for (const pts of both ? [w.line, [...w.line].reverse()] : [fwd ? w.line : [...w.line].reverse()]) {
        if (pts[0].join() !== p.join()) continue;
        const e = dir(pts[0], pts[1]), dot = e[0] * d[0] + e[1] * d[1];
        if (dot > 0 && (!best || dot > best.dot)) best = { w, pts, dot };
      }
    }
    if (best) used.add(best.w);
    return best?.pts;
  };
  let line = [...seed.line];
  for (let n; (n = next(line[line.length - 1], dir(line[line.length - 2], line[line.length - 1]), true)); ) line.push(...n.slice(1));
  for (let n; (n = next(line[0], dir(line[1], line[0]), false)); ) line = [...n.slice(1).reverse(), ...line];
  return line;
}

/** Runs of consecutive points within r of the origin, at least min m long. */
export function within(pts: number[][], r: number, min = MIN_ROAD): number[][][] {
  const runs: number[][][] = [[]];
  for (const p of pts) {
    if (Math.hypot(p[0], p[1]) <= r) runs[runs.length - 1].push(p);
    else if (runs[runs.length - 1].length) runs.push([]);
  }
  return runs.filter((run) => run.length > 1 && path(run.flat()).len >= min);
}

export function moverLines(doc: OsmGround): MoverLines {
  const lines = doc.lines as Line[], rails = lines.filter((l) => l.kind === "rail");
  const rail = SEEDS.flatMap((id) => {
    const seed = rails.find((l) => l.osm === id);
    if (!seed) return [];
    // shortcut: cut to RAIL_R by its longest run; trains pop in and out at its ends, out where the map thins
    const run = within(chain(seed, rails).map(project), RAIL_R).sort((a, b) => b.length - a.length)[0];
    if (!run) return [];
    const pts = flat(run), p = path(pts);
    const stops = doc.stations.filter((s) => STOPS.includes(s.name ?? "")).map((s) => nearestArc(p, ...project(s.at)))
      .filter((n) => n.d < 40).map((n) => r1(n.s)).sort((a, b) => a - b);
    return [{ pts, stops }];
  });
  const { bus, on } = busLines(lines, doc.stops.map((s) => project(s.at)));
  const roads = lines.filter((l) => l.kind === "road" && DRIVEN.has(l.highway ?? ""))
    // every piece, however short: traffic's graph (graph.ts) needs them to join the roads up
    .flatMap((l) => within(l.line.map(project), ROADS_R, 0).map((run): Road => ({ hw: l.highway!, w: lineWidth(l), pts: flat(run), ...(on.has(l) && { bus: 1 as const }), ...(l.oneway && { oneway: 1 as const }) })));
  return { rail, roads, bus };
}

/** Bus routes on the roads that pass the stops: each way with a stop at its kerb, chained on through ways of its class (none
 *  shared by two routes) and cut to ROADS_R. on: the ways they cover.
 *  shortcut: osm_ground.json has no route relations, so these follow the stops, not Calgary Transit's real routes; fetch
 *  route=bus relations in scripts/fetch_osm.py to run the real ones */
export function busLines(lines: Line[], stops: number[][]) {
  const ways = lines.filter((l) => l.kind === "road" && BUSSED.has(l.highway ?? "")), bus: BusLine[] = [];
  const used = new Set<Line>(), on = new Set<Line>();
  const paths = new Map(ways.map((w) => [w, path(flat(w.line.map(project)))]));
  const near = stops.filter((p) => Math.hypot(p[0], p[1]) <= ROADS_R).map((p) => {
    const best = ways.map((w) => ({ w, d: nearestArc(paths.get(w)!, p[0], p[1]).d })).sort((a, b) => a.d - b.d)[0];
    return { p, w: best && best.d < lineWidth(best.w) / 2 + STOP_R ? best.w : undefined };
  });
  for (const seed of new Set(near.map((n) => n.w))) {
    if (!seed || used.has(seed)) continue;
    const mine = ways.filter((w) => w.highway === seed.highway && !used.has(w)), line = chain(seed, mine, true);
    const keys = new Set(line.map((q) => q.join()));
    const covered = mine.filter((w) => keys.has(w.line[0].join()) && keys.has(w.line[w.line.length - 1].join()));
    covered.forEach((w) => used.add(w));
    const run = within(line.map(project), ROADS_R).sort((a, b) => b.length - a.length)[0];
    if (!run) continue;
    const pts = flat(run), p = path(pts), o = [0, 0, 0, 0], there: number[] = [], back: number[] = [];
    for (const { p: [x, z], w } of near) {
      if (!covered.includes(w!)) continue;
      const { s } = nearestArc(p, x, z);
      sample(p, s, o);
      // right of travel (dx, dz) is (-dz, dx)
      if ((z - o[1]) * o[2] - (x - o[0]) * o[3] >= 0) there.push(s);
      else back.push(p.len - s);
    }
    const keep = (ss: number[]) => ss.sort((a, b) => a - b).filter((s) => s > RAMP && s < p.len - RAMP)
      .filter((s, i, a) => i === 0 || s - a[i - 1] > STOP_GAP).map(r1);
    const route = { hw: seed.highway!, w: lineWidth(seed), pts, there: keep(there), back: keep(back) };
    if (p.len < MIN_BUS || !(route.there.length + route.back.length)) continue;
    bus.push(route);
    covered.forEach((w) => on.add(w));
  }
  return { bus, on };
}

/** osm.bin's lines, once map/dressing.ts has read it (never, without the map). */
let got: (l: MoverLines) => void;
export const mapLines = new Promise<MoverLines>((r) => (got = r));
export const gotLines = (l: MoverLines | undefined) => l && got(l);
