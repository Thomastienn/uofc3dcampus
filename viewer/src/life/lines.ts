// The lines the movers follow, cut from the OSM ground at bake time (bake.ts ships them in osm.bin) and handed over by
// map/dressing.ts once osm.bin is read. Pure (no three.js), as bake.ts runs it.
import { project, type OsmGround } from "../map/osmGround.ts";
import { nearestArc, path } from "./path.ts";

/** A track as flat x, z (m) in the direction trains run; stops: arc distances (m) of the stations a train's middle halts at. */
export interface Track { pts: number[]; stops: number[] }
/** Road centrelines as flat x, z by OSM highway class. */
export interface Road { hw: string; pts: number[] }
export interface MoverLines { rail: Track[]; roads: Road[] }

/** Red Line ways between University and Brentwood, one per direction, each drawn the way its trains run; chained on at shared ends. */
const SEEDS = ["way/1225411182", "way/1225411181"];
const STOPS = ["University", "Brentwood"];
const DRIVEN = new Set(["trunk", "primary", "secondary", "tertiary", "residential"]);
const ROADS_R = 1500, RAIL_R = 2500; // m round the world origin (main campus)
const MIN_ROAD = 40; // m: shorter pieces are not worth a car

type Line = OsmGround["lines"][number] & { osm?: string };
const r1 = (v: number) => Math.round(v * 10) / 10;
const flat = (pts: number[][]) => pts.flatMap(([x, z]) => [r1(x), r1(z)]);

/** The seed way with the rail ways that continue it end to end, both ways; at a switch, the straightest. */
export function chain(seed: Line, rails: Line[]): number[][] {
  const used = new Set([seed]);
  const dir = (a: number[], b: number[]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  /** The unused way that has its first point at p (dir d) and heads most along d; the line reversed when !fwd. */
  const next = (p: number[], d: number[], fwd: boolean) => {
    let best: { w: Line; pts: number[][]; dot: number } | null = null;
    for (const w of rails) {
      const pts = fwd ? w.line : [...w.line].reverse();
      if (used.has(w) || pts[0].join() !== p.join()) continue;
      const e = dir(pts[0], pts[1]), dot = e[0] * d[0] + e[1] * d[1];
      if (dot > 0 && (!best || dot > best.dot)) best = { w, pts, dot };
    }
    if (best) used.add(best.w);
    return best?.pts;
  };
  let line = [...seed.line];
  for (let n; (n = next(line[line.length - 1], dir(line[line.length - 2], line[line.length - 1]), true)); ) line.push(...n.slice(1));
  for (let n; (n = next(line[0], dir(line[1], line[0]), false)); ) line = [...n.slice(1).reverse(), ...line];
  return line;
}

/** Runs of consecutive points within r of the origin, at least MIN_ROAD long. */
export function within(pts: number[][], r: number): number[][][] {
  const runs: number[][][] = [[]];
  for (const p of pts) {
    if (Math.hypot(p[0], p[1]) <= r) runs[runs.length - 1].push(p);
    else if (runs[runs.length - 1].length) runs.push([]);
  }
  return runs.filter((run) => run.length > 1 && path(run.flat()).len >= MIN_ROAD);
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
  const roads = lines.filter((l) => l.kind === "road" && DRIVEN.has(l.highway ?? ""))
    .flatMap((l) => within(l.line.map(project), ROADS_R).map((run) => ({ hw: l.highway!, pts: flat(run) })));
  return { rail, roads };
}

/** osm.bin's lines, once map/dressing.ts has read it (never, without the map). */
let got: (l: MoverLines) => void;
export const mapLines = new Promise<MoverLines>((r) => (got = r));
export const gotLines = (l: MoverLines | undefined) => l && got(l);
