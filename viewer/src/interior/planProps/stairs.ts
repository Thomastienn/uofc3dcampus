// Which way each stair of a building climbs: its flights in walking order, each from its foot to its head. Pure.
import type { BoxProp, Point } from "../../../../schema/floorplan";
import { inside } from "../../geometry.ts";
import { local, overlap, type Flight } from "./flights.ts";
import { box, dist, obb, prop, type Box, type Seg } from "./shapes.ts";
import { tiers } from "./tiers.ts";

/** A stair space of one floor. small: pairs of treads, too few to be sure of; up: the stair it climbs to on a floor above, absent at the top;
 * over: all lines of a stair drawn whole, over other rooms of the floor it climbs from. */
export interface Well { id: string; poly: Point[]; doors: Point[]; flights: Flight[]; small: Flight[]; up?: string; over?: Seg[] }
/** A flight walked up: +u is up. */
export type Climb = Omit<Flight, "ragged">;

const RISERS = [15, 30]; // tread lines of a whole storey: 3 m at 0.2 m to 5 m at 0.165 m
const TWO = 1.8; // m, narrowest stairwell with two flights side by side
const SHORT = 11; // tread lines under this are part of a storey's: the plan stops at the break line and no other floor draws the rest
const FIRST = 5; // m of walk that taking a flight first is worth when the plan says it is
const BACK = 20; // m of walk a flight that starts back beside the last one's foot costs: the way there is taken by the last one
const MOST = 6; // flights tried in every order
const AGAIN = 0.5, GUESSED = 4; // m of walk that going round once more costs: little where treads are drawn, their count tells too; more in a guess
const CLEAR = 12, WOUND = 28; // tread lines under a flight that climbs again over an earlier one, for headroom, and the most a storey wound like that has
const BEHIND = 2.6; // m of walk, at most, that a door back beside a flight costs on top of the way to it: the flight is in the way
const AWAY = 5, SLACK = 1; // m of walk that a metre from the head of a stair to its space on the floor above costs, past the slack: it comes out where that floor has it

const end = (c: Climb, k: 1 | -1): Point => [c.x + (k * c.ux * c.d) / 2, c.z + (k * c.uz * c.d) / 2];
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** m from an end of c (its head: 1, its foot: -1) to the nearest door, one back along the flight counted further: c itself is in the way. */
const trip = (c: Climb, k: 1 | -1, doors: Point[]) => (doors.length ? Math.min(...doors.map((p) => gap(end(c, k), p) + Math.min(BEHIND, Math.max(0, c.d / 2 - k * local(c, p)[1])))) : 0);
const same = (a: Climb, b: Climb) => overlap(a, b) > 0.5;
const flip = (c: Climb): Climb => ({ ...c, ux: -c.ux, uz: -c.uz });
/** Whether b climbs back in the lane beside a: the way from a's head to a foot further back is free there. */
const returns = (a: Climb, b: Climb) => a.ux * b.ux + a.uz * b.uz < -0.9 && Math.abs(local(a, [b.x, b.z])[0]) > (a.w + b.w) / 2 - 0.2;

/** How far p is from a floor space, past the slack; 0 without one. */
const astray = (p: Point, { poly }: Well) => (!poly.length || inside(p, poly) ? 0 : Math.max(0, dist(p, [...poly, poly[0]]) - SLACK));

/** f as wide as with g, when they are two of the same length side by side with only a rail between them. */
function pair(f: Climb, g: Climb): Climb | null {
  const [v, u] = local(f, [g.x, g.z]);
  if (Math.abs(f.ux * g.ux + f.uz * g.uz) < 0.99 || Math.abs(u) > 0.15 || Math.abs(f.d - g.d) > 0.2) return null;
  const between = Math.abs(v) - (f.w + g.w) / 2;
  if (between < -0.1 || between > 0.4) return null;
  const w = Math.abs(v) + (f.w + g.w) / 2, to = (Math.sign(v) * (w - f.w)) / 2;
  return { ...f, x: f.x + to * f.uz, z: f.z - to * f.ux, w };
}

/** The flights from `below` up to `above` in the order and direction that make the shortest walk from a door of the one to
 * a door of the other, weighed with what the plans say. first: how sure a flight is the first one up; foot: a point by its foot. */
