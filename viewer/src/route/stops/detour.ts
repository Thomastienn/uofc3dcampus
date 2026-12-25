// A stop on the way: of many places, the few that add least to the walk of a trip, each put in where it adds least. The whole campus
// is searched once from each point of the trip and once to it, which says what every place would add; the best of those are then
// routed as the app routes them, so what is promised is what the route will say. Pure (no DOM, no store) so it can be tested.
import type { Steps } from "../../paced.ts";
import type { navigator, Place, Prefs, Prices } from "../nav.ts";
import type { Found } from "../options.ts";
import { reachSteps, type Reach } from "../reach/search.ts";
import type { Trip } from "../tour.ts";

type Walk = Pick<Found, "meters" | "outside" | "seconds">;
/** A place as a stop of the trip: `end` is where the walk meets it, `leg` the leg of the trip it splits, `there` the minutes from the
 *  trip's start to it, `trip` the whole way through it. */
export interface Detour<T, E extends Place> { place: T; end: E; leg: number; there: number; trip: Trip }

export interface Asked<T, E extends Place> {
  find: ReturnType<typeof navigator>;
  prefs: Prefs;
  /** The trip, in its order; `loop`: and back to its start. */
  pts: Place[];
  loop: boolean;
  /** What to pick from, each with where a walk to it may end: a place known only by its building has several. */
  places: { place: T; ends: E[] }[];
  /** The route the app shows through these points in this order. */
  route: (pts: Place[]) => Trip | null;
  /** Minutes a walk takes, not rounded. */
  minutes: (w: Walk) => number;
  /** Whether a building is closed for someone who sets off that many minutes after the trip's start and gets to its door after this walk. */
  closedAt: (after: number) => (b: string, meters: number, seconds: number) => boolean;
  /** Whether a place will do that many minutes after the trip's start. */
  fits: (place: T, there: number) => boolean;
  /** How many to find. */
  n: number;
}

/** Minutes the searches may be off by: they price a closed building by when it is asked for, a route by when it gets there. */
const SLACK = 0.5;
/** shortcut: at most this many places are routed, so with more than that many behind card doors nearest the way, one farther off is missed; raise it if that shows */
const TRIES = 15;

/** The same graph walked the other way: a search on it from a place gives the walks to that place. */
export function reversed(p: Prices): Prices {
  const { id } = p.g, back = new Uint32Array(id.length), seen = new Int32Array(id.length).fill(-1); // by edge: the first of its two slots
  id.forEach((e, k) => { const j = seen[e]; if (j < 0) seen[e] = k; else (back[k] = j), (back[j] = k); });
  const other = <T>(f: (k: number) => T) => (k: number) => f(back[k]);
  return { ...p, w: p.w.map((_, k) => p.w[back[k]]), enter: other(p.enter), meters: other(p.meters), seconds: other(p.seconds), outdoor: other(p.outdoor),
    cut: other(p.cut), into: other(p.into), locked: other(p.locked) };
}

/** Doors only a card opens, closed buildings gone into, emergency exits and closed construction areas. */
const barriers = (t: Trip) => t.locked.length + t.closed.length + t.emergency.length + t.areas.length;

/** The `n` places that add the fewest minutes to the trip, least first, and the trip without them (null: there is none). Left out: a
 *  place that does not fit, or that takes the walker through a door or building the trip itself does not need a card for. */
export function* detours<T, E extends Place>({ find, prefs, pts, loop, places, route, minutes, closedAt, fits, n }: Asked<T, E>): Steps<{ base: Trip | null; found: Detour<T, E>[] }> {
  const base = route(pts), seq = loop ? [...pts, pts[0]] : pts, best = new Map<T, { place: T; end: E; leg: number; adds: number }>();
  if (!base || !places.length) return { base, found: [] };
  const nodes = places.map(({ place, ends }) => ({ place, ends: ends.flatMap((end) => { const v = find.at(end); return v === undefined ? [] : [{ end, v }]; }) }));
  for (let leg = 0; leg < seq.length - 1; leg++) {
    yield;
    const p = find.prices(seq[leg], prefs), q = find.prices(seq[leg + 1], prefs);
    if (!p || !q) continue;
    const after = leg ? minutes(base.at[leg - 1]) : 0, closed = closedAt(after), to = yield* reachSteps(p, closed);
    yield;
    const on = yield* reachSteps(reversed(q), (b) => closed(b, 0, 0)), time = (r: Reach, v: number) => minutes({ meters: r.meters[v], outside: r.outside[v], seconds: r.seconds[v] });
    const direct = time(to, q.s), barred = to.barred[q.s];
    for (const { place, ends } of nodes) for (const { end, v } of ends) {
      const there = time(to, v), adds = there + time(on, v) - direct;
      if (!(adds < (best.get(place)?.adds ?? Infinity)) || (!barred && (to.barred[v] || on.barred[v])) || !fits(place, after + there)) continue;
      best.set(place, { place, end, leg, adds });
    }
  }
  const found: Detour<T, E>[] = [], all = minutes(base);
  let tries = 0;
  for (const { place, end, leg, adds } of [...best.values()].sort((a, b) => a.adds - b.adds)) {
    if (tries++ >= TRIES || (found.length >= n && all + adds > minutes(found[n - 1].trip) + SLACK)) break;
    yield;
    const trip = route([...pts.slice(0, leg + 1), end, ...pts.slice(leg + 1)]);
    if (!trip || barriers(trip) > barriers(base)) continue;
    const there = minutes(trip.at[leg]);
    if (!fits(place, there)) continue;
    found.push({ place, end, leg, there, trip });
    found.sort((a, b) => minutes(a.trip) - minutes(b.trip));
  }
  return { base, found: found.slice(0, n) };
}
