// Courses: the university's catalog and each term's class sections (bake/courses.ts). A course has no place: the
// public class search hides rooms (docs/research/class-schedule.md), so a course is found and read, never routed to; only its
// PASS study sessions have a published room (pass/). The building its classes are probably in is a guess, kept apart (where.ts).
// What search finds of them: find/.
import { academicDay, classesOff, type AcademicDates } from "../campus/facts/hours/academic.ts";
import type { Credit } from "../map/places/amenities.ts";
import { addCredits } from "../ui/store.ts";
import type { Seats } from "./seats.ts";

/** One catalog record, every field data/courses.json gives. */
export interface Course {
  id: string; code: string; subject: string; number: string; title: string; shortTitle: string; description: string; career: string; faculty: string;
  departments: string[]; units: { min: number; max: number; operator: string }; gfcHours: string; components: { code: string; name: string }[];
  inCalendar: boolean; effectiveFrom: string; subjectName: string;
}
/** days: "MoWeFr"; a meeting with no set time has `time: "TBA"` instead. */
export interface Meeting { days?: string; start?: string; end?: string; time?: string; from?: string; to?: string }
/** status: "Open" (seats left), "Wait List" (full, with a queue for a seat) or "Closed" (full or not taking students), on the day fetched. */
export interface Section { subject: string; number: string; section: string; component: string; session: string; meetings: Meeting[]; location: string; status?: string; instructors?: string[]; seats?: Seats; [field: string]: unknown }
/** from: termStart; to: the day of its last meeting; fetched: the day its sections were read from the class search; enrolment: data/enrolment/<id>.json is there (pulse.ts);
 *  busy: the last day its guess of how busy campus is, data/busy/<id>.json, is for (pulse/busy.ts); cleared: the day its wait lists are (seats.ts). */
export interface Term { id: string; name: string; from: string; to: string; fetched: string; enrolment?: boolean; busy?: string; cleared?: string }
/** data/course_index.json: every course's [number, title, classes] by subject code. classes: how many the terms read have of it, missing for none (bake/courses.ts). load: addLoad's counts by date ("2027-01-11").
 *  fetched: the day the catalog was read. names: each subject's name by code ("CPSC": "Computer Science"), as descriptions write it.
 *  free, by the id of each term not over at the build: its undergraduate courses that list no prerequisite and had a seat left when its sections were read.
 *  noFinal, by term too: its courses whose posted outlines, read on the day `read`, all have no final exam, out of the `of` courses whose outlines could be read.
 *  An index cached before these were by term has one term's list in their place, which no term's id finds. next: the id of the term they open on, the next to start.
 *  since: the oldest term read, the name of the first in data/offered.json. faculties: subjectsByFaculty; missing in an index cached before it came. */
export interface CourseIndex { credits: Credit[]; fetched: string; terms: Term[]; subjects: Record<string, [number: string, title: string, classes?: number][]>; load: Record<string, number[]>; names: Record<string, string>; faculties?: Record<string, string[]>; next?: string; free?: Record<string, { subjects: CourseIndex["subjects"] } | undefined>; noFinal?: Record<string, { subjects: CourseIndex["subjects"]; of: number; read: string } | undefined>; since?: string }
/** A course whose prerequisites or corequisites name another one (requisites.ts namedBy). co: as a corequisite only. terms: the ids of the terms it has sections in. */
export interface Lead extends CourseRef { co?: boolean; terms: string[] }
/** data/subjects/<SUBJECT>.json, all by course number: the courses, their sections by term id, the courses that name them,
 *  and the past terms that had them ("Fall 2025"), oldest first. outlines: by term, newest first; only of courses that have some.
 *  usual: when they usually meet, a guess (where.ts); missing in a file cached before it came. */
export interface SubjectFile { courses: Record<string, Course>; sections: Record<string, Record<string, Section[]> | undefined>; leads: Record<string, Lead[] | undefined>; past: Record<string, string[] | undefined>; outlines?: Record<string, Outlines[] | undefined>; usual?: Record<string, Usual | undefined> }
/** A term a course has outlines for, and their links (data/outlines.json, data/past_outlines.json). sections: "LEC 1", "all lectures". */
export interface Outlines { term: string; links: { sections: string | null; url: string }[] }

/** The week a course's classes most likely have, by kind and season (data/course_patterns.json). guess: "MoWeFr 09:00", or
 *  "MoWe 13:00, Tu 11:00". pct: how often a guess like it was right on later terms, weighed by its subject's record, in tens. terms: the past terms it is built on.
 *  ties: the other weeks as likely as the guess. */
