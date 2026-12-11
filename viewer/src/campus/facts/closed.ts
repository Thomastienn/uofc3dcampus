// Whether a building is open at a time, from its Campus Security hours rows (hours.ts), and what that means for a route:
// which buildings it must go round (closed when it gets there) and what to warn about. Leaving a closed building is free,
// so only the time a route goes in matters. Pure (no DOM, no store).
import type { Entry } from "../../route/nav.ts";
import { PACES, type Pace } from "../../route/prefs.ts";
import { campusClock, week, type HoursRow } from "./hours.ts";

/** Open, closed (secured, or outside its hours), or unknown (no rows, or a row not read or silent about that day: never
 *  taken as closed). `until`: when that changes (closes at, opens at; within a week), null when not known. */
export interface OpenState { state: "open" | "closed" | "unknown"; until: Date | null }

const DAY = 1440;
/** A building's state at `at`: open when any row is open (one door in is enough), closed only when every row is read and closed. */
export function stateAt(rows: HoursRow[] | undefined, at: Date): OpenState {
  const weeks = (rows ?? []).map(week), { day, min } = campusClock(at);
  if (!weeks.length || weeks.some((w) => !w || w[day] === undefined)) return { state: "unknown", until: null };
  // shortcut: minutes are added to `at` as they are, so a change across a daylight saving switch is an hour off; rare enough
  const later = (m: number) => new Date(at.getTime() + (m - min) * 60_000);
  const open = weeks.flatMap((w) => { const d = w![day]; return d !== "secured" && d && min >= d.open && min < d.close ? [d.close] : []; });
  if (open.length) return { state: "open", until: later(Math.max(...open)) };
  let next = Infinity;
  for (let k = 0; k < 8; k++)
    for (const w of weeks) {
      const d = w![(day + k) % 7];
      if (d && d !== "secured" && (k || d.open > min)) next = Math.min(next, k * DAY + d.open);
    }
  return { state: "closed", until: next < Infinity ? later(next) : null };
}

/** When a walk leaving at `leave` gets to an entry at `pace` (climbing seconds count at any pace). */
export const eta = (leave: Date, e: Pick<Entry, "meters" | "seconds">, pace: Pace) =>
  new Date(leave.getTime() + (e.meters / PACES[pace]) * 60_000 + e.seconds * 1000);

/** Buildings to route round: found by routing, then adding every building the route goes into that is closed when it gets
 *  there, and again, at most `passes` times (a new way may go into another). `find`: the route on a closed set. */
export function closedOnWay<R extends { entries: Entry[] }>(find: (closed: ReadonlySet<string>) => R | null, rows: (b: string) => HoursRow[] | undefined,
  leave: Date, pace: Pace, passes = 3): Set<string> {
  const closed = new Set<string>();
  for (let k = 0; k < passes; k++) {
    const r = find(closed), more = r?.entries.filter((e) => !closed.has(e.b) && stateAt(rows(e.b), eta(leave, e, pace)).state === "closed") ?? [];
    if (!more.length) break;
    more.forEach((e) => closed.add(e.b));
  }
  return closed;
}

/** Closing this soon after the route gets there is worth a warning. */
export const SOON_MIN = 15;
/** What to tell about a building the route goes into: closed when it gets there (and when it opens), in time only at a fast
 *  pace, or closing soon after. `at`: when the route gets there at the user's pace; `change`: when it opens or closes. */
export interface HoursWarning { b: string; kind: "closed" | "hurry" | "closing"; at: Date; change: Date | null }

/** Warnings for a route's entries (each building once, its first way in). */
export function warnings(entries: Entry[], rows: (b: string) => HoursRow[] | undefined, leave: Date, pace: Pace): HoursWarning[] {
  const seen = new Set<string>();
  return entries.flatMap((e): HoursWarning[] => {
    if (seen.has(e.b)) return [];
    seen.add(e.b);
    const at = eta(leave, e, pace), s = stateAt(rows(e.b), at);
    if (s.state === "closed") {
      const fast = stateAt(rows(e.b), eta(leave, e, "fast"));
      return [fast.state === "open" ? { b: e.b, kind: "hurry", at, change: fast.until } : { b: e.b, kind: "closed", at, change: s.until }];
    }
    return s.state === "open" && s.until && s.until.getTime() - at.getTime() < SOON_MIN * 60_000 ? [{ b: e.b, kind: "closing", at, change: s.until }] : [];
  });
}