function order(fs: Flight[], below: Well, above: Well, first: (f: Climb) => number, foot: (f: Climb) => Point | null, again: number): Climb[] {
  const drawn = fs.reduce((s, f) => s + f.n, 0), most = below.over ? Infinity : RISERS[1]; // drawn over rooms, all its flights are this storey's
  let best: Climb[] = [], cost = Infinity;
  const walk = (path: Climb[], left: Climb[], so: number, n: number) => { // n: tread lines climbed
    if (so - (path.length ? 0 : FIRST) >= cost) return;
    if (path.length) {
      const head = end(path[path.length - 1], 1), c = so + trip(path[path.length - 1], 1, above.doors) + AWAY * astray(head, above) + 2.5 * Math.max(0, RISERS[0] - n, n - most) + 0.12 * Math.max(0, drawn - n);
      if (c < cost) (cost = c), (best = path);
    }
    left.forEach((f, i) => {
      for (const o of [f, flip(f)]) {
        const at = foot(o), wrong = at && local(o, at)[1] > 0 ? FIRST : 0;
        const last = path[path.length - 1];
        const back = last && !returns(last, o) && local(last, end(o, -1))[1] < last.d / 2 - 1 ? BACK : 0;
        const step = last ? gap(end(last, 1), end(o, -1)) + back : trip(o, -1, below.doors) - FIRST * first(o);
        walk([...path, o], left.filter((_, k) => k !== i), so + step + wrong, n + f.n);
      }
    });
    // a tall storey in a short well goes round again: the plan draws the third flight on top of the first
    const last = path[path.length - 1], f = path[path.length - 2];
    if (f && returns(f, last) && Math.abs(f.n - last.n) < 4 && f.n + last.n >= CLEAR && n + f.n <= WOUND) walk([...path, f], left, so + again, n + f.n);
  };
  walk([], fs.slice().sort((a, b) => b.n - a.n).slice(0, MOST), 0, 0);
  // a wide flight split by a rail is drawn as two or more: the ones beside it nobody was sent up widen it
  const spare = new Set(fs.filter((f) => !best.some((c) => c.x === f.x && c.z === f.z)));
  return best.map((c) => {
    for (let k = spare.size; k > 0; k--) for (const g of spare) { const p = pair(c, g); if (p) (c = p), spare.delete(g); }
    return c;
  });
}

/** c lies past an end of r, not beside or on it, where two rails of the well look like two treads. */
const beyond = (r: Climb, c: Climb) => [-1, 0, 1].every((k) => Math.abs(local(r, [c.x + (k * c.w * c.uz) / 2, c.z - (k * c.w * c.ux) / 2])[1]) > r.d / 2 - 0.2);

/** Flights of both floors, one drawn on both once and as long as the longer. */
function merge(a: Flight[], b: Flight[]) {
  const out = a.map((f) => ({ ...f }));
  for (const g of b) {
    const k = out.findIndex((f) => overlap(f, g) > 0.4);
    if (k < 0) out.push(g);
    else if (g.n > out[k].n) out[k] = g;
  }
  return out;
}

/** What a floor's plan says of the first flight up from it: the flight, and whether it is cut to its foot end (a floor with no stair below draws nothing else). */
export function clue(w: Well, lowest: boolean): { f: Flight; stub: boolean } | null {
  const [a, b] = [...w.flights].sort((p, q) => q.ragged - p.ragged);
  if (!a || w.over) return null; // drawn whole: its break line is not where the floor cuts it
  if (lowest && (!b || w.flights.every((f) => f === a || overlap({ ...f, d: 99 }, { ...a, d: 99 }) > 0.5))) return { f: a, stub: true };
  return a.ragged >= 2 && (!b || a.ragged >= b.ragged + 2) ? { f: a, stub: false } : null;
}

const within = (p: Point, poly: Point[]) => inside(p, poly) || dist(p, [...poly, poly[0]]) < 0.3;
/** The whole of c, foot to head, is over one of the floor spaces. */
const over = (c: Climb, ...ws: Well[]) => [[c.x, c.z] as Point, end(c, 1), end(c, -1)].every((p) => ws.some((w) => w.poly.length && within(p, w.poly)));
/** Flights a stair from w may use: over its own floor space, and more than shreds of another's break line. A stub on w
 * stops at the break line, so its space may too: the rest of it, or the flight beside it, is over the floor above's space. */
