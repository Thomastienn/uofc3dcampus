// The enrolment deadlines left in a course's term (join a waitlist, drop, add or swap, pay, withdraw), from the Registrar's
// dates (campus/facts/hours/academic.ts). They are printed for regular term courses only: a Block Week, Part B or law
// section keeps its own dates, so it gets none. Pure.
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import { day, type Section } from "./courses.ts";

/** The printed entries that count, start to end: one that names another kind of course ("a Block Week course") must not match. */
const COURSE = "an? ((Fall|Winter|Spring|Summer) (Term )?)?(course|class)";
/** Each with the few words a closed line has for it, before its day. */
const COUNTS = ([
  [`Last day to join ${COURSE} waitlist`, "Join wait list by"],
  ["All waitlists cleared.*", "Wait lists end"],
  [`Last day to drop ${COURSE} without (financial )?penalty`, "Drop for free by"],
  [`Last day to add ?(/|or) ?swap ${COURSE}( without penalty)?`, "Add or swap by"],
  ["((Fall|Winter|Spring|Summer) )?(tuition and )?fee payment deadline", "Pay fees by"],
  [`Last day to withdraw from ${COURSE}`, "Withdraw by"],
] as const).map(([p, name]) => ({ is: new RegExp(`^${p}$`, "i"), name }));
const nameOf = (text: string) => COUNTS.find((c) => c.is.test(text))?.name;

/** The term's days with a deadline on or after `today` ("2027-01-10"), nearest first, each with all that fall on it, as printed. */
export function deadlinesLeft(rows: AcademicDates["other"], term: string, today: string): { date: string; texts: string[] }[] {
  const left = (rows ?? []).flatMap(({ from, text, term: t }) => (t === term && from && from >= today && nameOf(text) ? [{ from, text }] : []));
  return [...new Set(left.map((r) => r.from))].sort().map((date) => ({ date, texts: left.filter((r) => r.from === date).map((r) => r.text) }));
}

/** What a course card shows for its sections in a term: the nearest in a few words, then every day left. some: not all of its sections are regular.
 *  Null when none is or no deadline is left. */
export function deadlineSay(a: AcademicDates | null, term: string, sections: Section[], today: string): { hint: string; days: ReturnType<typeof deadlinesLeft>; some: boolean } | null {
  const regular = sections.filter((s) => s.session === "Regular"), days = regular.length ? deadlinesLeft(a?.other, term, today) : [], next = days[0];
  return next ? { hint: `${nameOf(next.texts[0])} ${next.date === today ? "today" : day(next.date)}`, days, some: regular.length < sections.length } : null;
}
