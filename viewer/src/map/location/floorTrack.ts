// Walk-in floor tracking: which building and floor the user is on, from GPS fixes plus elevator and stair events
// (motion.ts). Anchored at the entrance they walk in by, then moved only along the stairs and elevators in our graph.
// Pure (no DOM): floorWatch.ts feeds it. Evidence and limits: docs/research/floor-detection.md.
import type { NavGraph } from "../../../../schema/floorplan";
import type { Position } from "./gps";

type Pt = [number, number];
export type Fix = Pick<Position, "x" | "z" | "accuracy" | "timestamp" | "floorLevel">;

/** One floor: order as in campus.json (B1 = -1, F01 = 1), y metres above the building's ground floor (layout.json). */
export interface TrackFloor {
  id: string;
  order: number;
  y: number;
}
interface Shaft {
  to: string;
  floorId: string;
  kind: "stair" | "elevator";
  /** Metres up from this node to `to`. */
  rise: number;
}
/** What the tracker knows of a building: footprint (world [x, z] ring), floors, entrances, and stair and elevator nodes. */
export interface TrackBuilding {
  id: string;
  ring: Pt[];
  floors: TrackFloor[];
  exits: { id: string; floorId: string; x: number; z: number }[];
  lifts: { id: string; floorId: string; x: number; z: number }[];
  /** Stair and elevator edges both ways, by node id. */
  shafts: Map<string, Shaft[]>;
}

export type TrackState =
  | { kind: "unknown" }
  | { kind: "outdoor" }
  | { kind: "indoor"; building: string; floor: string | null; confidence: "sure" | "guess"; candidates: string[] };
type Indoor = Extract<TrackState, { kind: "indoor" }>;

const GOOD_M = 15; // outdoor phone fixes are usually 3–10 m; indoors they rarely get this good
const LOST_M = 50; // a fix worse than this does not say which building the user is in; that it got this bad by a wall still does
const POOR_M = 30; // accuracy jumping past this right after a good outdoor fix by a wall: the user went in
const NEAR_WALL_M = 20; // ...that good fix was this close to a footprint
const ANCHOR_MS = 60_000; // a good outdoor fix older than this says nothing about which door they took
const ENTRY_M = 40; // nearest entrance farther than this from the last good fix: entry floor unknown
const EXIT_MS = 3000; // good fixes outside the building for this long: back outdoors
const NEAR_M = 35; // indoor fixes are often 15–40 m off, so a stair or elevator this close to the fix counts as "at it"
const RIDE_TOL_M = 2.5; // ride height vs floor height: about half a 4–5 m storey

