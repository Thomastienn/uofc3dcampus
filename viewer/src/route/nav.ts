import type { NavEdge, NavGraph, NavNode } from "../../../schema/floorplan";
import { atOnce, type Steps } from "../paced.ts";
import { graph, landmarkSteps, route, type Graph, type Landmarks } from "./alt.ts";
import { CARS, COVERED, covered, grounds, isGate, type Ground } from "./ground.ts";
import { TUNES, tuning } from "./tune/prices.ts";

/** A room to route from or to: its space id, floor and world position. A map place has no id and floor "outdoor".
 *  first: the node a walker standing at x, z goes back to first, so the route starts between two nodes (walkthrough/avoid.ts). */
export interface Place { id: string; floorId: string; x: number; z: number; first?: string }

/** Route preferences: how much more each thing costs than plain corridor walking, as a fraction (0.5 = 50% more);
 *  Infinity = never use it. `rooms` prices walking through a room (any edge into a room but the route's own two), `stairs`
 *  stairs and outdoor steps, `outdoor` any outdoor edge; `outdoor` may be negative (prefer outside), down to OUTSIDE_MIN - 1. The rest add
 *  metres (tune/prices.ts) and never rule a way out: `climb` going up on foot, `elevators` riding one, `inout` a building's outside doors, `unproven`
 *  doors and corridors not known to be public (as low as outdoor: does not mind them), `crossings` of roads, `roads` walked along (as
 *  low as outdoor: roadSteer), `rough` unpaved or informal paths. Not lit paths: OpenStreetMap says it of about one in eight on campus, and keeping to those made 100 walks 60% longer. */
export interface Prefs {
  outdoor: number; stairs: number; rooms: number;
  climb: number; elevators: number; inout: number; unproven: number; crossings: number; roads: number; rough: number;
}
export const PREFS: (keyof Prefs)[] = ["outdoor", "stairs", "rooms", ...TUNES];

/** Seconds a metre of rise on stairs (and walks that climb), on top of walking: a 4 m storey is 18 s up, 14 s down, its
 *  two flights (~0.6 m/s up, ~0.75 m/s down along the treads) plus the landings and turns between them. */
const UP = 4.5, DOWN = 3.5;
/** Elevator, in seconds: the wait for a car with its doors and getting on and off, then 1 s a metre of ride, and each floor passed is a
 *  stop for someone else (10 s) one time in 4. Side by side, stairs win up to 2 storeys up and 4 down; an elevator wins 1 storey up
 *  when it saves over 28 m of walking, 2 up over 13 m. WAIT is a guess, near the 32 s or so of university students going one floor and
 *  under the 65 to 85 s of a Saskatoon hospital (both in Shah, cmaj.ca/content/183/18/E1353), each less the ride as priced here. */
const WAIT = 35, RIDE = 1, STOP = 10, STOP_ODDS = 0.25, STOREY = 4;
/** Corridor metres a second of climbing or waiting costs: the normal 80 m/min pace. */
const M_PER_S = 80 / 60;

/** Seconds e takes beyond walking its length, gone from -> to (`fwd`) or back; `car`: a walk into or out of an elevator car.
 *  The wait is paid half on the walk in, half on the walk out, less one stop: the floor you get off at is no stop on the way.
 *  A walk through a car with no ride pays it too: the car must be called. */
export function climb(e: NavEdge, car: boolean, fwd: boolean): number {
  const r = Math.abs(e.rise ?? (e.kind === "stair" || e.kind === "elevator" ? STOREY : 0)), up = (e.rise ?? 1) >= 0 === fwd;
  if (e.kind === "elevator") return r * (RIDE + (STOP_ODDS * STOP) / STOREY);
  return r * (up ? UP : DOWN) + (car ? (WAIT - STOP_ODDS * STOP) / 2 : 0);
}

/** Outside preferred most: an outdoor metre costs at least this much of a corridor metre (mirrors 800% on the inside side). */
export const OUTSIDE_MIN = 1 / 9;

/** Edge cost with nothing avoided, gone one way: walking (stairs and elevators: none, their length is the climb) plus climbing.
 *  A walk with a rise (building_link, exit -> walkway) climbs it like stairs on top of its length. */
const base = (e: NavEdge, car: boolean, fwd: boolean) => (e.kind === "stair" || e.kind === "elevator" ? 0 : e.meters) + M_PER_S * climb(e, car, fwd);

