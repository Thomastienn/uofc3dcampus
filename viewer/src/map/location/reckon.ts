// Indoor dead reckoning on the nav graph: from a known node (the door walked in by, or a room the user says they are at),
// each detected step moves the spot along the walk edges of that floor, and turns (gyro yaw) pick the branch.
// Indoor fixes are 15-40 m off, so they do not move the spot. Pure (no DOM): floorWatch.ts feeds it.
// Evidence and limits: docs/research/indoor-position.md. Every constant below is a guess until tuned on recorded walks.
import type { NavGraph } from "../../../../schema/floorplan";

export const STEP_M = 0.7; // shortcut: one step length for everyone (measured mean 0.73 m), fit it per walker if recorded walks drift
const TURN_DEG = 50; // heading this far off the edge walked: the walker turned off it
const MATCH_DEG = 35; // an edge within this of the heading is one they could have turned onto
const PULL = 0.1; // each step along an edge pulls the heading this share of the way to its bearing: gyro drift, bends in the drawn line
const REACH_M = 4, REACH_PER_M = 0.08, REACH_MAX_M = 12; // how far along the graph a turn may be from the spot: step length error grows with the walk since the last turn
const ERR_M = 2, ERR_PER_M = 0.05, ERR_MAX_M = 15; // the spot's error radius: at the start, and per metre walked
const CLIMB_ERR_M = 5; // ...and after a stair or elevator: steps on the flights were counted as walking, and which shaft is a guess
const LOST_M = 15; // walked this far with no edge that way: the spot is wrong
const CLIMB_M = 25; // an elevator this far from the spot can be the one ridden

/** A walk edge one way: metres, and compass bearing in degrees (world x east, z south); NaN for two nodes at one point. */
interface Arc {
  from: string;
  to: string;
  len: number;
  bearing: number;
}
export interface ReckonGraph {
  at: Map<string, { x: number; z: number; floorId: string }>;
  out: Map<string, Arc[]>;
  /** Stair and elevator edges both ways, by node id. */
  shafts: Map<string, { to: string; kind: "stair" | "elevator" }[]>;
}
/** Where the walker is reckoned to be; accuracy is the error radius, metres, as a fix gives it (about 68%). */
export interface Spot {
  x: number;
  z: number;
  floorId: string;
  accuracy: number;
}

/** A building's graph (scripts/build_graph.py) as the reckoner walks it; edges to another building's nodes are left out. */
export function reckonGraph(g: NavGraph): ReckonGraph {
  const at = new Map(g.nodes.map((n) => [n.id, { x: n.point[0], z: n.point[1], floorId: n.floorId }]));
  const out = new Map<string, Arc[]>(), shafts: ReckonGraph["shafts"] = new Map();
  const push = <T>(m: Map<string, T[]>, k: string, v: T) => void (m.get(k) ?? m.set(k, []).get(k)!).push(v);
  for (const e of g.edges) {
    const a = at.get(e.from), b = at.get(e.to);
    if (!a || !b) continue;
    if (e.kind === "stair" || e.kind === "elevator") (push(shafts, e.from, { to: e.to, kind: e.kind }), push(shafts, e.to, { to: e.from, kind: e.kind }));
    if (e.kind !== "walk" || e.cut || a.floorId !== b.floorId) continue; // a step across a hall is matched to its corridors: crossing walks would blur the turns
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    const bearing = len < 0.05 ? NaN : (Math.atan2(dx, -dz) * 180) / Math.PI;
    push(out, e.from, { from: e.from, to: e.to, len, bearing });
    push(out, e.to, { from: e.to, to: e.from, len, bearing: bearing + 180 });
  }
  return { at, out, shafts };
}

/** Signed turn from bearing a to b, degrees in (-180, 180]; NaN when either is. */
const turn = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;
const off = (a: number, b: number) => Math.abs(turn(a, b));

/** The graph node nearest (x, z) on a floor that has a walk edge, within max metres. */
export function nearestNode(g: ReckonGraph, floorId: string, x: number, z: number, max = Infinity) {
  let best: string | null = null, bd = max;
  for (const [id, n] of g.at) {
    const d = Math.hypot(n.x - x, n.z - z);
    if (n.floorId === floorId && d <= bd && g.out.has(id)) (best = id), (bd = d);
  }
  return best;
}

