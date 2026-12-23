// The next enrolment deadline of a course's term (join a waitlist, drop, add or swap, pay, withdraw), from the Registrar's
// dates (campus/facts/hours/academic.ts). They are printed for regular term courses only: a Block Week, Part B or law
// section keeps its own dates, so it gets none. Pure.
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import { day, type Section } from "./courses.ts";

/** The printed entries that count, start to end: one that names another kind of course ("a Block Week course") must not match. */
const COURSE = "an? ((Fall|Winter|Spring|Summer) (Term )?)?(course|class)";
const COUNTS = [
  `Last day to join ${COURSE} waitlist`,
  "All waitlists cleared.*",
  `Last day to drop ${COURSE} without (financial )?penalty`,
  `Last day to add ?(/|or) ?swap ${COURSE}( without penalty)?`,
  "((Fall|Winter|Spring|Summer) )?(tuition and )?fee payment deadline",
  `Last day to withdraw from ${COURSE}`,
].map((p) => new RegExp(`^${p}$`, "i"));

/** The term's first day with a deadline on or after `today` ("2027-01-10"), and all that fall on it, as printed; null when none is left. */
export function nextDeadline(rows: AcademicDates["other"], term: string, today: string): { date: string; texts: string[] } | null {
  const left = (rows ?? []).flatMap(({ from, text, term: t }) => (t === term && from && from >= today && COUNTS.some((p) => p.test(text)) ? [{ from, text }] : []));
  const date = left.map((r) => r.from).sort()[0];
  return date ? { date, texts: left.filter((r) => r.from === date).map((r) => r.text) } : null;
}

/** What a course card shows for its sections in a term, and when; null when none of them is regular or no deadline is left. */
export function deadlineSay(a: AcademicDates | null, term: string, sections: Section[], today: string): { when: string; what: string } | null {
  const regular = sections.filter((s) => s.session === "Regular"), next = regular.length ? nextDeadline(a?.other, term, today) : null;
  return next && { when: `Next deadline${regular.length < sections.length ? " for regular term sections" : ""}, ${next.date === today ? "today" : day(next.date)}`, what: next.texts.join(". ").replace(/\.$/, "") };
}
