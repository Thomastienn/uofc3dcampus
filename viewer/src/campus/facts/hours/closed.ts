// Whether a building is open at a time, from its Campus Security hours rows (hours.ts) and their dated days (dated.ts), and what that means for a route:
// which buildings it must go round (closed when it gets there) and what to warn about. Leaving a closed building is free,
// so only the time a route goes in matters. Pure (no DOM, no store).
import { addDays } from "../../../booking/slots.ts";
import type { Entry } from "../../../route/nav.ts";
import { PACES, type Pace } from "../../../route/prefs.ts";
import { campusClock, campusIso, momentSay, week, type HoursRow } from "./hours.ts";

/** Open, closed (secured, or outside its hours), or unknown (no rows, or a row not read or silent about that day: never
 *  taken as open or closed). `until`: when that changes (closes at, opens at), null when not known. */
export interface OpenState { state: "open" | "closed" | "unknown"; until: Date | null }

const DAY = 1440;
/** Days looked ahead for the next opening: longer than the holiday closure. */
const AHEAD = 30;
/** A building's state at `at`: open when any row is open (one door in is enough), closed only when every row is read and closed. A date
 *  the list names goes before its week day; the next opening is not known past a day the list does not say. */
export function stateAt(rows: HoursRow[] | undefined, at: Date): OpenState {
  const all = (rows ?? []).map((r) => ({ w: week(r), dates: r.dates })), { day, min } = campusClock(at), today = campusIso(at).slice(0, 10);
  /** Each row's hours k days from today; null when one does not say. */
  const on = (k: number) => {
    const days = all.map(({ w, dates }) => dates?.[addDays(today, k)] ?? w?.[(day + k) % 7] ?? "unknown");
    return days.every((d) => d !== "unknown") ? days : null;
  };
  const now = on(0);
  if (!all.length || !now) return { state: "unknown", until: null };
  const later = (m: number) => new Date(at.getTime() + (m - min) * 60_000);
  const open = now.flatMap((d) => (d !== "secured" && min >= d.open && min < d.close ? [d.close] : []));
  if (open.length) return { state: "open", until: later(Math.max(...open)) };
  for (let k = 0; k <= AHEAD; k++) {
    const days = on(k);
    if (!days) break;
    const opens = days.flatMap((d) => (d !== "secured" && (k || d.open > min) ? [d.open] : []));
    if (opens.length) return { state: "closed", until: later(k * DAY + Math.min(...opens)) };
  }
  return { state: "closed", until: null };
}
/** Whether the list's dated words, not its week, give the building's hours on `at`'s day. */
export const isDated = (rows: HoursRow[] | undefined, at: Date) => !!rows?.some((r) => r.dates?.[campusIso(at).slice(0, 10)]);

/** When a walk leaving at `leave` gets to an entry at `pace` (climbing seconds count at any pace). */
export const eta = (leave: Date, e: Pick<Entry, "meters" | "seconds">, pace: Pace) =>
  new Date(leave.getTime() + (e.meters / PACES[pace]) * 60_000 + e.seconds * 1000);

/** A campus walk is shorter than this: a building closed at the leave time and for this long after is closed whenever the route gets there. */
const WALK_MAX_MS = 60 * 60_000;

/** Buildings to route round: those of `all` closed from the leave time on for longer than any walk, then by routing, adding every
 *  building the route goes into that is closed when it gets there, and again, at most `passes` times (a new way may go into
 *  another). Without the first step a night route found 3 closed buildings a pass and still went through 7. `find`: the route on a closed set. */
export function closedOnWay<R extends { entries: Entry[] }>(find: (closed: ReadonlySet<string>) => R | null, rows: (b: string) => HoursRow[] | undefined,
  leave: Date, pace: Pace, all: Iterable<string> = [], passes = 3): Set<string> {
  const closed = new Set([...all].filter((b) => {
    const s = stateAt(rows(b), leave);
    return s.state === "closed" && (!s.until || s.until.getTime() - leave.getTime() > WALK_MAX_MS);
  }));
  for (let k = 0; k < passes; k++) {
    const r = find(closed), more = r?.entries.filter((e) => !closed.has(e.b) && stateAt(rows(e.b), eta(leave, e, pace)).state === "closed") ?? [];
    if (!more.length) break;
    more.forEach((e) => closed.add(e.b));
  }
  return closed;
}

/** Closing this soon after the route gets there is worth a warning. */
const SOON_MIN = 15;
/** What to tell about a building the route goes into: closed when it gets there (and when it opens), in time only at a fast
 *  pace, closing soon after, or that its hours then are not known. `at`: when the route gets there at the user's pace; `change`: when it
 *  opens or closes; `dated`: by the list's dated words, not its week. */
