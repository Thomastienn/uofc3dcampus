// A route in words: which doors it goes through, how far it walks outside, its stairs and elevators, the way through to another
// building, and where it arrives. Only what the graph and the plans show is said: no turns, no landmarks, no bridge or tunnel
// (the graph joins two buildings' corridors and does not say what the joint is).
import type { NavNode } from "../../../schema/floorplan";
import { isGate } from "./ground.ts";
import { floorChanges, type RouteNode } from "./line/climb.ts";

/** One line. `i` to `end`: the nodes of the walked path it is done along; a door or an arrival is one spot. `down`: stairs or an elevator down. */
export interface Step { kind: "leave" | "enter" | "walk" | "through" | "stair" | "elevator" | "arrive"; text: string; i: number; end: number; down?: boolean }

/** A floor's building and level, its place in the building's floors from the bottom (`order` skips 0 between B1 and 01), and its height, m. */
export interface FloorAt { b: string; level: string; rank: number; y: number }

/** m: a walk outside, or between two stairs, shorter than this is not worth its own line. */
const SHORT = 15;
/** m around a door: the walls this close along the way out are its own, and the building counts as beyond it within SLAB to the sides. */
const OWN = 4, SLAB = 3;
/** Share of the way from the middle of a building to its edge a door is out at least, to be on that side. */
const HALF = 0.25;
/** m past a door or a stair that its step stays the current one. */
const LINGER = 3;

const dist = (a: NavNode, b: NavNode) => Math.hypot(a.point[0] - b.point[0], a.point[1] - b.point[1]);
/** "01" and "1" are one floor number: buildings write it either way. */
const number = (level: string) => level.replace(/^0+(?=\d)/, "");
const list = (bs: string[]) => bs.join(", ").replace(/, ([^,]*)$/, " and $1");
const length = (path: NavNode[], i: number, end: number) => path.slice(i, end).reduce((m, n, k) => m + dist(n, path[i + k + 1]), 0);

/** The side of a building a door is on: the one or two compass sides with none of its walls (world [ax, az, bx, bz, ...]) beyond the
 *  door, if it is in that half of the building too. "" in a courtyard, or where the walls do not settle it. */
export function sideOf([x, z]: readonly number[], walls: ArrayLike<number> | undefined): string {
  if (!walls?.length) return "";
  const met = { north: false, south: false, east: false, west: false };
  /** Part of wall a-b is over OWN away along the axis (sign: which way) and within SLAB across it. */
  const beyond = (a: number, b: number, la: number, lb: number, sign: number) => {
    if (Math.min(la, lb) > SLAB || Math.max(la, lb) < -SLAB) return false;
    const cut = (v: number, l: number) => (Math.abs(l) <= SLAB ? v : a + ((b - a) * (Math.sign(l) * SLAB - la)) / (lb - la));
    return Math.max(cut(a, la) * sign, cut(b, lb) * sign) > OWN;
  };
  const box = [Infinity, Infinity, -Infinity, -Infinity]; // around the door
  for (let k = 0; k < walls.length; k += 4) {
    const [ax, az, bx, bz] = [walls[k] - x, walls[k + 1] - z, walls[k + 2] - x, walls[k + 3] - z]; // x east, z south
    (box[0] = Math.min(box[0], ax, bx)), (box[1] = Math.min(box[1], az, bz)), (box[2] = Math.max(box[2], ax, bx)), (box[3] = Math.max(box[3], az, bz));
    met.east ||= beyond(ax, bx, az, bz, 1);
    met.west ||= beyond(ax, bx, az, bz, -1);
    met.south ||= beyond(az, bz, ax, bx, 1);
    met.north ||= beyond(az, bz, ax, bx, -1);
  }
  /** How far out from the middle the door is, -1 to 1 (east or south): a wing's north wall may be in the building's south half. */
  const out = (lo: number, hi: number) => (-lo - hi) / (hi - lo || 1);
  const pick = (low: boolean, high: boolean, at: number, names: [string, string]) => (low === high ? "" : low && at > HALF ? names[1] : high && at < -HALF ? names[0] : "");
  return pick(met.north, met.south, out(box[1], box[3]), ["north", "south"]) + pick(met.west, met.east, out(box[0], box[2]), ["west", "east"]);
}

