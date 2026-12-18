// Whether a library unit is open at a time, from its days as the library prints them (read.ts). Pure (no DOM, no store).
import type { OpenState } from "../campus/facts/hours/closed.ts";
import { campusIso, fromCampusIso } from "../campus/facts/hours/hours.ts";
import type { Day, Unit } from "./read.ts";

/** An open state with the library's words: `say`: what a closed day is, as the library puts it ("Closed for exams");
 *  `note`: its words for a day that is neither open nor closed ("By Appointment", "CARD ACCESS"), state unknown. */
export type UnitState = OpenState & { say?: string; note?: string };

/** "7am", "4:45pm", "12pm" as minutes past midnight; NaN when not in that form. */
export function minutes(t: string): number {
  const m = /^(\d{1,2})(?::(\d\d))?\s*([ap])m$/i.exec(t.trim());
  return m ? (+m[1] % 12) * 60 + +(m[2] ?? 0) + (m[3].toLowerCase() === "p" ? 720 : 0) : NaN;
}

/** A day's open spans in minutes from its midnight; one that ends before it starts runs into the next day (to > 1440). null: not understood. */
function spans(d: Day): [number, number][] | null {
  const out = d.hours.map((h): [number, number] => {
    const a = minutes(h.from), b = minutes(h.to);
    return [a, b <= a ? b + 1440 : b];
  });
  return out.some((s) => s.some(Number.isNaN)) ? null : out;
}

/** "Closed for exams" from "CLOSED FOR EXAMS": the library's words, in sentence case when it shouts. */
const sentence = (s: string) => (s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s);
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** The moment `min` minutes past midnight of campus day `date` is. */
const moment = (date: string, min: number) => fromCampusIso(`${addDays(date, Math.floor(min / 1440))}T${String(Math.floor((min % 1440) / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`);

/** A unit at `at`: open until a closing time, closed until the next opening (within the days the library gave), or unknown
 *  (no day for it, "not-set", or words that do not say open or closed, in `note`). */
export function unitAt(u: Unit, at: Date): UnitState {
  const iso = campusIso(at), date = iso.slice(0, 10), min = +iso.slice(11, 13) * 60 + +iso.slice(14, 16);
  const days = new Map(u.days.map((d) => [d.date, d]));
  const today = days.get(date), before = days.get(addDays(date, -1));
  if (!today) return { state: "unknown", until: null };
  const mine = spans(today), carried = before && spans(before);
  const closedWords = today.status === "closed" || (today.status === "text" && /^closed\b/i.test(today.text ?? ""));
  // an overnight span of yesterday that runs on into today; with no yesterday, the morning of a day with an overnight span is not known
  const spill = (carried || []).filter((s) => s[1] > 1440 && min < s[1] - 1440).map((s) => s[1] - 1440);
  if (!closedWords && today.status !== "open" && !spill.length) return { state: "unknown", until: null, ...(today.rendered && { note: today.rendered }) };
  const open = [...(mine ?? []).filter((s) => min >= s[0] && min < s[1]).map((s) => s[1]), ...spill];
  if (!mine || (!before && !open.length && mine.some((s) => s[1] > 1440 && min < s[1] - 1440))) return { state: "unknown", until: null };
  if (open.length) return { state: "open", until: moment(date, Math.max(...open)) };
  let next: Date | null = null;
  for (let k = 0; k < 14 && !next; k++) {
    const d = k ? days.get(addDays(date, k)) : today, s = d && spans(d);
    const a = s?.filter((x) => k || x[0] > min).map((x) => x[0]);
    if (a?.length) next = moment(addDays(date, k), Math.min(...a));
  }
  return { state: "closed", until: next, ...(closedWords && today.text && { say: sentence(today.text) }) };
}
