// What the "New hours" tag (NewHours.tsx) on a building's or food outlet's card says: which days differ from the list read
// before. The date is the day we saw the change, not the day it began. Only the regular week counts. Pure.
import { openingHours, type Schedule } from "./dining.ts";
import { week, type HoursRow } from "./hours.ts";
import { isOld } from "../sources.ts";

/** What a refetch replaced: the day it was seen (YYYY-MM-DD) and the old value. */
export interface Changed<T> { date: string; was: T }
/** Each week day's hours in words, 0 Sunday; null when not understood. */
type Week = string[] | null;

/** Days a change stays on the card. shortcut: a guess, change it once it is known how long people need it. */
const SHOWN = 30;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export const rowWeek = (row: Pick<HoursRow, "regular" | "weekend">): Week =>
  week({ place: "", door: null, ...row })?.map((d) => (!d ? "Not listed" : d === "secured" ? "Closed" : `${hhmm(d.open)}-${hhmm(d.close)}`)) ?? null;

/** Meal periods back to back (lunch till 16:00, dinner from 16:00) are one opening, so moving the line between them is no change. */
export function scheduleWeek(x: Schedule): Week {
  const periods = x.meal_periods.map((p) => openingHours(p.opening_hours));
  if (periods.some((p) => !p)) return null;
  return DAYS.map((_, d) => {
    if (periods.every((p) => !p![d])) return "Not listed";
    const out: [number, number][] = [];
    for (const [a, b] of periods.flatMap((p) => p![d] ?? []).sort((p, q) => p[0] - q[0])) {
      const last = out[out.length - 1];
      if (last && a <= last[1]) last[1] = Math.max(last[1], b);
      else out.push([a, b]);
    }
    return out.map(([a, b]) => `${hhmm(a)}-${hhmm(b)}`).join(", ") || "Closed";
  });
}

/** A change in words: the day seen ("Dec 11") and each run of days that differ ("Sat-Sun", is "10:00-20:00", was "10:00-18:00"). */
export interface Change { seen: string; runs: { days: string; is: string; was: string }[] }

/** No runs when a week is not understood; null when nothing differs or it was seen too long ago. */
export function newHours(date: string, is: Week, was: Week, now = new Date()): Change | null {
  if (isOld(date, SHOWN, now)) return null;
  const seen = new Date(`${date}T00:00`).toLocaleDateString("en-CA", { month: "short", day: "numeric" });
  if (!is || !was) return { seen, runs: [] };
  const runs: { from: number; to: number }[] = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    if (is[d] === was[d]) continue;
    const last = runs[runs.length - 1];
    if (last && (last.to + 1) % 7 === d && is[last.to] === is[d] && was[last.to] === was[d]) last.to = d;
    else runs.push({ from: d, to: d });
  }
  return runs.length ? { seen, runs: runs.map((r) => ({ days: r.to === r.from ? DAYS[r.from] : `${DAYS[r.from]}-${DAYS[r.to]}`, is: is[r.from], was: was[r.from] })) } : null;
}
