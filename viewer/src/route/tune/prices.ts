// What the fine tunes past inside or outside, stairs and rooms add to a walk (nav.ts prices an edge from them): each is so many
// metres an edge costs more while its slider is at 100%. Added, not multiplied, so several on Never still cost far less than a card door.
import type { NavEdge, NavGraph, OsmTags } from "../../../../schema/floorplan";
import { CARS, rough, signals, WALKWAY } from "../ground.ts";
import type { Prefs } from "../nav.ts";

export type Tune = Exclude<keyof Prefs, "outdoor" | "stairs" | "rooms">;
export const TUNES: Tune[] = ["climb", "elevators", "inout", "unproven", "crossings", "roads", "rough", "unlit"];
/** Metres one of each counts as at 100%, a guess like nav.ts's own: a storey climbed on foot, an elevator ride (about what one costs with
 *  nothing avoided), a door in or out of a building, a road crossed (half with signals). The other tunes go by length. */
export const UNIT = { climb: 40, elevators: 50, inout: 25, crossings: 30 };
/** Never is this many times 100%, not Infinity: there is always a route. */
const NEVER = 25;

/** What of a graph the tunes go by, as nav.ts has it: `d` 0 walks edge i from -> to, 1 back. */
interface Known {
  nav: NavGraph; ends: number[][]; tags: (OsmTags | undefined)[]; storey: number;
  /** A walk into or out of an elevator car; a building's outside door. */
  lift: boolean[]; isExit: boolean[];
  /** Metres that way costs more for a door or corridor no source shows to be public, already in its price once. */
  unproven: (d: number, i: number) => number;
  /** World y of an outdoor node. */
  height: (n: NavGraph["nodes"][number]) => number;
}

/** extra(d, i, p): metres edge i costs more that way on p. */
export function tuning({ nav, ends, tags, storey, lift, isExit, unproven, height }: Known) {
  let y: number[] | undefined, over: number[] | undefined;
  const outside = (v: number) => nav.nodes[v].floorId === "outdoor";
  const rise = (e: NavEdge, [a, b]: number[]) => {
    if (e.kind === "elevator") return 0;
    if (e.rise !== undefined || e.kind === "stair") return e.rise ?? storey;
    if (!outside(a) || !outside(b)) return 0;
    y ??= nav.nodes.map((n) => (n.floorId === "outdoor" ? height(n) : 0));
    return y[b] - y[a];
  };
  /** Per node, the metres crossing the road there counts as: at a mapped crossing, or where a walkway meets a road that is no driveway. */
  const crossed = () => {
    const road = new Set(ends.flatMap((e, i) => (CARS.has(tags[i]?.highway ?? "") && tags[i]!.highway !== "service" ? e : [])));
    return nav.nodes.map(({ osm }, v) => (osm?.highway === "crossing" || road.has(v) ? UNIT.crossings * (osm && signals(osm) ? 0.5 : 1) : 0));
  };
  const metres: Record<Tune, (d: number, i: number) => number> = {
    climb: (d, i) => (UNIT.climb / storey) * Math.max(0, rise(nav.edges[i], ends[i]) * (d ? -1 : 1)),
    elevators: (_, i) => (lift[i] ? UNIT.elevators / 2 : 0), // in and out
    inout: (_, i) => (isExit[i] ? UNIT.inout : 0),
    unproven,
    // half on the walk to the middle of the road, half on the walk from it
    crossings: (_, i) => (WALKWAY.has(tags[i]?.highway ?? "") ? ends[i].reduce((m, v) => m + (over ??= crossed())[v] / 2, 0) : 0),
    roads: (_, i) => (CARS.has(tags[i]?.highway ?? "") ? nav.edges[i].meters : 0),
    rough: (_, i) => (rough(tags[i]) || tags[i]?.informal === "yes" ? nav.edges[i].meters : 0),
    unlit: (_, i) => (tags[i] && tags[i]!.lit !== "yes" ? nav.edges[i].meters : 0),
  };
  const made: Partial<Record<Tune, Float32Array[]>> = {}; // each worked out once, when first used
  const of = (key: Tune) => (made[key] ??= [0, 1].map((d) => Float32Array.from(nav.edges, (_, i) => metres[key](d, i))));
  return (d: number, i: number, p: Prefs) => {
    let m = 0;
    for (const key of TUNES) if (p[key]) m += Math.min(p[key], NEVER) * of(key)[d][i];
    return m;
  };
}
