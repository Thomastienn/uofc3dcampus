// Buses as part of the traffic: each line's route (lines.ts) as the edges of the road graph (cars/graph.ts) its buses drive, one
// after another, with its stops on them, and a bus as a car that cars/drive.ts moves along with the rest. Pure (no three.js).
import { newCar, type Car, type Trip } from "./cars/drive.ts";
import type { Driver } from "./cars/driver.ts";
import type { Graph } from "./cars/graph.ts";
import type { Road } from "./lines.ts";
import { path } from "./path.ts";

/** The streets as cars/traffic.ts drives them, for buses.ts to put its buses on: the graph (null: not loaded yet), the cars, the buses out, and
 *  how far the frame drawn lies from the step before the last to the last (0..1). */
export const street = { g: null as Graph | null, cars: [] as Car[], buses: [] as Car[], f: 1 };

/** A bus's driver: steady, in no hurry, and never one to lose a gap by looking away. */
const DRIVER: Driver = { T: 1.8, s0: 2.5, a: 1.2, b: 1.6, v0: 0.92, react: 0.8, amber: 3.5, lat: 1.8, drift: 0.2, gap: 5, pause: 1.5, jerk: 1.4, short: 0.5, kind: 0.7, doze: 0 };

const bit = (p: number[], i: number) => `${p[i]},${p[i + 1]},${p[i + 2]},${p[i + 3]}`;
/** The stretches of the bus lines (flat x, z) that no road of roads covers: bus-only roads, two-way where lines run both ways. */
export function busways(lines: number[][], roads: Road[]): Road[] {
  const have = new Set<string>(), run = new Set<string>(), out: Road[] = [];
  const back = (p: number[], i: number) => `${p[i + 2]},${p[i + 3]},${p[i]},${p[i + 1]}`;
  for (const { pts: p, oneway } of roads) for (let i = 0; i + 3 < p.length; i += 2) {
    have.add(bit(p, i));
    if (!oneway) have.add(back(p, i));
  }
  for (const p of lines) for (let i = 0; i + 3 < p.length; i += 2) run.add(bit(p, i));
  for (const p of lines) for (let i = 0, r: Road | null = null; i + 3 < p.length; i += 2) {
    if (have.has(bit(p, i))) {
      r = null;
      continue;
    }
    const two = run.has(back(p, i));
    have.add(bit(p, i));
    if (two) have.add(back(p, i));
    if (!r || two === !!r.oneway) out.push((r = { hw: "busway", w: two ? 7 : 4.5, pts: [p[i], p[i + 1]], ...(!two && { oneway: 1 }) }));
    r.pts.push(p[i + 2], p[i + 3]);
  }
  return out;
}

/** A line's route on graph g: the edges in order, where on each its stops are, and how far along the line each edge starts (m). */
export interface Route { way: number[]; from: number[]; stops: number[][] }
const maps = new WeakMap<Graph, Map<string, [number, number]>>();
export function routeOf(g: Graph, pts: number[], stops: number[]): Route {
  let at = maps.get(g);
  if (!at) {
    maps.set(g, (at = new Map()));
    g.edges.forEach((e, k) => { for (let i = 0; i + 3 < e.p.pts.length; i += 2) at!.set(bit(e.p.pts, i), [k, e.p.cum[i / 2]]); });
  }
  const r: Route = { way: [], from: [], stops: [] }, { cum } = path(pts);
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const hit = at.get(bit(pts, i));
    if (!hit) continue;
    const start = cum[i / 2] - hit[1];
    if (hit[0] !== r.way.at(-1) || Math.abs(start - r.from.at(-1)!) > 1) r.way.push(hit[0]), r.from.push(start), r.stops.push([]);
    for (const s of stops) if (s >= cum[i / 2] && s < cum[i / 2 + 1]) r.stops.at(-1)!.push(s - start);
  }
  return r;
}

/** A bus len m long over its axles base m apart, the front one nose m ahead of its middle, s m along its route. */
export function newBus(g: Graph, { way, from, stops }: Route, s: number, len: number, base: number, nose: number, rank: number): Car {
  let k = 0;
  while (k + 1 < way.length && from[k + 1] <= s) k++;
  const trip: Trip = { way, stops, k, done: s - from[k], left: 0 };
  return newCar({ e: way[k], n: way[k + 1] ?? -1, on: way.slice(k + 2, k + 9), p: way[k - 1] ?? -1, pp: way[k - 2] ?? -1, s: Math.min(g.edges[way[k]].p.len, Math.max(0, s - from[k])),
    v: 5, rank, len, half: 1.3, base, nose, trip, d: DRIVER });
}

/** The ones of cars that stand where bus b is put: on its edge, less than their lengths apart. */
export const under = (b: Car, cars: Car[]) => cars.filter((c) => c.e === b.e && Math.abs(c.s - b.s) < (c.len + b.len) / 2);