/** The steps of a walked path (smoothed, up its stairs). `ends`: where each place it goes to is reached, and its name; `back`: the
 *  last of them is the start again. `floor`: null outside. `side`: sideOf a door. */
export function routeSteps(path: RouteNode[], { floor, side, ends, back = false }: {
  floor: (floorId: string) => FloorAt | null; side: (n: NavNode) => string; ends: { i: number; name: string }[]; back?: boolean;
}): Step[] {
  /** The path in stretches: one per building, and per walk outside between them ("" for b). */
  const cut = (bs: string[]) => {
    const out: { b: string; i: number; end: number }[] = [];
    bs.forEach((b, i) => (out.at(-1)?.b === b ? (out.at(-1)!.end = i) : out.push({ b, i, end: i })));
    return out;
  };
  const stops = (i: number, end: number) => ends.some((e) => e.i >= i && e.i <= end);
  const flat = (i: number, end: number) => new Set(path.slice(i, end + 1).map((n) => n.floorId)).size === 1;
  const bs = path.map((n) => floor(n.floorId)?.b ?? "");
  // passing a door from outside, or a few metres of the next building on the way back into this one, is not noticed
  cut(bs).forEach((r, k, all) => {
    const a = all[k - 1], c = all[k + 1];
    if (a && c && a.b === c.b && r.b && !stops(r.i, r.end) && (a.b ? flat(r.i, r.end) && length(path, a.end, c.i) < SHORT : r.i === r.end)) bs.fill(a.b, r.i, r.end + 1);
  });

  const out: Step[] = [], say = (kind: Step["kind"], text: string, i: number, end = i, down?: boolean) => void out.push({ kind, text, i, end, ...(down && { down }) });
  const door = (n: NavNode) => {
    if (n.kind !== "exit") return "";
    const s = side(n), by = n.out === "emergency" ? " by the emergency exit" : n.osm?.entrance === "main" ? " by the main entrance" : "";
    return by + (s && ` on the ${s} side`);
  };
  const changes = floorChanges(path);
  /** A building only crossed: one floor, no stop. */
  const only = (r: { i: number; end: number }) => flat(r.i, r.end) && !stops(r.i, r.end);
  /** Come into by a stair or elevator it shares with the building before: said there, as a climb. */
  const climbed = (r: { i: number }) => changes.some((x) => x.at < r.i && x.end >= r.i);
  let crossed = -1; // the stretches up to this one are said
  let via: { bs: string[]; i: number; was: string } | null = null; // joined buildings crossed on one floor on the way to the next: one line
  cut(bs).forEach((r, k, all) => {
    if (k <= crossed) return;
    const a = all[k - 1], c = all[k + 1], at = path[r.i];
    if (!r.b) {
      const from = a ? a.end : r.i, to = c ? c.i : r.end, m = length(path, from, to);
      // from the first spot off the door: the walkway's node may lie on it
      const start = Math.min(to, r.i + (dist(path[from], at) < 0.1 && from !== r.i ? 1 : 0));
      if (m >= SHORT) say("walk", `Walk about ${m < 100 ? Math.round(m / 5) * 5 : Math.round(m / 10) * 10} m outside`, start, to);
      return;
    }
    if (a && !a.b) {
      // in from outside, on one floor through this building and any joined to it, and out again: one line with both doors
      let e = k;
      while (only(all[e]) && all[e + 1]?.b && !climbed(all[e + 1])) e++;
      const last = all[e];
      if (only(last) && all[e + 1]?.b === "") {
        const [into, away] = [door(at), door(path[last.end])];
        say("through", `Go through ${list(all.slice(k, e + 1).map((x) => x.b))}${[into && `, in${into}`, away && `${into ? " and" : ","} out${away}`].filter(Boolean).join("")}`, r.i, last.end);
        return void (crossed = e);
      }
    }
    if (a && !a.b) say("enter", `Enter ${r.b}${door(at)}`, r.i);
    else if (a && !climbed(r)) {
      via ??= { bs: [], i: r.i, was: number(floor(path[a.end].floorId)!.level) };
      if (c?.b && only(r) && !climbed(c)) return void via.bs.push(r.b);
      const { level } = floor(at.floorId)!;
      say("through", `Go through ${via.bs.length ? `${list(via.bs)} ` : ""}to ${r.b}${number(level) === via.was ? "" : `, where this is floor ${level}`}`, via.i, r.i);
      via = null;
    }
    // up two stairs in a row, a few metres apart, is one climb
    const here = changes.filter((x) => x.at >= r.i && x.at <= r.end).map((x) => ({ ...x }));
    /** Floors up, below 0 down: two buildings count theirs from different bottoms, so from one into the other is one. */
    const up = (x: { at: number; end: number }) => path.slice(x.at + 1, x.end + 1).reduce((n, p, k) => {
      const from = floor(path[x.at + k].floorId)!, to = floor(p.floorId)!;
      return n + (from.b === to.b ? to.rank - from.rank : Math.sign(to.y - from.y));
    }, 0);
    const climbs = here.reduce<typeof here>((all, x) => {
      const last = all.at(-1);
      if (last && last.by === x.by && up(last) * up(x) > 0 && length(path, last.end, x.at) < SHORT && !stops(last.end, x.at)) last.end = x.end;
      else all.push(x);
      return all;
    }, []);
    for (const x of climbs) {
      const n = Math.abs(up(x)), to = floor(path[x.end].floorId)!;
      say(x.by, `Take the ${x.by === "stair" ? "stairs" : "elevator"} ${up(x) < 0 ? "down" : "up"} ${n} floor${n === 1 ? "" : "s"} to floor ${to.level}${to.b === r.b ? "" : ` of ${to.b}`}`, x.at, x.end, up(x) < 0);
    }
    if (c && !c.b) say("leave", `Leave ${r.b}${door(path[r.end])}`, r.end);
  });
  ends.forEach((e, k) => say("arrive", back && k === ends.length - 1 ? "Arrive back at the start" : `Arrive at ${e.name}`, e.i));
  return out.sort((a, b) => a.i - b.i); // stable: the arrivals come last at their spot
}