export type Usual = Record<string, Record<string, { guess: string; pct: number; terms: string[]; ties?: number }>>;

/** term: the one picked on its card. from: the course whose card it was opened on. */
export interface CourseRef { subject: string; number: string; title: string; term?: string; from?: CourseRef }
/** A course search lists, or a subject with how many courses it has. said: the word of its description it was found by. */
export type CourseHit = (CourseRef & { said?: string }) | { subject: string; name: string; count: number };
/** data/course_topics.json: the courses with classes ("CPSC 217") by each word that only their descriptions have ("python"). */
export type Topics = Record<string, string[]>;

/** The subjects of each faculty by its code in the catalog ("SC"), in alphabetical order. A subject is under every faculty that gives a quarter of its courses: SENG under Science and Engineering. */
export function subjectsByFaculty(courses: Pick<Course, "subject" | "faculty">[]): Record<string, string[]> {
  const given = new Map<string, string[]>(), by: Record<string, string[]> = {};
  for (const { subject, faculty } of courses) given.set(subject, [...(given.get(subject) ?? []), faculty.split(" - ")[0]]);
  for (const [subject, codes] of [...given].sort(([a], [b]) => (a < b ? -1 : 1)))
    for (const code of new Set(codes)) if (codes.filter((c) => c === code).length >= codes.length / 4) (by[code] ??= []).push(subject);
  return by;
}

/** The Courses card's pages: the subjects of each of the faculties `codes`, and under "other" those of none of them. Empty with an index that does not say. */
export function subjectPages({ subjects, faculties }: CourseIndex, codes: string[]): Map<string, string[]> {
  if (!faculties) return new Map();
  const given = codes.flatMap((c) => (faculties[c] ? [[c, faculties[c]] as const] : [])), within = new Set(given.flatMap(([, s]) => s)), rest = Object.keys(subjects).filter((s) => !within.has(s)).sort();
  return new Map([...given, ...(rest.length ? [["other", rest] as const] : [])]);
}

/** Whether a course's sections have a seat in each kind it needs: an open lecture is no use when every lab is full. */
export const seatsLeft = (sections: Section[]) =>
  sections.length > 0 && sections.every((s) => sections.some((x) => x.component === s.component && x.status === "Open"));

/** "Fall 2024, 2025 · Winter 2026" for the terms a course ran in, so the season it usually runs in shows. */
export function seasons(terms: string[]) {
  const by = new Map<string, string[]>();
  for (const t of terms) { const [season, year] = t.split(" "); by.set(season, [...(by.get(season) ?? []), year]); }
  return [...by].map(([season, years]) => `${season} ${years.join(", ")}`).join(" · ");
}

/** A term's name as a number that grows with time: "Fall 2026" after "Summer 2026". */
export const termOrder = (name: string) => +name.slice(-4) * 4 + ["Winter", "Spring", "Summer", "Fall"].indexOf(name.slice(0, -5));
/** A course's outlines by term, newest first, each link once: two departments can list the same one. */
export function outlinesByTerm(rows: (Outlines["links"][number] & { term: string })[]): Outlines[] {
  const by = new Map<string, Outlines>();
  for (const { term, sections, url } of rows) {
    if (!by.has(term)) by.set(term, { term, links: [] });
    const { links } = by.get(term)!;
    if (!links.some((l) => l.url === url)) links.push({ sections, url });
  }
  return [...by.values()].sort((a, b) => termOrder(b.term) - termOrder(a.term));
}

