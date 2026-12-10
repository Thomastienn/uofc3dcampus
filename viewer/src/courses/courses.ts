// Courses: the university's catalog and each term's class sections (bake/courses.ts). A course has no place: the
// public class search hides rooms (docs/research/class-schedule.md), so a course is found and read, never routed to.
// Search lists courses by code only ("CPSC", "cpsc 219", "courses"), never by title, so place searches stay clean.
import type { Credit } from "../map/places/amenities.ts";
import { addCredits } from "../ui/store.ts";

/** One catalog record, every field data/courses.json gives. */
export interface Course {
  code: string; subject: string; number: string; title: string; shortTitle: string; description: string; career: string; faculty: string;
  departments: string[]; units: { min: number; max: number; operator: string }; gfcHours: string; components: { code: string; name: string }[];
  inCalendar: boolean; effectiveFrom: string;
}
/** days: "MoWeFr"; a meeting with no set time has `time: "TBA"` instead. */
export interface Meeting { days?: string; start?: string; end?: string; time?: string; from?: string; to?: string }
/** status: "Open" (seats left), "Wait List" (full, with a queue for a seat) or "Closed" (full or not taking students), on the day fetched. */
export interface Section { subject: string; number: string; section: string; component: string; session: string; meetings: Meeting[]; location: string; status?: string; [field: string]: unknown }
/** to: the day of its last meeting; fetched: the day its sections were read from the class search. */
export interface Term { id: string; name: string; to: string; fetched: string }
/** data/course_index.json: every course's [number, title] by subject code. load: addLoad's counts by date ("2027-01-11"). */
export interface CourseIndex { credits: Credit[]; terms: Term[]; subjects: Record<string, [number: string, title: string][]>; load: Record<string, number[]> }
/** data/subjects/<SUBJECT>.json: courses by number, and their sections by number, then term id. */
export interface SubjectFile { courses: Record<string, Course>; sections: Record<string, Record<string, Section[]> | undefined> }

/** A course search lists, or a subject with how many courses it has. */
export interface CourseRef { subject: string; number: string; title: string }
export type CourseHit = CourseRef | { subject: string; count: number };

/** Courses for a search. Only codes match: "cpsc 219" and "CPSC2" list courses, "cpsc" its subject (one row),
 *  "cps" the subjects starting so (3+ letters: shorter is a building code), "courses" every subject, "cpsc courses"
 *  every CPSC course. first: the query names courses, so they list above places. all: it asks for every subject. */
export function findCourses(ix: CourseIndex, q: string): { hits: CourseHit[]; first: boolean; all?: boolean } {
  const all = q.toUpperCase().split(/[^A-Z0-9.]+/).filter(Boolean), rest = all.filter((w) => !/^COURSES?$/.test(w));
  const asked = rest.length < all.length, none = { hits: [], first: false };
  const row = (s: string): CourseHit => ({ subject: s, count: ix.subjects[s].length });
  if (!rest.length) return asked ? { hits: Object.keys(ix.subjects).sort().map(row), first: true, all: true } : none;
  const m = /^([A-Z]+)(\d[\dA-Z.]*)?$/.exec(rest.join(""));
  if (!m) return none;
  const [, subject, number] = m, list = ix.subjects[subject];
  if (number || (list && asked))
    return { hits: (list ?? []).filter(([n]) => n.startsWith(number ?? "")).map(([n, title]) => ({ subject, number: n, title })), first: true };
  if (list) return { hits: [row(subject)], first: true };
  if (!asked && subject.length < 3) return none;
  return { hits: Object.keys(ix.subjects).filter((s) => s.startsWith(subject)).sort().map(row), first: asked };
}

/** The calendar's labelled paragraphs ("Prerequisite(s): ...") under one name each, in the order shown. */
const REQS: [RegExp, string][] = [
  [/^pre-?r\w*quisites?(\(s\))? or co-?requisites?(\(s\))?$/i, "Pre- or corequisites"],
  [/^pre-?r\w*quisites?(\(s\))?$/i, "Prerequisites"], [/^co-?requisites?(\(s\))?$/i, "Corequisites"],
  [/^anti-?requisites?(\(s\))?$/i, "Antirequisites"], [/^notes?$/i, "Notes"], [/^also known as( \(formerly\))?$/i, "Also known as"],
];
/** A description split into its plain paragraphs and its labelled requirements; an unknown label stays in `about`. */
export function splitDescription(d: string) {
  const about: string[] = [], reqs: { label: string; text: string }[] = [];
  for (const p of d.split(/\n+/).map((p) => p.trim()).filter(Boolean)) {
    const m = /^([^:]{3,40}):\s*(.+)$/s.exec(p), label = m && REQS.find(([re]) => re.test(m[1].trim()))?.[1];
    if (label) reqs.push({ label, text: m[2] }); else about.push(p);
  }
  return { about, reqs };
}