export function reckoner(g: ReckonGraph) {
  /** The spot: d metres along arc, or standing at node when arc is null. */
  let node: string | null = null, arc: Arc | null = null, d = 0;
  /** Estimated walking bearing (null: unknown), and the gyro yaw it was last moved by. */
  let heading: number | null = null, lastYaw: number | null = null;
  /** Metres walked since the start, since the last turn found on the graph, and with no edge to walk. */
  let walked = 0, since = 0, held = 0, base = ERR_M;

  const arcs = (n: string) => g.out.get(n) ?? [];

  /** The arc nearest along the graph (within reach of the spot) that runs the way the walker is heading. Arcs leading
   *  back to the spot are not turns: they are the way it came. */
  function seek(h: number): Arc | null {
    const reach = Math.min(REACH_M + REACH_PER_M * since, REACH_MAX_M);
    const seen = new Map<string, number>();
    const todo: [string, number, string | null][] = arc ? [[arc.to, arc.len - d, arc.from], [arc.from, d, arc.to]] : [[node!, 0, null]];
    let best: Arc | null = null, bestAt = Infinity;
    while (todo.length) {
      todo.sort((p, q) => q[1] - p[1]);
      const [n, c, back] = todo.pop()!;
      if (c > reach || c > bestAt || (seen.get(n) ?? Infinity) <= c) continue;
      seen.set(n, c);
      for (const a of arcs(n)) {
        if (a.to === back) continue;
        if (off(h, a.bearing) <= MATCH_DEG && (c < bestAt || off(h, a.bearing) < off(h, best!.bearing))) (best = a), (bestAt = c);
        todo.push([a.to, c + a.len, n]);
      }
    }
    return best;
  }

  /** The way on from a node: the arc closest to the heading, if any runs roughly that way. */
  function onward(n: string, h: number) {
    const a = arcs(n).filter((x) => off(h, x.bearing) <= TURN_DEG).sort((x, y) => off(h, x.bearing) - off(h, y.bearing))[0];
    return a ?? null;
  }

  function spot(): Spot | null {
    if (node === null) return null;
    const a = g.at.get(arc ? arc.from : node)!, b = arc ? g.at.get(arc.to)! : a, k = arc && arc.len ? d / arc.len : 0;
    const accuracy = Math.min(base + ERR_PER_M * walked + held, ERR_MAX_M);
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, floorId: a.floorId, accuracy };
  }

  function start(id: string, err = ERR_M) {
    if (!g.at.has(id)) return (node = null), null;
    (node = id), (arc = null), (d = 0), (heading = null), (lastYaw = null), (walked = since = held = 0), (base = err);
    return spot();
  }

  return {
    /** Stand at a node (err: how far off that may be, metres), the walking bearing unknown: the first step takes its one
     *  edge, or the one the compass points along. Null: no such node. */
    start,
    spot,

    /** One step. yaw: gyro turn so far, degrees, counter-clockwise from above (motion.ts), null without a gyro;
     *  compass: the phone's compass heading, used only while the walking bearing is unknown. Null: not started, or lost. */
    step(yaw: number | null, compass: number | null): Spot | null {
      if (node === null) return null;
      if (heading !== null && yaw !== null && lastYaw !== null) heading -= yaw - lastYaw;
      if (yaw !== null) lastYaw = yaw;
      walked += STEP_M;

      let next: Arc | null = arc;
      if (!arc && heading === null) {
        // which way from here is not known: a dead end leaves one way, else the compass picks, and the map then sets the bearing
        const ways = arcs(node).filter((a) => !Number.isNaN(a.bearing));
        next = ways.length === 1 ? ways[0] : compass === null ? null : ways.sort((x, y) => off(compass, x.bearing) - off(compass, y.bearing))[0] ?? null;
        if (next) heading = next.bearing;
      } else if (!arc) next = onward(node, heading!) ?? seek(heading!);
      else if (heading !== null && off(heading, arc.bearing) > 180 - MATCH_DEG) {
        // turned back: the same edge the other way, from the same point
        next = arcs(arc.to).find((a) => a.to === arc!.from)!;
        d = arc.len - d;
      } else if (heading !== null && off(heading, arc.bearing) > TURN_DEG) {
        next = seek(heading);
        if (next) (d = 0), (since = 0); // a turn is a landmark: the spot is at that corner now
      }
      if (!next) {
        // waiting at a stair is climbing it, not being lost (7 shaft nodes in the data have no walk edge: no way on, so lost)
        if (arc || !g.shafts.has(node) || !arcs(node).length) held += STEP_M;
        return held > LOST_M ? ((node = null), null) : spot();
      }
      if (!arc || next !== arc) (arc = next), (node = arc.from);
      held = 0;
      since += STEP_M;
      d += STEP_M;
      while (arc && d >= arc.len) {
        const on: Arc | null = heading === null ? null : onward(arc.to, heading);
        if (on) (d -= arc.len), (arc = on), (node = arc.from);
        else (node = arc.to), (arc = null), (d = 0); // a dead end or a corner not turned yet: wait there
      }
      if (arc && heading !== null && !Number.isNaN(arc.bearing)) heading += PULL * turn(heading, arc.bearing);
      return spot();
    },

    /** A stair bout or an elevator ride: to the end, on the tracked floor (the same one when the way up or down is not
     *  known), of the stair or elevator nearest the spot. Null, and the spot stays: none within `within` metres. */
    climb(floorId: string, kind: "stair" | "elevator", within = CLIMB_M): Spot | null {
      const s = spot();
      if (!s) return null;
      const near = [...g.shafts].filter(([, es]) => es.some((e) => e.kind === kind)).map(([id]) => [id, g.at.get(id)!] as const)
        .filter(([, n]) => n.floorId === s.floorId).map(([id, n]) => [id, Math.hypot(n.x - s.x, n.z - s.z)] as const)
        .filter(([, m]) => m <= within).sort((p, q) => p[1] - q[1]);
      for (const [from] of near) {
        const seen = new Set<string>(), todo = [from];
        while (todo.length) {
          const id = todo.pop()!;
          if (seen.has(id)) continue;
          seen.add(id);
          if (g.at.get(id)!.floorId === floorId) return start(id, CLIMB_ERR_M); // people turn in elevators and on landings: the bearing is unknown again
          for (const e of g.shafts.get(id) ?? []) if (e.kind === kind) todo.push(e.to);
        }
      }
      return null;
    },
  };
}