export interface HoursWarning { b: string; kind: "closed" | "hurry" | "closing" | "unknown"; at: Date; change: Date | null; dated?: true }

/** Warnings for a route's entries (each building once, its first way in). */
export function warnings(entries: Entry[], rows: (b: string) => HoursRow[] | undefined, leave: Date, pace: Pace): HoursWarning[] {
  const seen = new Set<string>();
  return entries.flatMap((e): HoursWarning[] => {
    if (seen.has(e.b)) return [];
    seen.add(e.b);
    const at = eta(leave, e, pace), s = stateAt(rows(e.b), at);
    if (s.state === "unknown") return [{ b: e.b, kind: "unknown", at, change: null }];
    if (s.state === "closed") {
      const fast = stateAt(rows(e.b), eta(leave, e, "fast"));
      return [fast.state === "open" ? { b: e.b, kind: "hurry", at, change: fast.until } : { b: e.b, kind: "closed", at, change: s.until, ...(isDated(rows(e.b), at) && { dated: true as const }) }];
    }
    return s.state === "open" && s.until && s.until.getTime() - at.getTime() < SOON_MIN * 60_000 ? [{ b: e.b, kind: "closing", at, change: s.until }] : [];
  });
}

/** Closed buildings a Unicard still opens at night, as their own pages say: TFDL (libanswers.ucalgary.ca/faq/211795); not over a holiday ("No Access"). */
const UNICARD = new Set(["TFDL"]);

/** One warning in words, short enough for one line of the route panel. */
export function warningSay(w: HoursWarning): string {
  if (w.kind === "closed" && !w.dated && UNICARD.has(w.b)) return `${w.b} closed when you get there (${momentSay(w.at, w.at)}), Unicard needed${w.change ? ` until ${momentSay(w.change, w.at)}` : ""}`;
  if (w.kind === "closed") return `${w.b} closed when you get there (${momentSay(w.at, w.at)})${w.change ? `, opens ${momentSay(w.change, w.at)}` : ""}`;
  if (w.kind === "hurry") return `${w.b} closes ${w.change ? momentSay(w.change, w.at) : "soon"}: in time only at a fast pace`;
  return `${w.b} closes ${w.change ? momentSay(w.change, w.at) : "soon"}, you get there ${momentSay(w.at, w.at)}`;
}

/** Buildings in words, at most three named: "AD", "AD and SS", "AD, SS, MS and 4 more". */
const list = (bs: string[]) =>
  bs.length > 3 ? `${bs.slice(0, 3).join(", ")} and ${bs.length - 3} more` : bs.length > 1 ? `${bs.slice(0, -1).join(", ")} and ${bs[bs.length - 1]}` : bs[0];

/** Buildings a route goes round as closed, in words: "Goes round AD and SS (closed)". */
export const shutSay = (bs: string[]) => `Goes round ${list(bs)} (closed)`;
/** A way offered to card holders, by the closed buildings it goes into: "Through AD and SS (closed)". */
export const throughSay = (bs: string[]) => `Through ${list(bs)} (closed)`;

/** The route panel's lines about the hours, so a night route is not a wall of warnings: the buildings on the way closed
 *  when it gets there in one line (it goes in all the same: no other way), the destination's `dest` own warning, each
 *  hurry or closing one, those of unknown hours in one line, then what it goes round (`quiet`). `closed`: a closed line, else a time one. */
export function hoursNotes(ws: HoursWarning[], shut: string[], dest: string | undefined): { text: string; closed: boolean; quiet?: true }[] {
  const on = ws.filter((w) => w.kind === "closed" && w.b !== dest).map((w) => w.b), unknown = ws.filter((w) => w.kind === "unknown").map((w) => w.b);
  return [
    ...(on.length ? [{ text: `Goes through ${list(on)}, closed then: card needed`, closed: true }] : []),
    ...ws.filter((w) => w.kind !== "unknown" && (w.kind !== "closed" || w.b === dest)).map((w) => ({ text: warningSay(w), closed: w.kind === "closed" })),
    ...(unknown.length ? [{ text: `${list(unknown)} may be closed when you get there: hours not known`, closed: false }] : []),
    ...(shut.length ? [{ text: shutSay(shut), closed: true, quiet: true as const }] : []),
  ];
}

/** The leave time control's label: "Leave now", "Leave 18:30", or "Leave Fri 18:30" when not on `now`'s campus date. */
export const leaveSay = (at: Date | null, now: Date) => (at ? `Leave ${momentSay(at, now)}` : "Leave now");
