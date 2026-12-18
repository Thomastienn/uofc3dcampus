// What /api/transit says about one bus stop, for its card (StopSection.tsx): the next departures and the alerts that touch it. Pure.
import type { FactSource } from "../campus/facts/sources.ts";
import { UTC_OFFSET } from "../events/read.ts";
import type { PoiRef } from "../ui/store.ts";
import type { LiveAlert, Transit } from "./read.ts";

/** A stop the answer covers: Calgary Transit's stop ids there (OSM's ref) and its routes; undefined for any other place. */
export function busStop(p: PoiRef) {
  const COVERED = 1500; // m round the world origin: scripts/fetch_transit.py BUS_R
  return p.kind === "stop" && p.stop && Math.hypot(p.x, p.z) <= COVERED ? p.stop : undefined;
}
export type BusStop = NonNullable<PoiRef["stop"]>;

/** at: unix s it leaves; late: s behind schedule where a bus is predicted at this stop, else null; moved: the trip is predicted at
 *  other stops only, so `at` is the timetable's moved by the nearest of them (read.ts combine), not the timetable's own. */
export interface Departure { trip: string; route: string; to: string; at: number; late: number | null; moved: boolean }

/** The stop's departures from unix s `now` on, soonest first; not the buses that end there. */
export function departures(d: Transit, { ids }: BusStop, now: number): Departure[] {
  return d.trips.flatMap((t) => t.stops.flatMap(([id, , at, late], i) =>
    ids.includes(id) && at >= now - 15 && !(t.ends && i === t.stops.length - 1) ? [{ trip: t.id, route: t.route, to: titled(t.headsign), at, late, moved: late === null && t.stops.some((s) => s[3] !== null) }] : []))
    .sort((a, b) => a.at - b.at);
}

/** The alerts that name the stop, then those on its routes. */
export function stopAlerts(d: Transit, { ids, routes }: BusStop): (LiveAlert & { here: boolean; on: string[] })[] {
  return d.alerts.map((a) => ({ ...a, here: a.stops.some((s) => ids.includes(s)), on: a.routes.filter((r) => routes.includes(r)) }))
    .filter((a) => a.here || a.on.length).sort((a, b) => +b.here - +a.here);
}

/** "NORTHMOUNT DR N" as "Northmount Dr N"; MAX is the line's name. */
export const titled = (s: string) => s.toLowerCase().replace(/(^|[\s/'])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/^Max /, "MAX ").replace(/ (Of|Via) /g, (w) => w.toLowerCase());

/** "2 min late", "1 min early", "on time". */
export function lateness(late: number) {
  const m = Math.round(late / 60);
  return m ? `${Math.abs(m)} min ${m > 0 ? "late" : "early"}` : "on time";
}

/** Unix s as Calgary's "23:41". */
export const clock = (s: number) => new Date(s * 1000 + UTC_OFFSET).toISOString().slice(11, 16);

/** The Sources row of a card with the departures on it. */
export const departuresRow = (d: Transit): FactSource => ({
  what: "Departures and alerts", kind: "fact", source: "Calgary Transit, City of Calgary open data", url: d.source.url,
  date: `read today ${clock((d.feeds.trips ?? d.feeds.vehicles ?? d.at / 1000))}, timetable of ${d.source.schedule.fetched}`,
  note: "A live time is Calgary Transit’s prediction for a bus on the road. A scheduled one is its timetable. An estimated one is the timetable moved by how late that bus runs at another stop.",
});