const usable = (fs: Flight[], w: Well, stub?: Flight, above?: Well) => {
  const on = fs.filter((f) => f.ragged < 0.7 * f.n && (over(f, w) || (stub && above && over(f, w, above)
    && Math.abs(f.ux * stub.ux + f.uz * stub.uz) > 0.99 && Math.abs(local(stub, [f.x, f.z])[0]) < (stub.w + f.w) / 2 + 0.5)));
  return on.length ? on : w.flights;
};

/** Flights guessed for a stairwell drawn without any: in its largest rectangle, along the longer side, two against the
 * side walls with a landing at each end, or one where only one fits. Of the 333 switchbacks campus plans draw, 331 run along
 * the longer side, and half have flights 0.40 to 0.44 of its width. Laid over flights a plan draws, half the ground under
 * either is under both; other lengths, landings and a trained model did no better (scripts/check_stair_guess.py). n: tread lines
 * of each of the two; fewer for a stair that goes round again to doors at opposite ends. */
export function guess(poly: Point[], n = 11): Flight[] {
  const r = largest(poly), two = r.w >= TWO && r.d < 4 * r.w, per = two ? n : 22;
  const fw = two ? Math.min(1.8, 0.43 * r.w) : Math.min(1.8, r.w - 0.1);
  const d = Math.max(1, Math.min((per - 1) * 0.27, r.d - 2 * Math.min(1.2, r.d / 5)));
  return (two ? [-1, 1] : [0]).map((k) => {
    const v = (k * (r.w - fw)) / 2;
    return { x: r.x + v * r.uz, z: r.z - v * r.ux, ux: r.ux, uz: r.uz, w: fw, d, n: per, ragged: 0 };
  });
}

/** The other of two flights first, the same way up. */
const swap = (run: Climb[]): Climb[] => (run.length === 2 ? [{ ...run[1], ux: run[0].ux, uz: run[0].uz }, { ...run[0], ux: run[1].ux, uz: run[1].uz }] : run);

/** Guessed pairs of a shaft, the likelier flight first on every floor: the one on the door's side of the well, or else the one
 * on the right. The walk from door to door is as long either way. Where a plan marks the first flight, this finds it for 65% of
 * stairs, the walk alone for 41% (scripts/check_stair_guess.py, buildings it was not made on). */
function sided(runs: Climb[][], links: { w: Well; above: Well }[]): Climb[][] {
  const lean = (all: Climb[][]) => all.reduce((sum, [a, b], i) => {
    if (!b) return sum;
    const foot = end(a, -1), [door] = [...links[i].w.doors].sort((p, q) => gap(foot, p) - gap(foot, q));
    const over = local(a, [b.x, b.z])[0], off = door ? (over / 2 - local(a, door)[0]) * Math.sign(over) : 0; // m from the middle, to a's side
    return sum + (Math.abs(off) > 0.3 ? Math.sign(off) : 0) + (over > 0 ? 0.5 : 0) - AWAY * astray(end(b, 1), links[i].above);
  }, 0);
  const other = runs.map(swap);
  return lean(other) > lean(runs) ? other : runs;
}

/** The largest rectangle inside poly along its best-fitting box's sides, +u along its longer side. */
export function largest(poly: Point[]): Box {
  const b = obb(poly), at = poly.map((p) => local(b, p));
  const cuts = (k: 0 | 1) => [...at.map((p) => p[k])].sort((p, q) => p - q).filter((v, i, s) => !i || v - s[i - 1] > 0.1);
  const vs = cuts(0), us = cuts(1);
  let best = { v0: -b.w / 2, v1: b.w / 2, u0: -b.d / 2, u1: b.d / 2 }, size = 0;
  const T = [0, 0.2, 0.4, 0.6, 0.8, 1], IN = 0.12; // m, a wall out of true by this much still bounds it
  const at01 = (a: number, b: number, t: number) => a + IN + t * (b - a - 2 * IN);
  vs.forEach((v0, i) => vs.slice(i + 1).forEach((v1) => us.forEach((u0, j) => us.slice(j + 1).forEach((u1) => {
    const a = (v1 - v0) * (u1 - u0);
    if (a <= size || !T.every((s) => T.every((t) => inside([at01(v0, v1, s), at01(u0, u1, t)], at)))) return;
    (size = a), (best = { v0, v1, u0, u1 });
  }))));
  const { v0, v1, u0, u1 } = best, v = (v0 + v1) / 2, u = (u0 + u1) / 2;
  const c = { x: b.x + v * b.uz + u * b.ux, z: b.z - v * b.ux + u * b.uz, ux: b.ux, uz: b.uz, w: v1 - v0, d: u1 - u0 };
  return c.w > c.d ? { ...c, ux: b.uz, uz: -b.ux, w: c.d, d: c.w } : c;
}