/** Rooms on Never cost this much more, not Infinity: a quarter of rooms open only off another room, so must stay reachable. */
export const NEVER_ROOMS = 100;
/** Metres added to each edge of a stretch the user said is blocked or unsafe, flat so short edges cost as much as long ones;
 *  not Infinity, so when it is the only way there is still a route. Far over any way round on any Prefs, and still exact to 6 cm in the
 *  32 bits the search keeps a price in. */
const AVOID = 1_000_000;
/** Metres added to an edge through a door that needs a card or key (NavEdge.locked): such a way is taken only when there is
 *  no other, as when the destination is behind the door. */
export const LOCKED = AVOID;
/** Metres added to a way into a building that is closed (by its hours) when the route gets there; like LOCKED, taken only when
 *  there is no other. Leaving a closed building is free: its doors only stop people coming in. */
export const CLOSED = AVOID;
/** Metres added to a way into or out of a building the user wants to go round: over nearly any way round, but far under LOCKED and CLOSED, so
 *  a wish never leads to a card door or a closed building. An emergency exit then costs more than going through one. */
const AROUND = 50_000;
/** Metres added to each edge across a closed construction area (NavEdge.closed): walked only when there is no other way, and then the least of it. */
const FENCED = AVOID;
/** Metres added to leaving by an emergency exit: it may sound an alarm, so only a way this much shorter takes one: a minute's walk. A guess, no source read. */
export const EMERGENCY = 80;
/** Metres added to going in by an outside door no source shows to be public (NavNode.public): it may need a card, so one known to be
 *  public wins when it is at most three minutes' walk farther. Of 1,160 walks from beside the doors in doubt, 42 have no other way in and 45 take one
 *  (51 at 150 m); if all are open after all, the worst walk is 170 m longer (289 m at 350 m or more). */
export const UNSURE = 250;
/** A corridor not mapped as public (NavEdge.public) costs this many times more, on floors where some are: there the unmapped
 *  ones are more often back corridors behind a card door. A guess, so it only steers; such a corridor is still walked when shorter by half. */
const UNPROVEN = 2;
/** A road for cars costs this many times more than a sidewalk or path, so it is walked only where the way on foot is half as long again. A guess. */
const ROAD = 1.5;
/** What a road costs on Prefs.roads k, times a path: ROAD at 0, as good as a path at the lowest. Above 0, ROAD and k more (tune/prices.ts adds that part). */
export const roadSteer = (k: number) => (k < 0 ? 1 + (ROAD - 1) * (1 + Math.max(k, OUTSIDE_MIN - 1) / (1 - OUTSIDE_MIN)) : ROAD + k);
/** A room the plans do not join to the rest is stood in for by a corridor this near (m) on its floor, walls or not: a guess, and the route says so. */
const NO_DOOR = 15;
/** Edges of another way offered (route/options.ts) cost this many times more, so the next way found is a different one. */
const DETOUR = 2;
/** Metres of an avoided stretch a route may start or end along with nothing said: from a door to the middle of its corridor. */
const DOORSTEP = 5;

/** Edge cost on Prefs; Infinity = not usable. outdoor: 0 inside, 1 outside, COVERED under a roof there. Stairs, OSM steps and links or exits climbing with no ramp are the inaccessible edges. */
function cost(e: NavEdge, b: number, outdoor: number, room: boolean, steer: number, toll: number, p: Prefs, icy: number): number {
  const x = steer * (room ? 1 + Math.min(p.rooms, NEVER_ROOMS) : 1) * (e.accessible ? 1 : 1 + p.stairs) * (outdoor ? 1 + (p.outdoor > 0 ? p.outdoor * outdoor : Math.max(p.outdoor, OUTSIDE_MIN - 1)) : 1)
    * (outdoor && !e.accessible ? icy : 1);
  return x === Infinity ? Infinity : b * x + toll; // a 0 m edge times Infinity would be NaN
}

/** Some of a graph's edges: a Set of them, or a Map by them. */
interface Edges { keys(): Iterable<NavEdge>; has(e: NavEdge): boolean }

/** A route's way into a building: the building, and the walk (metres, climbing seconds) from the start to that door. */
export interface Entry { b: string; meters: number; seconds: number }

