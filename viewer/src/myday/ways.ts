// The walks of My day (day.ts): from each entry to the next, priced as a route is (route/walks.ts), and in a long break
// something to eat and somewhere to study that is open then and close to the way.
import { openAt } from "../campus/facts/hours/spotHours";
import { fromCampusIso } from "../campus/facts/hours/hours";
import { findRecent, type Recent } from "../route/start/recent";
import { minutes, type Pace } from "../route/prefs";
import type { NearKind } from "../search";
import { actions, hitKey, spotKey, type Hit, type Spot, type UIState } from "../ui/store";
import type { Entry } from "./day";

export interface Walk { meters: number; seconds: number; from: Spot; to: Spot }
/** A place to spend a break: the minutes there and on to the next entry, and until when it is open. */
export interface Pause { place: Spot; stop: Spot; there: number; on: number; until: Date | null }

/** A walk in the minutes the route's own panel shows. */
export const walkMin = (w: { meters: number; seconds: number }, pace: Pace) => minutes(w.meters, pace, w.seconds);
/** A break is long from this many minutes, and a place is offered only for a stay of at least STAY. Both are ours, by feel. */
export const LONG = 40;
const STAY = 20;
const OFFER: NearKind[][] = [["food", "cafe"], ["study"]];
/** shortcut: only the TRY nearest where the break starts are weighed by the whole way, so one nearer the next entry can be missed; weigh those too if it shows */
const TRY = 4;

const places = new Map<string, Hit>();
/** A saved place in today's data, kept once found: search scores every room. */
export function placeOf(r: Recent): Hit | undefined {
  const h = places.get(r.key) ?? findRecent(r, actions.search);
  if (h) places.set(r.key, h);
  return h;
}

/** One search at a time, each after a rest: it holds the page up for some tens of ms, a break's for a few hundred, so what is on the page and a tap come first. */
let last: Promise<unknown> = Promise.resolve();
const inTurn = <T,>(f: () => Promise<T>): Promise<T> => {
  const p = last.then(() => new Promise((r) => setTimeout(r, 30))).then(f);
  last = p.catch(() => {});
  return p;
};

async function walk(from: Hit, to: Hit, at: Date): Promise<Walk | null> {
  const ends = await actions.ends(from, [to], at); // the doors a route between them would use
  if ("miss" in ends) return null;
  const [w] = await actions.walksFrom(ends.from, ends.stops, 1, at);
  return w ? { meters: w.walk.meters, seconds: w.walk.seconds, from: w.walk.start, to: w.walk.end } : null;
}

/** The place among those open that adds least to the way, for a stay of STAY. */
async function pause(w: Walk, kinds: NearKind[], leave: Date, free: number, pace: Pace, id: string): Promise<Pause[]> {
  const after = (min: number) => new Date(leave.getTime() + min * 60_000), shut = new Set([spotKey(w.from), spotKey(w.to)]);
  const open = actions.ofKind(kinds).filter((p) => !shut.has(spotKey(p)) && openAt(p, leave).state === "open");
  // a class on several days has the same break on each: walked to once while the same places are open
  const { near, on } = await once(["pause", id, spotKey(w.from), spotKey(w.to), ...open.map(spotKey)], () => inTurn(async () => {
    const near = await actions.walksFrom(w.from, open, TRY, leave);
    return { near, on: await actions.walksTo(near.map((n) => n.place), w.to, leave) };
  }));
  const all = near.flatMap(({ place, walk }): Pause[] => {
    const next = on.find((o) => o.place === place);
    if (!next) return [];
    const there = walkMin(walk, pace), back = walkMin(next.walk, pace);
    const then = openAt(place, after(there + STAY)); // still open once there for a while
    return free - there - back >= STAY && then.state === "open" ? [{ place, stop: walk.end, there, on: back, until: then.until }] : [];
  });
  return all.length ? [all.reduce((a, b) => (b.there + b.on < a.there + a.on ? b : a))] : [];
}

const known = new Map<string, Promise<unknown>>();
/** What f finds, kept under its key while the page is open; a failed one is asked again. */
function once<T>(key: string[], f: () => Promise<T>): Promise<T> {
  const k = key.join("|"), was = known.get(k);
  if (was) return was as Promise<T>;
  const p = f();
  known.set(k, p);
  p.catch(() => known.delete(k));
  return p;
}
/** What a walk depends on besides its ends and time, so a change asks for it again. */
const basis = (s: UIState) => JSON.stringify([s.prefs, s.pace, s.buildings.length, !!s.facts, !!s.dining, !!s.osm]);
/** The walk between two places, left at `at` (campus "2026-12-23T10:50"); null when there is no way. */
export const walkBetween = (s: UIState, from: Hit, to: Hit, at: string) =>
  once(["walk", hitKey(from), hitKey(to), at, basis(s)], () => inTurn(() => walk(from, to, fromCampusIso(at))));
/** What to do in a break of `free` minutes with this walk in it: something to eat, then somewhere to study; none in a short one. */
export const pausesOn = async (s: UIState, w: Walk, at: string, free: number) =>
  (free < LONG ? [] : (await Promise.all(OFFER.map((kinds) => pause(w, kinds, fromCampusIso(at), free, s.pace, basis(s) + kinds)))).flat());
/** The two ends of an entry's leg are one place. */
export const samePlace = (a: Entry, b: Entry) => !!a.place && a.place.key === b.place?.key;