/** Whether a storey goes round more than once. */
const wound = (run: Climb[]) => run.some((c, i) => i > 1 && same(c, run[i - 2]));
const lines = (run: Climb[]) => run.reduce((s, c) => s + c.n, 0);

/** Each stair that goes up, by id: its flights in walking order, and whether their shape is a guess (guess) as no floor of its shaft draws a whole storey of them. */
export function climbs(wells: Well[]): Map<string, { run: Climb[]; guess: boolean }> {
  const byId = new Map(wells.map((w) => [w.id, w])), under = new Set(wells.map((w) => w.up));
  const out = new Map<string, { run: Climb[]; guess: boolean }>();
  for (const base of wells.filter((w) => !under.has(w.id))) {
    const stack: Well[] = [];
    for (let w: Well | undefined = base; w; w = w.up ? byId.get(w.up) : undefined) stack.push(w);
    const links = stack.slice(0, -1).map((w, i) => ({ w, above: stack[i + 1], own: clue(w, i === 0) }));
    const clues: Climb[] = links.flatMap(({ own }) => own?.f ?? []);
    /** Every link's flights out of those `of` it. What one floor says of a shaft holds on the others: the flight the plans
     * show climbing first (the lowest floor's own where it draws that one alone), and `usual`, the first flight and its way up
     * that most floors come to. */
    const solve = (of: (l: (typeof links)[number]) => Flight[], usual: Climb[] = [], again = AGAIN, alone = false) => links.map((l) => {
      const { w, above, own } = l;
      const share = (cs: Climb[], ok: (c: Climb) => boolean) => cs.filter(ok).length / (cs.length || 1);
      const says = (f: Climb) => 0.7 * share(alone || own?.stub ? (own ? [own.f] : []) : clues, (c) => same(c, f)) + 0.3 * share(usual, (c) => same(c, f) && c.ux * f.ux + c.uz * f.uz > 0);
      const foot = (f: Climb): Point | null => (own?.stub && f.d > own.f.d + 0.5 && same(own.f, f) ? [own.f.x, own.f.z] : null);
      return order(of(l), w, above, says, foot, again);
    });
    const settle = (of: (l: (typeof links)[number]) => Flight[], again = AGAIN) => {
      const each = solve(of, [], again);
      if (each.some(wound)) return solve(of, [], again, true); // three flights a storey: the next one starts at the other end, on the other flight
      const firsts = each.flatMap((r) => (r.length > 1 ? [r[0]] : []));
      const votes = firsts.map((f) => firsts.filter((g) => same(f, g) && f.ux * g.ux + f.uz * g.uz > 0).length);
      return solve(of, firsts.length ? [firsts[votes.indexOf(Math.max(...votes))]] : [], again);
    };
    const runs = settle(({ w, above, own }) => usable(merge(above.flights, own && above.flights.length ? [own.f] : w.flights), w, own?.stub ? own.f : undefined, above));
    const whole = runs.map((r) => lines(r) >= RISERS[0]);
    let guesses: Climb[][] | null = null;
    const guessAll = () => {
      const [two, three] = [11, 8].map((n) => settle((l) => (l.w.poly.length ? guess(l.w.poly, n) : []), GUESSED));
      return sided(two, links).map((r, i) => (wound(three[i]) ? three[i] : r)); // doors at opposite ends: three shorter flights
    };
    links.forEach(({ w, above, own }, i) => {
      // not a whole storey of treads here: as the nearest floor of the shaft that has one, first of those that start on the flight this plan marks
      const other = (k: number) => +(own != null && !same(own.f, runs[k][0]));
      const like = whole[i] ? i : runs.map((_, k) => k).filter((k) => whole[k] && runs[k].every((c) => over(c, w))).sort((p, q) => other(p) - other(q) || Math.abs(p - i) - Math.abs(q - i))[0] ?? i;
      const guessed = lines(runs[like]) < SHORT && w.poly.length > 0;
      const run = guessed ? (guesses ??= guessAll())[i] : [...runs[like]];
      // two treads across the landing where a stair turns back, when they are on the way
      if (!guessed) for (const s of merge(w.small, above.small)) for (const c of [s, flip(s)]) {
        const k = run.findIndex((r, k) => k > 0 && r.ux * run[k - 1].ux + r.uz * run[k - 1].uz < -0.9 && Math.abs(r.ux * c.ux + r.uz * c.uz) < 0.3 && gap(end(run[k - 1], 1), end(c, -1)) + gap(end(c, 1), end(r, -1)) + c.d < gap(end(run[k - 1], 1), end(r, -1)) + 0.6);
        if (k > 0 && run.every((r) => beyond(r, c))) { run.splice(k, 0, c); break; }
      }
      out.set(w.id, { run, guess: guessed });
    });
  }
  return out;
}

