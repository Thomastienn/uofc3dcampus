// What kind of day a date is at the university: closed, a term break, final exams, classes, or between them, from the
// registrar's academic dates (data/academic_dates.json, dates/read.ts). The one place that knows. Pure.
import { addDays } from "../../../booking/slots.ts";
import type { Credit } from "../../../map/places/amenities.ts";

/** Days are campus dates, "2027-02-15"; `to` only for a range. name: as printed ("Family Day"). */
export interface Days { from: string; to?: string; name: string }
/** covers: the first and last day the page has anything on. open: the first to last entry of a term that has
 *  days not set yet, which is not in terms. A term's null: the page does not print that day. other:
 *  every other dated entry as printed, from null where the page says TBD, or `printed` when its words are not a date; a course card
 *  reads its deadlines (courses/deadlines.ts), the Dates list all of it (dates/list.ts). */
export interface AcademicDates {
  formatVersion: 1; source: string; fetched: string; credits: Credit[]; covers: [string, string]; open?: [string, string][]; closures: Days[]; breaks: Days[];
  terms: { name: string; classes: [string, string | null]; exams: [string, string] }[];
  other?: { from: string | null; to?: string; printed?: string; text: string; term: string }[];
}
/** classes, exams: from the first such day of a term to its last, weekends too. between: none of these. unknown: the file says
 *  nothing about the date, or is not there. */
export type AcademicDay = { kind: "closure" | "break"; name: string } | { kind: "exams" | "classes" | "between" | "unknown" };

export function academicDay(a: AcademicDates | null, date: string): AcademicDay {
  if (!a || date < a.covers[0] || date > a.covers[1]) return { kind: "unknown" };
  const on = (d: Days) => d.from <= date && date <= (d.to ?? d.from);
  const closure = a.closures.find(on), rest = a.breaks.find(on); // a closure inside a break is a closure
  if (closure) return { kind: "closure", name: closure.name };
  if (rest) return { kind: "break", name: rest.name };
  for (const { classes: [first, last], exams } of a.terms) {
    if (exams[0] <= date && date <= exams[1]) return { kind: "exams" };
    // no last day printed (Spring 2027): classes until the exams
    if (first <= date && (last ? date <= last : date < exams[0])) return { kind: "classes" };
  }
  return { kind: a.open?.some(([from, to]) => from <= date && date <= to) ? "unknown" : "between" };
}

/** Every day the university is closed. */
export const closureDays = (a: AcademicDates | null): string[] => (a?.closures ?? []).flatMap(({ from, to = from }) => {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
});

/** The schedule lists classes on these days too, since the class search knows no days off; none of them meet. */
export const classesOff = (d: AcademicDay) => d.kind === "closure" || d.kind === "break";
/** Why a day has no classes, in a line: "Family Day, university closed"; "" when it may have some. */
export const offSay = (d: AcademicDay) =>
  d.kind === "closure" ? `${d.name}, university closed` : d.kind === "break" ? "Term break, no classes" : d.kind === "exams" ? "Final exams, no classes" : "";