/** A step in fewer words, for a line of a card: "Stairs down to floor 01". */
export const shortStep = (text: string) => text.replace(/^Take the (stairs|elevator) (up|down) \d+ floors? /, (_, by: string, way: string) => `${by[0].toUpperCase()}${by.slice(1)} ${way} `);

/** Where a walker `s` metres along is in the steps: the one they are doing or come to first, and the next one ahead (-1: none).
 *  `cum`: metres along the path at each node. */
export function stepAt(steps: Step[], cum: number[], s: number): { now: number; next: number } {
  const next = steps.findIndex((x) => cum[x.i] > s + 0.05);
  const on = steps.reduce((on, x, k) => (cum[x.i] <= s + 0.05 && s < cum[x.end] + LINGER ? k : on), -1);
  return { now: on >= 0 ? on : next, next };
}

/** Doors in words, alike ones once: "outside door of MS and room door in ICT"; "" for none. A node that is no door is where a way from the
 *  next building comes in. */
export const doorsSay = (doors: NavNode[]) => list([...new Set(doors.map((n) =>
  isGate(n) ? "gate outside" : `${n.kind === "exit" ? "outside door of" : n.kind === "door" ? "room door in" : "way into"} ${n.floorId.split("/")[0]}`))]);

/** The doors whose place is a guess, in words: those a walk goes in or out by, and those it leaves its start or gets to or from one of the
 *  places it goes to (`ends`: their nodes) by. */
export function guessedDoors(path: NavNode[], ends: number[]): string {
  const own = ends.flatMap((e, k) => { const doors = path.slice(k ? ends[k - 1] : 0, e + 1).filter((n) => n.kind === "door"); return [doors[0], doors.at(-1)]; });
  return doorsSay(path.filter((n) => n.guess && (n.kind === "exit" || own.includes(n))));
}