/** How far from p along unit u the outline is, at most `most`. */
function reach(p: Point, [ux, uz]: Point, poly: Point[], most: number) {
  let k = 0;
  while (k < most && inside([p[0] + (k + 0.05) * ux, p[1] + (k + 0.05) * uz], poly)) k += 0.05;
  return k;
}

const DEEP = 2; // m, most of a landing past the head of a flight: a longer one is floor

/** Landings of a stair: one past each flight, out to the wall or the foot of the next. */
function landings(run: Climb[], poly: Point[]): (Box & { after: number })[] {
  return run.flatMap((c, after) => {
    const next = run[after + 1], u: Point = [c.ux, c.uz], head = end(c, 1);
    const pad = (from: Climb, k: 1 | -1, way: Point, more = 0) => { // past one end of a flight to the wall
      const p = end(from, k), d = reach(p, way, poly, DEEP + more);
      return { x: p[0] + (d / 2) * way[0], z: p[1] + (d / 2) * way[1], ux: way[0], uz: way[1], w: from.w, d, after };
    };
    let out: (Box & { after: number })[];
    if (!next) out = [pad(c, 1, u)];
    else if (c.ux * next.ux + c.uz * next.uz < -0.9) {
      // turns back: past both flights, the next one's foot may be further back, and over the well between them
      const v = local(c, [next.x, next.z])[0], w = Math.abs(v) - (c.w + next.w) / 2, a = pad(c, 1, u);
      const b = pad(next, -1, u, Math.max(0, c.d / 2 - local(c, end(next, -1))[1]));
      const s = Math.sign(v) * (c.w + w) / 2;
      out = [a, b, ...(w > 0.02 ? [{ ...a, x: a.x + s * c.uz, z: a.z - s * c.ux, w }] : [])];
    } else {
      // goes on or turns aside: the box from the head's edge to the foot's edge
      const foot = end(next, -1), edge = (p: Point, f: Climb): Point[] => [-1, 1].map((k) => [p[0] + (k * f.w * f.uz) / 2, p[1] - (k * f.w * f.ux) / 2]);
      out = [{ ...box([...edge(head, c), ...edge(foot, next)], c.ux, c.uz), after }];
    }
    return out.filter((b) => b.d > 0.05 && b.w > 0.02);
  });
}

/** The stair prop of a well its flights climb from. */
export function stairProp(w: Well, { run, guess }: { run: Climb[]; guess: boolean }): BoxProp {
  const flat = (b: Box) => { const { x, z, rot, w, d } = prop("stair", b); return { x, z, rot, w: w!, d: d! }; };
  const beside = w.over ? tiers(run, w.over) : [];
  return prop("stair", box(w.poly, run[0].ux, run[0].uz), {
    runs: run.map((c) => ({ ...flat(c), n: c.n })),
    pads: [...landings(run, w.poly), ...beside.flatMap((t) => t.pad)].map((b) => ({ ...flat(b), after: b.after })),
    ...(beside.length && { tiers: beside.map((t) => ({ ...flat(t), n: t.n, beside: t.beside })) }),
    ...(guess && { guess: true as const }),
  });
}
