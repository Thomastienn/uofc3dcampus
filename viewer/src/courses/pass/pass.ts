// PASS study sessions (Peer Assisted Study Sessions): when and where each course's are, from the one schedule the
// university posts per term (data/pass.json, scripts/fetch_pass.py). Study sessions, not classes: their room says nothing
// of where the course is taught. They count as on now only by the registrar's dates of their term. Pure, but for loadPass.
import { academicDay, classesOff, offSay, type AcademicDates } from "../../campus/facts/hours/academic.ts";
import type { Credit } from "../../map/places/amenities.ts";
import { addCredits } from "../../ui/store.ts";
import { day, mins, termDue, termOrder, type CourseIndex, type CourseRef } from "../courses.ts";

/** only: who it is for where the schedule says so ("LEC 01"), else null. day: "Monday". printed: course, day, time and room as printed. */
export interface Session { subject: string; number: string; only: string | null; day: string; start: string; end: string; building: string; room: string; printed: string[] }
/** revised: the day the PDF was last changed. examReviews: where the page lists the review sessions before finals. */
export interface Pass { term: string; fetched: string; revised: string | null; page: string; pdf: string; examReviews: string | null; credits: Credit[]; sessions: Session[] }

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const order = (a: Session, b: Session) => WEEK.indexOf(a.day) - WEEK.indexOf(b.day) || a.start.localeCompare(b.start);
/** A course's sessions through the week. */
export const sessionsOf = (p: Pass | null, subject: string, number: string) =>
  (p?.sessions ?? []).filter((s) => s.subject === subject && s.number === number).sort(order);

/** "Mon 12:00–12:50", and the schedule's own words where its time cannot be right: kept as printed, never corrected. */
export const sessionTime = (s: Session) => `${s.day.slice(0, 3)} ${s.start}–${s.end}`;
/** shortcut: no session is known to start at 21:00 or later; raise it if the university starts one. */
export const oddTime = (s: Session) => (mins(s.end) <= mins(s.start) || s.start >= "21:00" ? `The schedule prints “${s.printed[2]}”.` : "");

/** on: classes of the schedule's term are on that day, so its sessions are too. off (a holiday, the term break) and exams
 *  (from the end of classes): days of the term on which no source says whether they run. ended, early: outside the term. unknown: the registrar's dates do not have the term. */
export type PassDay = { kind: "on" | "off" | "exams" | "ended" | "early" | "unknown"; say: string };
/** The schedule on `today` ("2026-11-16"), and what to say of it; "" while it is on. */
export function passDay(p: Pass, a: AcademicDates | null, today: string): PassDay {
  const term = a?.terms.find((t) => t.name === p.term);
  if (!term) return { kind: "unknown", say: `This schedule is for ${p.term}, so it may be over.` };
  if (today > term.exams[1]) return { kind: "ended", say: `This schedule is from ${p.term}, which has ended.` };
  if (today < term.classes[0]) return { kind: "early", say: `This schedule is for ${p.term}. Classes start ${day(term.classes[0])}.` };
  const on = academicDay(a, today);
  if (on.kind === "classes") return { kind: "on", say: "" };
  return { kind: classesOff(on) ? "off" : "exams", say: `${offSay(on) || `${p.term} classes are over`}. The schedule does not say whether sessions run now.` };
}

/** The term whose schedule may be out while `held`, the one in data/pass.json, is of an older term: from a week before its
 *  classes to the end of its exams; undefined when none is. */
export const passDue = (held: string, a: AcademicDates, today: string) =>
  // no read date for termDue: a later read that found the old schedule again does not count
  a.terms.filter((t) => termOrder(t.name) > termOrder(held) && termDue(t.classes[0], "", today) && today <= t.exams[1]).at(-1)?.name;

/** Whether a search asks for courses with a study session: "PASS", "study sessions today", "courses with a PASS session". */
export const asksPass = (q: string) => /^(courses? )?(with )?(an? )?(pass( study)?( sessions?)?|study sessions?)( today)?$/i.test(q.trim());
/** The courses with a session on `today`, by code, each with its times that day; say: why there are none to list. */
export function passToday(p: Pass, a: AcademicDates | null, ix: CourseIndex, today: string): { courses: (CourseRef & { at: Session[] })[]; say: string } {
  const { kind, say } = passDay(p, a, today), weekday = WEEK[new Date(today + "T00:00Z").getUTCDay()];
  if (kind !== "on") return { courses: [], say };
  const by = new Map<string, CourseRef & { at: Session[] }>();
  for (const s of p.sessions.filter((s) => s.day === weekday).sort(order)) {
    const code = `${s.subject} ${s.number}`;
    if (!by.has(code)) by.set(code, { subject: s.subject, number: s.number, title: ix.subjects[s.subject]?.find(([n]) => n === s.number)?.[1] ?? "", at: [] });
    by.get(code)!.at.push(s);
  }
  return { courses: [...by].sort(([x], [y]) => x.localeCompare(y)).map(([, c]) => c), say: by.size ? "" : `The ${p.term} schedule has none on a ${weekday}.` };
}

let file: Promise<Pass | null> | undefined;
/** Fetched once; null without it, and tried again on the next ask. */
export const loadPass = () =>
  (file ??= fetch("/pass.json").then((r) => r.json() as Promise<Pass>).then((p) => (addCredits(p.credits), p)).catch(() => ((file = undefined), null)));