/** Route finder over one NavGraph. Landmarks are built once, on the first query, on the cheapest pricing: Prefs only raise
 *  costs above it or drop edges, so they stay exact for every Prefs, and new Prefs just swap the edge weights. Prefer-outside
 *  Prefs get their own set, built on first use with outdoor at OUTSIDE_MIN, so the usual set keeps its tighter bounds.
 *  A place is its space's node, else (labelled corridors and map places have none) the nearest corridor or outdoor node on its floor.
 *  Returns the true walking length (`meters`), how much of it is `outside`, the `stairs` edges taken (one per storey),
 *  the `seconds` spent climbing and on elevators, the `locked` doors passed going the way that needs a card or key (each at its door, exit or gate node), the outside doors it goes in by that no source shows to be public (`unsure`), the `emergency` exits it leaves by, what OSM says of its `ground` (ground.ts), the notes of the closed construction `areas` it crosses, and the Prefs' `cost`; null when a place has no node or the two are not connected on these Prefs.
 *  icy(): how many times more outdoor steps and climbs cost now (the weather, prefs.ts ICY), 1 or more so the landmarks hold.
 *  height: world y of an outdoor node, for the slopes outside (Prefs.climb); without it the ground is flat. */
export const navigator = (nav: NavGraph, icy?: () => number, height?: (n: NavNode) => number) => atOnce(navigatorSteps(nav, icy, height));
/** The same in steps, for paced(). */
export function* navigatorSteps(nav: NavGraph, icy = () => 1, height: (n: NavNode) => number = () => 0) {
  const idx = new Map(nav.nodes.map((n, i) => [n.id, i]));
  const ends = nav.edges.map((e) => [idx.get(e.from)!, idx.get(e.to)!]);
  const outdoor = ends.map(([a, b]) => nav.nodes[a].floorId === "outdoor" || nav.nodes[b].floorId === "outdoor");
  yield;
  const { tags, wheel, along: groundOf } = grounds(nav, ends), open = outdoor.map((o, i) => (!o ? 0 : covered(tags[i]) ? COVERED : 1));
  yield;
  // through a room: a room-to-room door, or a room's door onto a corridor (unflagged, so a hall with two doors was a free shortcut)
  const space = nav.nodes.map((n) => n.kind === "space");
  const room = nav.edges.map((e, i) => !!e.room || space[ends[i][0]] || space[ends[i][1]]);
  const floor = (i: number) => nav.nodes[ends[i][0]].floorId, hall = (v: number) => nav.nodes[v].kind === "corridor" || nav.nodes[v].kind === "exit";
  const shown = new Set(nav.edges.flatMap((e, i) => (e.public ? [floor(i)] : []))); // floors with public corridors mapped
  const back = nav.edges.map((e, i) => !e.public && e.kind === "walk" && shown.has(floor(i)) && hall(ends[i][0]) && hall(ends[i][1]));
  const road = tags.map((t) => CARS.has(t?.highway ?? ""));
  /** Times a plain corridor or path edge i costs, for what it is. */
  const steer = (i: number, p: Prefs) => (back[i] ? UNPROVEN : !road[i] ? 1 : p.roads < 0 ? roadSteer(p.roads) : ROAD);
  yield;
  const car = nav.nodes.map((n) => n.kind === "elevator");
  const lift = nav.edges.map((e, i) => e.kind !== "elevator" && (car[ends[i][0]] || car[ends[i][1]]));
  const b = [true, false].map((fwd) => nav.edges.map((e, i) => base(e, lift[i], fwd)));
  const along = (k: number, g: Graph) => (g.to[k] === ends[g.id[k]][1] ? 0 : 1); // slot k goes from -> to: b[0], else b[1]
  yield;
  // into[d][i]: the building edge i goes into when walked from -> to (d 0) or back (d 1), "" for none: an exit's one edge
  // inside (from the exit node in), or a building link (into the far building)
  const bld = (v: number) => nav.nodes[v].id.split("/")[0], exit = (v: number) => nav.nodes[v].kind === "exit";
  const isExit = ends.map(([a, c], i) => exit(a) !== exit(c) && bld(a) === bld(c) && !outdoor[i]);
  const link = nav.edges.map((e) => e.kind === "building_link" || !!e.toBuildingId); // or up a stair or elevator two buildings share
  const into = [0, 1].map((d) => nav.edges.map((_, i) =>
    link[i] ? bld(ends[i][1 - d]) : isExit[i] && exit(ends[i][d]) ? bld(ends[i][d]) : ""));
  yield;
  // a building is sealed when every exit is locked (secured all day): a locked link is a card door into it, else into either side
  const shutExits = new Map<string, boolean>();
  const wayOut = ends.map(([a, c], i) => (isExit[i] ? nav.nodes[exit(a) ? a : c].out : undefined));
  ends.forEach(([a], i) => isExit[i] && !wayOut[i] && shutExits.set(bld(a), (shutExits.get(bld(a)) ?? true) && !!nav.edges[i].locked));
  const sealed = (id: string) => !!shutExits.get(id), alarmed = nav.edges.filter((_, i) => wayOut[i] === "emergency");
  /** lock[d][i]: walking edge i that way needs a card. Exits and links only going in (doors open from inside); other doors both
   *  ways, but for the route's own first room (leaves), or a way through a staff room would cost one card door, not two. */
  const lock = [0, 1].map((d) => nav.edges.map((e, i) => {
    if (!e.locked) return false;
    if (isExit[i]) return !!into[d][i];
    if (!link[i]) return true;
    return sealed(into[d][i]) || (!sealed(bld(ends[i][0])) && !sealed(bld(ends[i][1])));
  }));
  /** Walking edge i that way goes in by an outside door no source shows to be public; one known to be locked is not unsure. */
  const unsure = (d: number, i: number) => isExit[i] && !!into[d][i] && !lock[d][i] && !nav.nodes[ends[i][d]].public;
  /** toll[d][i]: metres added to walking edge i that way for its door. An exit that only lets people out is no way in. */
  const toll = lock.map((l, d) => l.map((x, i) =>
    wayOut[i] ? (into[d][i] ? Infinity : wayOut[i] === "emergency" ? EMERGENCY : 0) : x ? LOCKED : nav.edges[i].closed ? FENCED : unsure(d, i) ? UNSURE : 0));
  const tune = tuning({ nav, ends, tags, storey: STOREY, lift, isExit, height, unproven: (d, i) => (unsure(d, i) ? UNSURE : back[i] ? b[d][i] : 0) });
  /** Metres added to edge i that way on p: its door, on a step-free route what stops a wheelchair (ground.ts), and the fine tunes. */
  const extra = (d: number, i: number, p: Prefs) => toll[d][i] + (p.stairs === Infinity ? wheel[i] : 0) + tune(d, i, p);
  /** Edge i is room s's own locked door: a route that starts in s opens it from inside, with no card. */
  const leaves = (s: number, i: number) => !!nav.edges[i].locked && space[s] && !!nav.nodes[s].spaceId && ends[i].includes(s) && !isExit[i] && !link[i];
  let g: Graph | undefined;
  const lms: (Landmarks | undefined)[] = [], making: Steps<Landmarks>[] = []; // [usual, prefer outside]
  const weighed = new Map<string, Graph>(); // the last few Prefs: a route and its alternatives, without re-pricing each time
  const priced = (p: Prefs) => {
    const gb = (g ??= graph(nav.nodes.length, nav.edges.map((_, i) => [ends[i][0], ends[i][1], Math.min(b[0][i], b[1][i])]))), out = p.outdoor < 0 ? 1 : 0;
    making[out] ??= landmarkSteps(out ? { ...gb, w: gb.w.map((x, s) => (outdoor[gb.id[s]] ? x * OUTSIDE_MIN : x)) } : gb);
    const lm = () => (lms[out] ??= atOnce(making[out])); // what is left of it, when a query comes while ready() is at it
    const ic = icy(), key = `${PREFS.map((k) => p[k])},${ic}`;
    let pg = weighed.get(key);
    if (!pg) {
      const c = b.map((bd, d) => nav.edges.map((e, i) => cost(e, bd[i], open[i], room[i], steer(i, p), extra(d, i, p), p, ic))), w = new Float32Array(g.w.length);
      for (let s = 0; s < w.length; s++) w[s] = c[along(s, g)][g.id[s]];
      weighed.set(key, (pg = { ...g, w }));
      if (weighed.size > 4) weighed.delete(weighed.keys().next().value!);
    }
    return { g: pg, lm, ic, out };
  };
  /** Cost of slot k when its room is one the route starts or ends in, so left or entered, not walked through; t: metres added for its door. */
  const own = ({ g, ic }: ReturnType<typeof priced>, k: number, p: Prefs, t = extra(along(k, g), g.id[k], p)) =>
    cost(nav.edges[g.id[k]], b[along(k, g)][g.id[k]], open[g.id[k]], false, steer(g.id[k], p), t, p, ic);
  /** Price room v that way in w, for a route that starts at s. */
  const ownRoom = (pr: ReturnType<typeof priced>, w: Float32Array, v: number, s: number, p: Prefs) => {
    const { g } = pr;
    if (space[v])
      for (let k = g.start[v]; k < g.start[v + 1]; k++) {
        const i = g.id[k], u = g.to[k];
        w[k] = v === s && leaves(s, i) ? own(pr, k, p, 0) : own(pr, k, p);
        for (let j = g.start[u]; j < g.start[u + 1]; j++) if (g.id[j] === i) w[j] = own(pr, j, p);
      }
  };
  let doors: Map<string, number[]> | undefined;
  /** The slots that go into each building with no card, where being closed costs: the same on all Prefs. */
  const waysInto = (g: Graph) => {
    if (doors) return doors;
    doors = new Map();
    for (let k = 0; k < g.to.length; k++) {
      const d = along(k, g), i = g.id[k], b = into[d][i];
      if (b && !lock[d][i]) doors.get(b)?.push(k) ?? doors.set(b, [k]);
    }
    return doors;
  };
  let onFloor: Map<string, number[]> | undefined; // each floor's corridor and outdoor nodes: stops on the way and meeting places are resolved by the hundred
  const resolve = (p: Place) => {
    let best = idx.get(p.first ?? p.id), d = Infinity;
    if (best !== undefined) return best;
    if (!onFloor) {
      onFloor = new Map();
      for (const [i, n] of nav.nodes.entries()) if (n.kind === "corridor" || n.kind === "outdoor") onFloor.get(n.floorId)?.push(i) ?? onFloor.set(n.floorId, [i]);
    }
    for (const i of onFloor.get(p.floorId) ?? []) {
      const { point: [x, z] } = nav.nodes[i], e = Math.hypot(x - p.x, z - p.z);
      if (e < d) (best = i), (d = e);
    }
    return best;
  };
  /** Which piece of the graph each node is in: two nodes are connected when theirs is the same. */
  let pieces: Int32Array | undefined;
  const piece = () => {
    if (pieces) return pieces;
    const root = Int32Array.from(nav.nodes, (_, i) => i), top = (v: number) => { while (root[v] !== v) v = root[v] = root[root[v]]; return v; };
    for (const [a, c] of ends) root[top(a)] = top(c);
    return (pieces = root.map((_, v) => top(v)));
  };
  /** The corridor node nearest room v on its floor that is connected to `other`, within NO_DOOR. */
  const beside = (v: number, other: number) => {
    if (!space[v]) return undefined;
    const p = piece(), a = nav.nodes[v];
    let best: number | undefined, d = NO_DOOR;
    nav.nodes.forEach((n, i) => {
      const e = Math.hypot(n.point[0] - a.point[0], n.point[1] - a.point[1]);
      if (n.kind === "corridor" && n.floorId === a.floorId && p[i] === p[other] && e < d) (best = i), (d = e);
    });
    return best;
  };
  /** The route still walks a stretch in avoid, as there is no other way. Its own first and last few metres there do not count: no way leaves
   *  a room but by its door. */
  const through = (edges: number[], avoid: Edges) => {
    const on = edges.map((i) => avoid.has(nav.edges[i])), a = on.indexOf(false), z = on.lastIndexOf(false);
    const long = (part: number[]) => part.reduce((m, i) => m + (room[i] ? 0 : nav.edges[i].meters), 0) > DOORSTEP;
    return a < 0 ? long(edges) : on.slice(a, z).includes(true) || long(edges.slice(0, a)) || long(edges.slice(z + 1));
  };
  /** avoid: edges that cost AVOID more. detour: node ids; an edge with both ends in it costs DETOUR times more (raising costs keeps the landmarks exact).
   *  closed: building ids closed when the route gets there; a way into one costs CLOSED more (not on top of a card door's LOCKED).
   *  Also returns the route's `entries` into buildings, and the `closed` ones it still goes into. short: it starts or ends in the corridor
   *  nearest a room, which the plans do not join to the rest (NO_DOOR). stuck: it still walks what `avoid` or `around` holds.
   *  around: the ways into and out of buildings to go round (tune/around.ts), AROUND more each. */
  const find = (from: Place, to: Place, prefs: Prefs, avoid?: Edges, detour?: ReadonlySet<string>, closed?: ReadonlySet<string>, around?: ReadonlySet<NavEdge>): { meters: number; outside: number; stairs: number; seconds: number; locked: NavNode[]; unsure: NavNode[]; emergency: NavNode[]; entries: Entry[]; closed: string[]; ground: Ground[]; areas: string[]; cost: number; nodes: NavNode[]; short?: boolean; stuck?: boolean } | null => {
    let s = resolve(from), t = resolve(to), short = false;
    if (s === undefined || t === undefined) return null;
    if (piece()[s] !== piece()[t]) {
      const end = beside(t, s), start = end === undefined ? beside(s, t) : undefined;
      if (end !== undefined) t = end;
      else if (start !== undefined) s = start;
      else return null;
      short = true;
    }
    const pr = priced(prefs), { g: pg, lm } = pr;
    // the route's own rooms are left, not walked through: their doors cost plain walking for this query
    const w = pg.w.slice();
    for (const v of [s, t]) ownRoom(pr, w, v, s, prefs);
    // only the slots these touch: going over all 254,000 took 4 to 6 ms a query, about as long as the search
    for (const id of detour ?? []) {
      const v = idx.get(id);
      if (v !== undefined) for (let k = pg.start[v]; k < pg.start[v + 1]; k++) if (detour!.has(nav.nodes[pg.to[k]].id)) w[k] *= DETOUR;
    }
    const raise = (edges: Iterable<NavEdge>, m: number) => {
      for (const e of edges)
        for (const v of new Set([idx.get(e.from), idx.get(e.to)]))
          if (v !== undefined) for (let k = pg.start[v]; k < pg.start[v + 1]; k++) if (nav.edges[pg.id[k]] === e) w[k] += m;
    };
    if (avoid) raise(avoid.keys(), AVOID);
    if (around?.size) raise(around.keys(), AROUND), raise(alarmed, 3 * AROUND);
    if (closed?.size) {
      const ways = waysInto(pg);
      for (const b of closed) for (const k of ways.get(b) ?? []) w[k] += CLOSED;
    }
    const r = route({ ...pg, w }, lm(), s, t);
    if (!r) return null;
    const nodes = r.path.map((i) => nav.nodes[i]), { floorId, point } = nodes[0], out = floorId === "outdoor";
    const lead = from.first ? Math.hypot(point[0] - from.x, point[1] - from.z) : 0; // the walker's way back to the first node
    if (lead) nodes.unshift({ id: `${nodes[0].id}~`, floorId, point: [from.x, from.z], kind: out ? "outdoor" : "corridor" });
    let meters = lead, outside = out ? lead : 0, stairs = 0, seconds = 0;
    const locked: NavNode[] = [], doubt: NavNode[] = [], emergency: NavNode[] = [], entries: Entry[] = [], shut: string[] = [];
    for (const [k, i] of r.edges.entries()) {
      const d = r.path[k + 1] === ends[i][1] ? 0 : 1;
      meters += nav.edges[i].meters;
      seconds += climb(nav.edges[i], lift[i], d === 0);
      if (outdoor[i]) outside += nav.edges[i].meters;
      if (nav.edges[i].kind === "stair") stairs++;
      if (lock[d][i] && !(k === 0 && leaves(s, i))) locked.push(nav.nodes[[r.path[k], r.path[k + 1]].find((v) => nav.nodes[v].kind === "exit" || nav.nodes[v].kind === "door" || isGate(nav.nodes[v])) ?? r.path[k + 1]]);
      else if (wayOut[i] === "emergency") emergency.push(nav.nodes[r.path[k + 1]]);
      else if (closed?.has(into[d][i])) shut.push(into[d][i]);
      if (unsure(d, i)) doubt.push(nav.nodes[r.path[k]]);
      if (into[d][i]) entries.push({ b: into[d][i], meters, seconds });
    }
    return { meters, outside, stairs, seconds, locked, unsure: doubt, emergency, entries, closed: shut, ground: groundOf(r.path, r.edges), areas: [...new Set(r.edges.flatMap((i) => nav.edges[i].closed ?? []))], cost: r.cost, nodes, ...(short ? { short } : {}), ...([avoid, around].some((x) => x && through(r.edges, x)) ? { stuck: true } : {}) };
  };
  /** What the first query on p makes for itself and those after it, made ahead of it. */
  function* ready(p: Prefs): Steps<void> {
    const { g, out } = priced(p);
    yield;
    piece();
    yield;
    waysInto(g);
    yield;
    while (!lms[out]) {
      const step = making[out].next();
      if (step.done) lms[out] = step.value;
      yield;
    }
  }
  /** The prices of every route from `from` on prefs, for one search of the whole graph (reach/search.ts): w is the cost of each slot
   *  of g, `enter` its cost as the last step into a room, the rest what walking it is. Null when the place has no node. */
  const prices = (from: Place, prefs: Prefs) => {
    const s = resolve(from);
    if (s === undefined) return null;
    const pr = priced(prefs), { g } = pr, w = g.w.slice(), edge = (k: number) => nav.edges[g.id[k]];
    // a walk that starts in a closed area (every way on from there is closed) leaves it; no other goes into one
    const on = Array.from(g.id.subarray(g.start[s], g.start[s + 1]), (i) => nav.edges[i].closed), fenced = ({ closed }: NavEdge) => !!closed && !(on.every(Boolean) && on.includes(closed));
    ownRoom(pr, w, s, s, prefs);
    return { nodes: nav.nodes, s, g, w,
      enter: (k: number) => own(pr, k, prefs),
      meters: (k: number) => edge(k).meters,
      seconds: (k: number) => climb(edge(k), lift[g.id[k]], along(k, g) === 0),
      outdoor: (k: number) => outdoor[g.id[k]],
      cut: (k: number) => !!edge(k).cut,
      into: (k: number) => into[along(k, g)][g.id[k]],
      /** Needs a card, or crosses a closed construction area. */
      locked: (k: number) => fenced(edge(k)) || (lock[along(k, g)][g.id[k]] && !(leaves(s, g.id[k]) && g.to[k] !== s)) };
  };
  /** `at`: the index in `nodes` a place is routed to or from; undefined when its floor has none. */
  return Object.assign(find, { prices, ready, nodes: nav.nodes, at: resolve });
}
/** navigator's prices() for one start. */
export type Prices = NonNullable<ReturnType<ReturnType<typeof navigator>["prices"]>>;

