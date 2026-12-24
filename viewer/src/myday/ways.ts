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
/** walk: null when no way between them is known. */
export interface Way { walk: Walk | null; pauses: Pause[] }

/** A walk in the minutes the route's own panel shows. */
export const walkMin = (w: { meters: number; seconds: number }, pace: Pace) => minutes(w.meters, pace, w.seconds);
/** A break is long from this many minutes, and a place is offered only for a stay of at least STAY. Both are ours, by feel. */
const LONG = 40, STAY = 20;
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

async function walk(from: Hit, to: Hit, at: Date): Promise<Walk | null> {
  const ends = await actions.ends(from, [to], at); // the doors a route between them would use
  if ("miss" in ends) return null;
  const [w] = await actions.walksFrom(ends.from, ends.stops, 1, at);
  return w ? { meters: w.walk.meters, seconds: w.walk.seconds, from: w.walk.start, to: w.walk.end } : null;
}

async function pauses(w: Walk, leave: Date, free: number, pace: Pace): Promise<Pause[]> {
  const after = (min: number) => new Date(leave.getTime() + min * 60_000), out: Pause[] = [];
  for (const kinds of OFFER) {
    const open = actions.ofKind(kinds).filter((p) => spotKey(p) !== spotKey(w.to) && spotKey(p) !== spotKey(w.from) && openAt(p, leave).state === "open");
    const near = await actions.walksFrom(w.from, open, TRY, leave);
    const on = await actions.walksTo(near.map((n) => n.place), w.to, leave);
    const all = near.flatMap(({ place, walk }): Pause[] => {
      const next = on.find((o) => o.place === place);
      if (!next) return [];
      const there = walkMin(walk, pace), back = walkMin(next.walk, pace);
      const then = openAt(place, after(there + STAY)); // still open once there for a while
      return free - there - back >= STAY && then.state === "open" ? [{ place, stop: walk.end, there, on: back, until: then.until }] : [];
    });
    if (all.length) out.push(all.reduce((a, b) => (b.there + b.on < a.there + a.on ? b : a)));
  }
  return out;
}

const known = new Map<string, Promise<Way>>();
/** What a way depends on besides its ends and time, so a change asks for it again. */
const basis = (s: UIState) => JSON.stringify([s.prefs, s.pace, s.buildings.length, !!s.facts, !!s.dining, !!s.osm]);
/** The way from `from` (its place) to `to`, left at `at` (campus "2026-12-23T10:50"), kept while the page is open. free: the break, for what to do in it. */
export function wayTo(s: UIState, from: Hit, to: Hit, at: string, free = 0): Promise<Way> {
  const key = [hitKey(from), hitKey(to), at, free, basis(s)].join("|");
  let p = known.get(key);
  if (!p) {
    const leave = fromCampusIso(at);
    p = walk(from, to, leave).then(async (w) => ({ walk: w, pauses: w && free >= LONG ? await pauses(w, leave, free, s.pace) : [] }));
    known.set(key, p);
    p.catch(() => known.delete(key));
  }
  return p;
}
/** The two ends of an entry's leg are one place. */
export const samePlace = (a: Entry, b: Entry) => !!a.place && a.place.key === b.place?.key;
