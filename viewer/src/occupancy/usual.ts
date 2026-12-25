// How full TFDL usually is on a weekday at a time, worked out from the readings kept of it (history.ts), and the words for
// it on the card. Pure (no DOM, no store).
import { campusIso, fromCampusIso } from "../campus/facts/hours/hours.ts";
import type { FactSource } from "../campus/facts/sources.ts";
import type { History, Reading } from "./history.ts";
import { PAGE } from "./read.ts";

/** Weeks with a reading near the time before anything is said: with three, one odd day (an exam, a storm) cannot set the
 *  middle value; with two it would move it by half. */
export const MIN_WEEKS = 3;
/** A reading this near the time counts for it: the timer runs every 10 minutes, so one missed run is bridged. */
const NEAR = 15 * 60e3;

/** percent: the estimate. weeks: days it is built on, from the first to the last ("YYYY-MM-DD"). time: "14:00", to the 10 minutes. */
export interface Usual { percent: number; weeks: number; from: string; to: string; time: string }

/** The library gives no total, only floors (depth 0), and not their sizes: so the plain average of the floors. */
function fullness({ rows }: Reading) {
  const floors = Object.values(rows).filter(([depth]) => !depth);
  return floors.reduce((sum, [, percent]) => sum + percent, 0) / floors.length;
}

/** The middle of the fullness near at's time on each past day of its weekday; null with fewer than MIN_WEEKS such days. */
export function usual(history: History, at: Date): Usual | null {
  const iso = campusIso(at), today = iso.slice(0, 10), time = `${iso.slice(11, 15)}0`;
  const found = Object.keys(history).sort().flatMap((date) => {
    if (date >= today || (Date.parse(today) - Date.parse(date)) % (7 * 864e5)) return [];
    const then = fromCampusIso(`${date}T${time}`).getTime();
    const r = history[date].filter((x) => Math.abs(x.t - then) <= NEAR).sort((a, b) => Math.abs(a.t - then) - Math.abs(b.t - then))[0];
    return r ? [{ date, full: fullness(r) }] : [];
  }).filter((f) => !Number.isNaN(f.full)); // a page that named no floors that day
  if (found.length < MIN_WEEKS) return null;
  const sorted = found.map((f) => f.full).sort((a, b) => a - b), n = sorted.length;
  const percent = Math.round((sorted[(n - 1) >> 1] + sorted[n >> 1]) / 2);
  return { percent, weeks: n, from: found[0].date, to: found[n - 1].date, time };
}

const say = (date: string, f: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00Z`).toLocaleDateString("en-CA", { ...f, timeZone: "UTC" });
/** "Tuesdays" */
const weekday = (u: Usual) => `${say(u.to, { weekday: "long" })}s`;

/** The card's line in three parts; the middle one is the guess. */
export function usualLine(u: Usual): [before: string, guess: string, after: string] {
  const [from, to] = [u.from, u.to].map((d) => say(d, { month: "short", day: "numeric" }));
  return ["Usually ", `about ${u.percent}% full`, ` on ${weekday(u)} at ${u.time}, by readings ${from} to ${to}`];
}

/** Its row in the card's Sources. */
export function usualSource(u: Usual): FactSource {
  const [from, to] = [u.from, u.to].map((d) => say(d, { year: "numeric", month: "short", day: "numeric" }));
  return {
    what: "How full it usually is", kind: "guess", source: "University of Calgary Libraries: TFDL occupancy", url: PAGE, date: `readings ${from} to ${to}`,
    note: `Worked out from the library’s counts, which this site saves every 10 minutes while the library is open: the average of the floors near ${u.time} on each of ${u.weeks} ${weekday(u)}, then the middle of those. The library gives no total and no floor sizes, so every floor counts the same.`,
  };
}
