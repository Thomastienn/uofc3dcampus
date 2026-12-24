// The stops on the way of a route in the app: detour.ts run on the loaded campus, its hours and the user's route options.
import { closedOnArrival, routeClock } from "../../campus/facts/hours/spotHours";
import { hitKey, ui, type BuildingRef, type Spot } from "../../ui/store";
import type { navigator, Place } from "../nav";
import { minutes, PACES } from "../prefs";
import { OFF_GRAPH } from "../reach/layer";
import { detours } from "./detour";
import type { Trip } from "./tour";

/** A place as one more stop: the `stops` of the route with it in (`stop` is where the walk meets it), and the minutes there, on from it, and in
 *  all as that route will say. */
export interface OnWay<T extends Spot> { place: T; stop: Spot; stops: Spot[]; there: number; on: number; minutes: number }
/** Least added first. fits: whether a place will do for someone there that many minutes after leaving at `leave` (the route clock's time
 *  without it). minutes: the route's without it, null when there is none. signal: ends the search. */
export type OnTheWay = <T extends Spot>(from: Spot, stops: Spot[], loop: boolean, places: T[],
  opts: { n: number; leave?: Date; fits?: (place: T, there: number) => boolean; signal?: AbortSignal }) => Promise<{ minutes: number | null; found: OnWay<T>[] }>;

/** tripRound: the route of a trip in this order, as the app shows it; slip: what walking its metres outside adds on ice, in seconds. */
export function stopSearch({ campusFinder, navPlace, endsOf, tripRound, slip }: {
  campusFinder: () => Promise<ReturnType<typeof navigator>>; navPlace: (s: Spot) => Place | null; endsOf: (s: Spot | BuildingRef) => Promise<{ end: Spot; at: Place }[]>;
  tripRound: (find: ReturnType<typeof navigator>, pts: Place[], listed: boolean, loop: boolean, at: Date) => { tr: Trip | null }; slip: (outside: number) => number }): OnTheWay {
  return async (from, stops, loop, places, { n, leave = routeClock(), fits = () => true, signal }) => {
    const pts = [from, ...stops].map(navPlace), taken = new Set([from, ...stops].map(hitKey));
    const rest = async () => { await new Promise((r) => setTimeout(r)); signal?.throwIfAborted(); };
    const [find, ends] = await Promise.all([campusFinder(), Promise.all(places.map(endsOf))]), { prefs, pace } = ui.get();
    if (!pts.every((p) => !!p)) return { minutes: null, found: [] };
    const near = (at: Place) => { const v = find.at(at), p = v !== undefined && find.nodes[v].point; return !!p && Math.hypot(p[0] - at.x, p[1] - at.z) <= OFF_GRAPH; };
    const said = (w: Trip) => minutes(w.meters, pace, w.seconds + slip(w.outside));
    const { base, found } = await detours({ find, prefs, pts, loop, n, fits, rest,
      places: places.flatMap((place, i) => (taken.has(hitKey(place)) ? [] : [{ place, ends: ends[i].flatMap(({ end, at }) => (near(at) ? [{ ...at, end }] : [])) }])),
      route: (ps) => tripRound(find, ps, true, loop, leave).tr,
      minutes: (w) => w.meters / PACES[pace] + (w.seconds + slip(w.outside)) / 60,
      closedAt: (after) => closedOnArrival(new Date(leave.getTime() + after * 60_000), pace) });
    return { minutes: base && said(base), found: found.map(({ place, end: { end: stop }, leg, there, trip }) => {
      const all = said(trip), to = Math.max(1, Math.round(there));
      return { place, stop, stops: [...stops.slice(0, leg), stop, ...stops.slice(leg)], there: to, on: Math.max(1, all - to), minutes: all };
    }) };
  };
}