/** `places` by the walk to (or from) each, nearest first: the least route cost on the user's Prefs, not the straight line, so
 *  the nearest may be the farther one on the map. `walk`: a place's route from the finder above; one with no way is left out. */
export function nearest<T, W extends { cost: number }>(places: T[], walk: (p: T) => W | null): { place: T; walk: W }[] {
  return places.flatMap((place) => { const w = walk(place); return w ? [{ place, walk: w }] : []; }).sort((a, b) => a.walk.cost - b.walk.cost);
}

/** The `n` nearest of `places` by the walk, without walking to every one: they are tried nearest first in a straight line
 *  (`line`: a place's metres from the start), until the next is farther in a straight line than the n-th best walk found
 *  costs. `least`: the least a metre can cost on these Prefs (under 1 only when outside is preferred).
 *  shortcut: at most `max` places are walked to (a search each); raise it if a kind ever has more than that many closer in a straight line than its nearest by the walk. */
export function nearestFew<T, W extends { cost: number }>(places: T[], line: (p: T) => number, walk: (p: T) => W | null, n: number, least = 1, max = 40): { place: T; walk: W }[] {
  const walks = new Map<T, W | null>(), ranked = () => nearest([...walks.keys()], (p) => walks.get(p)!);
  for (const [p, d] of places.map((p) => [p, line(p)] as const).sort((a, b) => a[1] - b[1])) {
    if (walks.size >= max || d * least >= (ranked()[n - 1]?.walk.cost ?? Infinity)) break;
    walks.set(p, walk(p));
  }
  return ranked().slice(0, n);
}

/** One graph from several (every building + campus.json); edges into graphs not given are dropped. */
export function merge(graphs: NavGraph[]): NavGraph {
  const nodes = graphs.flatMap((g) => g.nodes), ids = new Set(nodes.map((n) => n.id));
  return { nodes, edges: graphs.flatMap((g) => g.edges).filter((e) => ids.has(e.from) && ids.has(e.to)),
    ways: Object.assign({}, ...graphs.map((g) => g.ways)) };
}