const MAIN = "Main UofC Campus";
const DAYS: Record<string, string> = { Mo: "Mon", Tu: "Tue", We: "Wed", Th: "Thu", Fr: "Fri", Sa: "Sat", Su: "Sun" };
export const day = (d: string) => new Date(d + "T00:00").toLocaleDateString("en-CA", { month: "short", day: "numeric" });
/** "Mon Wed 12:30–13:45". */
export const when = (m: Meeting) =>
  m.days && m.start ? `${m.days.match(/../g)!.map((d) => DAYS[d] ?? d).join(" ")} ${m.start}–${m.end}` : "Time to be announced";
/** When a section meets, each time once; its dates when it does not run the whole term, and where it is when not on main campus. */
export function times(s: Section): string {
  const dates = s.meetings.flatMap((m) => (m.from && m.to ? [m.from, m.to] : [])).sort();
  return [
    [...new Set(s.meetings.map(when))].join(", "),
    s.session !== "Regular" && dates.length && `${day(dates[0])} to ${day(dates.at(-1)!)}`,
    s.location !== MAIN && s.location,
  ].filter(Boolean).join(" · ");
}
/** The terms not over on `today` ("2026-12-10"); when all are, the last one. */
export const openTerms = (terms: Term[], today: string) => {
  const open = terms.filter((t) => t.to >= today);
  return open.length ? open : terms.slice(-1);
};

const DAY_NO: Record<string, number> = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };
const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
/** Adds sections to load: the main campus classes in session in each half hour (48 a day) of every date one meets on.
 *  shortcut: a holiday or reading week counts as its week day, since the class search lists no days off; a holiday list would fix that */
export function addLoad(load: CourseIndex["load"], sections: Section[]) {
  for (const s of sections) {
    if (s.location !== MAIN) continue;
    for (const m of s.meetings) {
      if (!m.days || !m.start || !m.end || !m.from || !m.to) continue;
      const on = m.days.match(/../g)!.map((d) => DAY_NO[d]);
      for (const d = new Date(m.from + "T00:00Z"); d.toISOString().slice(0, 10) <= m.to; d.setUTCDate(d.getUTCDate() + 1)) {
        if (!on.includes(d.getUTCDay())) continue;
        const day = (load[d.toISOString().slice(0, 10)] ??= Array<number>(48).fill(0));
        for (let i = Math.floor(mins(m.start) / 30); i * 30 < mins(m.end); i++) day[i]++;
      }
    }
  }
}
/** The classes in session on main campus `min` minutes past midnight on `date`, and the most that day with the half hour
 *  it starts at ("11:00"); null on a date with none. */
export function classesNow(load: CourseIndex["load"], date: string, min: number) {
  const day = load[date];
  if (!day) return null;
  const peak = Math.max(...day), at = day.indexOf(peak) * 30;
  return { now: day[Math.floor(min / 30)], peak, at: `${Math.floor(at / 60)}:${String(at % 60).padStart(2, "0")}` };
}

let index: Promise<CourseIndex | null> | undefined;
/** The index, fetched once; null when the file is missing or the network is down. */
export const loadCourses = () =>
  (index ??= fetch("/course_index.json").then((r) => r.json() as Promise<CourseIndex>).then((f) => (addCredits(f.credits), f)).catch(() => null));
const subjects = new Map<string, Promise<SubjectFile>>();
/** A subject's courses and sections, fetched once; a failed fetch is tried again on the next open. */
export function loadSubject(s: string): Promise<SubjectFile> {
  let p = subjects.get(s);
  if (!p) {
    p = fetch(`/subjects/${s}.json`).then((r) => r.json() as Promise<SubjectFile>);
    subjects.set(s, p);
    p.catch(() => subjects.delete(s));
  }
  return p;
}