export const MAIN = "Main UofC Campus";
const DAYS: Record<string, string> = { Mo: "Mon", Tu: "Tue", We: "Wed", Th: "Thu", Fr: "Fri", Sa: "Sat", Su: "Sun" };
export const day = (d: string) => new Date(d + "T00:00").toLocaleDateString("en-CA", { month: "short", day: "numeric" });
/** "Mon Wed" for "MoWe". */
export const weekdays = (days: string) => days.match(/../g)!.map((d) => DAYS[d] ?? d).join(" ");
export const WEEK = ["Mo", "Tu", "We", "Th", "Fr"];
/** The days a list of sections has a column for: the week's five, and a weekend day where any section meets on it. */
export const weekOf = (list: Section[]) => [...WEEK, ...["Sa", "Su"].filter((d) => list.some((s) => s.meetings.some((m) => m.days?.includes(d))))];
/** "Mon Wed 12:30–13:45". */
export const when = (m: Meeting) => (m.days && m.start ? `${weekdays(m.days)} ${m.start}–${m.end}` : "Time to be announced");
/** Whether one of a section's times leaves out more than two weeks between its first and last, as a lab every other week does. Up to two are the reading week and a week off. */
export function skipsWeeks({ meetings }: Pick<Section, "meetings">): boolean {
  const on = new Map<string, Set<number>>();
  for (const { days, start, from, to } of meetings) {
    if (!days || !start || !from || !to) continue;
    for (const d of days.match(/../g)!) {
      const at = Date.parse(from) / 864e5, met = on.get(d + start) ?? new Set();
      for (let x = at + ((DAY_NO[d] - new Date(from).getUTCDay() + 7) % 7); x <= Date.parse(to) / 864e5; x += 7) met.add(x);
      on.set(d + start, met);
    }
  }
  return [...on.values()].some((met) => (Math.max(...met) - Math.min(...met)) / 7 + 1 - met.size > 2);
}
/** What a section's times leave out: its dates when it does not run the whole term, that it skips weeks, and where it is when not on main campus. */
export function aside(s: Section): string {
  const dates = s.meetings.flatMap((m) => (m.from && m.to ? [m.from, m.to] : [])).sort();
  return [
    s.session !== "Regular" && dates.length && `${day(dates[0])} to ${day(dates.at(-1)!)}`,
    skipsWeeks(s) && "Not every week",
    s.location !== MAIN && s.location,
  ].filter(Boolean).join(" · ");
}
/** Who teaches a section, each once, as the class search writes them; none when it says "To be Announced". A section with
 *  several meetings lists a name per line, split by commas. */
export const instructors = (s: Section) => [...new Set((s.instructors ?? []).map((n) => n.replace(/,$/, "").trim()))].filter((n) => n && !/^to be announced$/i.test(n));
/** A search for the name among the University of Calgary's (school 1416) on Rate My Professors: which profile is theirs is not ours to guess. */
export const rateUrl = (name: string) => `https://www.ratemyprofessors.com/search/professors/1416?q=${encodeURIComponent(name)}`;
/** The terms not over on `today` ("2026-12-10"); when all are, the last one. */
export const openTerms = (terms: Term[], today: string) => {
  const open = terms.filter((t) => t.to >= today);
  return open.length ? open : terms.slice(-1);
};

/** The day most Regular sections first meet ("2027-01-11"); a few start early or late. */
export const termStart = (sections: Section[]) => {
  const n: Record<string, number> = {};
  for (const s of sections) if (s.session === "Regular") for (const m of s.meetings) if (m.from) n[m.from] = (n[m.from] ?? 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] ?? "";
};
export const plusDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00Z") + n * 864e5).toISOString().slice(0, 10);

export const DAY_NO: Record<string, number> = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };
export const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
/** Adds sections to load: the main campus classes in session in each half hour (48 a day) of every date one meets on.
 *  Holidays and term breaks are counted as the schedule has them; classesOn leaves them out. */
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
/** The classes in session on main campus in each half hour of `date`; null on a date with none, as a holiday or a day of a term break is. */
export const classesOn = (load: CourseIndex["load"], a: AcademicDates | null, date: string) => (classesOff(academicDay(a, date)) ? null : load[date] ?? null);

let index: Promise<CourseIndex | null> | undefined;
/** The index, fetched once; null when the file is missing or the network is down, and tried again on the next open. */
export const loadCourses = () =>
  (index ??= fetch("/course_index.json").then((r) => r.json() as Promise<CourseIndex>).then((f) => (addCredits(f.credits), f)).catch(() => ((index = undefined), null)));
let topics: Promise<Topics | null> | undefined;
/** The words of descriptions, fetched once a search finds nothing else; null as for the index. */
export const loadTopics = () => (topics ??= fetch("/course_topics.json").then((r) => r.json() as Promise<Topics>).catch(() => ((topics = undefined), null)));
let ids: Promise<Record<string, string>> | undefined;
/** data/course_ids.json: each course ("CPSC 217") by its id in the student system, fetched once someone gives a calendar file; a failed fetch rejects. */
export const loadIds = () => (ids ??= fetch("/course_ids.json").then((r) => r.json() as Promise<Record<string, string>>).catch((e) => { ids = undefined; throw e; }));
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