/** Track data for one building from its nav graph (scripts/build_graph.py); no graph: footprint only, entry floor unknown. */
export function trackBuilding(id: string, ring: Pt[], floors: TrackFloor[], g?: NavGraph): TrackBuilding {
  const nodes = g?.nodes ?? [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const shafts = new Map<string, Shaft[]>();
  const link = (a: string, b: string, kind: Shaft["kind"], rise: number) => {
    const n = byId.get(b);
    if (n) (shafts.get(a) ?? shafts.set(a, []).get(a)!).push({ to: b, floorId: n.floorId, kind, rise });
  };
  for (const e of g?.edges ?? []) {
    if (e.kind !== "stair" && e.kind !== "elevator") continue;
    link(e.from, e.to, e.kind, e.rise ?? 0);
    link(e.to, e.from, e.kind, -(e.rise ?? 0));
  }
  const at = (n: (typeof nodes)[number]) => ({ floorId: n.floorId, x: n.point[0], z: n.point[1] });
  return {
    id, ring, floors,
    exits: nodes.filter((n) => n.kind === "exit" && !n.out).map((n) => ({ id: n.id, ...at(n) })),
    lifts: nodes.filter((n) => shafts.has(n.id)).map((n) => ({ id: n.id, ...at(n) })),
    shafts,
  };
}

export function inRing(ring: Pt[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Distance from a point to the ring's edge. */
export function ringDist(ring: Pt[], x: number, z: number) {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j], [bx, bz] = ring[i];
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}

/** Floors bottom up, and the index of the ground (y = 0) floor: iOS floorLevel counts from it. */
function byLevel(floors: TrackFloor[]) {
  const fs = [...floors].sort((x, y) => x.order - y.order);
  return [fs, fs.reduce((g, f, i) => (Math.abs(f.y) < Math.abs(fs[g].y) ? i : g), 0)] as const;
}

/** ?dev: the iOS floorLevel that names a floor, so a faked fix can say which floor it is on; null for a floor not in the list. */
export function levelOf(floors: TrackFloor[], id: string) {
  const [fs, ground] = byLevel(floors);
  const i = fs.findIndex((f) => f.id === id);
  return i < 0 ? null : i - ground;
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** Whether a fix ends an "I'm here" pin: the steps since leave the pin less sure than the fix, or a good fix is well
 *  away from it. Poor fixes away from it need several in a row (floorWatch.ts bound). */
export const outgrown = (pin: { x: number; z: number; accuracy: number }, p: Fix) =>
  pin.accuracy > p.accuracy || (p.accuracy <= GOOD_M && dist(pin, p) > 2 * p.accuracy + pin.accuracy);

/** The tracker; `buildings` may grow as graphs load. Every method returns the state, the same object when nothing changed. */
export function floorTracker(buildings: () => Iterable<TrackBuilding>) {
  let state: TrackState = { kind: "unknown" };
  /** Latest fix, and the latest good one taken outdoors (the entry anchor). */
  let last: Fix | null = null, lastGood: Fix | null = null;
  /** Since when good fixes have put an indoor user outside their building. */
  let outSince: number | null = null;
  /** The door last walked in by and the good outdoor fix that named it: where and when dead reckoning starts (reckon.ts). */
  let entry: { building: string; node: string; fix: Fix } | null = null;
  const find = (id: string) => [...buildings()].find((b) => b.id === id);

  function set(s: TrackState) {
    if (JSON.stringify(s) !== JSON.stringify(state)) state = s;
    return state;
  }

  function indoor(b: TrackBuilding, floors: Iterable<string>, confidence: Indoor["confidence"], prefer: string | null): Indoor {
    const order = new Map(b.floors.map((f) => [f.id, f.order]));
    const candidates = [...new Set(floors)].sort((x, y) => (order.get(x) ?? 0) - (order.get(y) ?? 0));
    const floor = prefer && candidates.includes(prefer) ? prefer : candidates[0] ?? null;
    return { kind: "indoor", building: b.id, floor, confidence, candidates };
  }

  /** iOS coords.floorLevel (Apple-surveyed venues only): 0 is the ground floor, so count floors from our y = 0 floor. */
  function level(s: Indoor, p: Fix): Indoor {
    const b = find(s.building);
    if (p.floorLevel == null || !b) return s;
    const [fs, ground] = byLevel(b.floors);
    const f = fs[ground + p.floorLevel];
    return f ? indoor(b, [f.id], "sure", f.id) : s;
  }

  /** Walked into b: the floor of the entrance nearest the last good outdoor fix, if it is recent and near. */
  function enter(b: TrackBuilding, p: Fix, fromOutside = true): Indoor {
    outSince = null;
    const anchor = fromOutside && lastGood && p.timestamp - lastGood.timestamp <= ANCHOR_MS ? lastGood : null;
    let door: TrackBuilding["exits"][number] | null = null;
    for (const e of anchor ? b.exits : []) if (dist(e, anchor!) <= ENTRY_M && (!door || dist(e, anchor!) < dist(door, anchor!))) door = e;
    if (door) entry = { building: b.id, node: door.id, fix: anchor! };
    return level(door ? indoor(b, [door.floorId], "sure", door.floorId) : indoor(b, [], "guess", null), p);
  }

  /** Stair or elevator nodes on a floor near `at`, with their edges of one kind. */
  function near(b: TrackBuilding, floorId: string, kind: Shaft["kind"], at: { x: number; z: number }) {
    return b.lifts.filter((n) => n.floorId === floorId && dist(n, at) <= NEAR_M && b.shafts.get(n.id)!.some((e) => e.kind === kind));
  }

  return {
    get state() {
      return state;
    },
    /** A new object for each walk in by a known door. */
    get entry() {
      return entry;
    },

    /** The user said where they are: that floor, for sure, until fixes or rides say otherwise. */
    place(building: string, floorId: string): TrackState {
      const b = find(building);
      if (!b || !b.floors.some((f) => f.id === floorId)) return state;
      outSince = null;
      return set(indoor(b, [floorId], "sure", floorId));
    },

    /** The user said they stand at p, floor not known: outdoors there, or in the building around it. Forgets what came before. */
    stand(p: Fix): TrackState {
      state = { kind: "unknown" };
      lastGood = outSince = null;
      return this.fix(p);
    },

    fix(p: Fix): TrackState {
      last = p;
      const good = p.accuracy <= GOOD_M;
      const bs = [...buildings()];
      const at = bs.find((b) => inRing(b.ring, p.x, p.z));
      if (state.kind === "indoor") {
        const cur = find(state.building);
        if (!good || (cur && inRing(cur.ring, p.x, p.z))) outSince = null;
        // a good fix in another building: walked over through a link; which floor it joins is not in our data
        else if (at) return set(enter(at, p, false));
        else if (outSince === null) outSince = p.timestamp;
        else if (p.timestamp - outSince >= EXIT_MS) return (lastGood = p), set({ kind: "outdoor" });
        return set(level(state, p));
      }
      // a good fix only just inside the wall can be an outdoor fix off by its own error
      if (at && p.accuracy <= LOST_M && (!good || ringDist(at.ring, p.x, p.z) > p.accuracy)) return set(enter(at, p));
      if (good) return (lastGood = p), set({ kind: "outdoor" });
      if (state.kind === "outdoor" && lastGood && p.accuracy >= POOR_M && p.timestamp - lastGood.timestamp <= ANCHOR_MS) {
        const wall = bs.map((b) => [b, ringDist(b.ring, lastGood!.x, lastGood!.z)] as const).filter(([, d]) => d <= NEAR_WALL_M)
          .sort((x, y) => x[1] - y[1])[0];
        if (wall) return set(enter(wall[0], p));
      }
      return state;
    },

    /** An elevator ride of `meters` (up positive): move each candidate floor along a nearby elevator to the floor at that height.
     *  `at`: where the user is, when known better than by the latest fix (the reckoned spot). */
    ride(meters: number, at: { x: number; z: number } | null = last): TrackState {
      if (state.kind !== "indoor" || !state.floor || !at) return state;
      const b = find(state.building);
      if (!b) return state;
      const sure = state.confidence === "sure";
      const out = new Set<string>();
      let seen = false, clamped = false;
      for (const c of state.candidates) {
        const reach = new Map<string, number>(); // floor -> metres above c, over every floor the shaft serves
        const todo: [string, number][] = near(b, c, "elevator", at).map((n) => [n.id, 0]);
        seen ||= todo.length > 0;
        for (const visited = new Set<string>(); todo.length; ) {
          const [id, h] = todo.pop()!;
          if (visited.has(id)) continue;
          visited.add(id);
          for (const e of b.shafts.get(id) ?? []) if (e.kind === "elevator") (reach.set(e.floorId, h + e.rise), todo.push([e.to, h + e.rise]));
        }
        const ways = [...reach].filter(([f, h]) => f !== c && Math.sign(h) === Math.sign(meters));
        const hits = ways.filter(([, h]) => Math.abs(h - meters) <= RIDE_TOL_M);
        for (const [f] of hits) out.add(f);
        // one known floor and the ride overshoots the shaft: the end floor it reaches, flagged; a guess just loses that candidate
        if (!hits.length && sure && ways.length) (out.add(ways.sort((x, y) => Math.abs(x[1] - meters) - Math.abs(y[1] - meters))[0][0]), (clamped = true));
      }
      if (!seen || !out.size) return state; // no elevator near: not a ride we can place
      const y = new Map(b.floors.map((f) => [f.id, f.y]));
      const want = (y.get(state.floor) ?? 0) + meters;
      const prefer = [...out].sort((f, g) => Math.abs((y.get(f) ?? 0) - want) - Math.abs((y.get(g) ?? 0) - want))[0];
      return set(indoor(b, out, out.size === 1 && !clamped ? "sure" : "guess", prefer));
    },

    /** Stair-like walking: up, down or neither is unknown (accelerometer-only direction is 44–61% right), so every floor
     *  one flight from a nearby stair stays a candidate. Ignored away from stairs. `at`: as for a ride. */
    stairs(at: { x: number; z: number } | null = last): TrackState {
      if (state.kind !== "indoor" || !state.floor || !at) return state;
      const b = find(state.building);
      if (!b) return state;
      const out = new Set(state.candidates);
      let seen = false;
      for (const c of state.candidates) for (const n of near(b, c, "stair", at)) {
        seen = true;
        for (const e of b.shafts.get(n.id)!) if (e.kind === "stair") out.add(e.floorId);
      }
      return seen ? set(indoor(b, out, "guess", state.floor)) : state;
    },
  };
}

/** What the overlay says: "ENG · Floor 2", "Floor 2?", "Floor 2 or 3", "Floor unknown"; "" outdoors. */
export function floorText(s: TrackState, level: (floorId: string) => string) {
  if (s.kind !== "indoor") return "";
  const l = (id: string) => level(id).replace(/^0+(?=\d)/, "");
  const what = !s.floor ? "Floor unknown"
    : s.confidence === "sure" ? `Floor ${l(s.floor)}`
    : s.candidates.length === 2 ? `Floor ${l(s.candidates[0])} or ${l(s.candidates[1])}`
    : `Floor ${l(s.floor)}?`;
  return `${s.building} · ${what}`;
}
