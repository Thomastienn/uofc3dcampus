// Courses: the university's catalog and each term's class sections (bake/courses.ts). A course has no place: the
// public class search hides rooms (docs/research/class-schedule.md), so a course is found and read, never routed to; only its
// PASS study sessions have a published room (pass/). The building its classes are probably in is a guess, kept apart (where.ts).
// Search lists courses by code only ("CPSC", "cpsc 219", "courses"), never by title, so place searches stay clean.
import { academicDay, classesOff, type AcademicDates } from "../campus/facts/hours/academic.ts";
import type { Credit } from "../map/places/amenities.ts";
import { addCredits } from "../ui/store.ts";
import type { Seats } from "./seats.ts";

/** One catalog record, every field data/courses.json gives. */
export interface Course {
  code: string; subject: string; number: string; title: string; shortTitle: string; description: string; career: string; faculty: string;
  departments: string[]; units: { min: number; max: number; operator: string }; gfcHours: string; components: { code: string; name: string }[];
  inCalendar: boolean; effectiveFrom: string; subjectName: string;
}
/** days: "MoWeFr"; a meeting with no set time has `time: "TBA"` instead. */
export interface Meeting { days?: string; start?: string; end?: string; time?: string; from?: string; to?: string }
/** status: "Open" (seats left), "Wait List" (full, with a queue for a seat) or "Closed" (full or not taking students), on the day fetched. */
export interface Section { subject: string; number: string; section: string; component: string; session: string; meetings: Meeting[]; location: string; status?: string; instructors?: string[]; seats?: Seats; [field: string]: unknown }
/** to: the day of its last meeting; fetched: the day its sections were read from the class search; enrolment: data/enrolment/<id>.json is there (pulse.ts);
 *  cleared: the day its wait lists are (seats.ts). */
export interface Term { id: string; name: string; to: string; fetched: string; enrolment?: boolean; cleared?: string }
/** data/course_index.json: every course's [number, title] by subject code. load: addLoad's counts by date ("2027-01-11").
 *  fetched: the day the catalog was read. names: each subject's name by code ("CPSC": "Computer Science"), as descriptions write it.
 *  free: the undergraduate courses of the next term that list no prerequisite and had a seat left when its sections were read.
 *  since: the oldest term read, the name of the first in data/offered.json. */
export interface CourseIndex { credits: Credit[]; fetched: string; terms: Term[]; subjects: Record<string, [number: string, title: string][]>; load: Record<string, number[]>; names: Record<string, string>; free?: { term: string; subjects: CourseIndex["subjects"] }; since?: string }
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

/** A course search lists, or a subject with how many courses it has. */
export interface CourseRef { subject: string; number: string; title: string }
export type CourseHit = CourseRef | { subject: string; name: string; count: number };

/** Courses for a search. Only codes match: "cpsc 219" and "CPSC2" list courses, "cpsc" its subject (one row),
 *  "cps" the subjects starting so (3+ letters: shorter is a building code), "courses" every subject, "cpsc courses"
 *  every CPSC course. "no prerequisites" or "no prereqs" with any of these lists from ix.free only. first: the query
 *  names courses, so they list above places. subject: it is a subject's code and nothing more, which
 *  may be a place too ("art", "law"). all: it asks for every subject. free: it asks for no prerequisites. */
export function findCourses(ix: CourseIndex, q: string): { hits: CourseHit[]; first: boolean; subject?: boolean; all?: boolean; free?: boolean } {
  const codes = q.toUpperCase().replace(/\b(NO|WITHOUT)[\s-]+PRE-?REQ(UISITE)?S?\b/, " COURSES "), free = codes !== q.toUpperCase();
  const from = free ? ix.free?.subjects ?? {} : ix.subjects, is = free ? { free } : {};
  const all = codes.split(/[^A-Z0-9.]+/).filter(Boolean), rest = all.filter((w) => !/^COURSES?$/.test(w));
  const asked = rest.length < all.length, none = { hits: [], first: false };
  const row = (s: string): CourseHit => ({ subject: s, name: ix.names[s], count: from[s].length });
  if (!rest.length) return asked ? { hits: Object.keys(from).sort().map(row), first: true, all: true, ...is } : none;
  const m = /^([A-Z]+)(\d[\dA-Z.]*)?$/.exec(rest.join(""));
  if (!m) return none;
  const [, subject, number] = m, list = from[subject];
  if (number || (list && asked))
    return { hits: (list ?? []).filter(([n]) => n.startsWith(number ?? "")).map(([n, title]) => ({ subject, number: n, title })), first: true, ...is };
  if (list) return { hits: [row(subject)], first: false, subject: true };
  if (!asked && subject.length < 3) return none;
  return { hits: Object.keys(from).filter((s) => s.startsWith(subject)).sort().map(row), first: asked, ...is };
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
/** What a section's times leave out: its dates when it does not run the whole term, and where it is when not on main campus. */
export function aside(s: Section): string {
  const dates = s.meetings.flatMap((m) => (m.from && m.to ? [m.from, m.to] : [])).sort();
  return [
    s.session !== "Regular" && dates.length && `${day(dates[0])} to ${day(dates.at(-1)!)}`,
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
/** The checkpoint (its day, and why) a term's data read on `fetched` is too old for on `today`; undefined when it is fresh enough.
 *  shortcut: -7 and +14 days are guesses, not UCalgary's dates; take them from the academic calendar if they miss. */
export const termDue = (start: string, fetched: string, today: string) => {
  const last = ([[14, "add/drop is over"], [-7, "its final timetable is out"]] as const).map(([n, why]) => ({ day: plusDays(start, n), why })).find((c) => c.day <= today);
  return last && fetched < last.day ? last : undefined;
};
/** Why the sections need fetching again on `today`, empty when they do not. They change most around a term's start, so each
 *  term not over is due after its checkpoints; between them it is not. A next term is due when one is left, every 2 weeks
 *  until it is out. */
export const refetchDue = (terms: (Term & { start: string })[], today: string) => {
  const open = terms.filter((t) => t.to >= today);
  const due = open.flatMap((t) => {
    const after = termDue(t.start, t.fetched, today);
    return after ? [`${t.name}: ${after.why}`] : [];
  });
  const last = terms.at(-1);
  if (open.length < 2 && last && plusDays(last.fetched, 14) <= today) due.push("the next term may be out");
  return due;
};

export const DAY_NO: Record<string, number> = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };
export const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
/** Adds sections to load: the main campus classes in session in each half hour (48 a day) of every date one meets on.
 *  Holidays and term breaks are counted as the schedule has them; classesNow leaves them out. */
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
 *  it starts at ("11:00"); null on a date with none, as a holiday or a day of a term break is. */
export function classesNow(load: CourseIndex["load"], a: AcademicDates | null, date: string, min: number) {
  const day = load[date];
  if (!day || classesOff(academicDay(a, date))) return null;
  const peak = Math.max(...day), at = day.indexOf(peak) * 30;
  return { now: day[Math.floor(min / 30)], peak, at: `${Math.floor(at / 60)}:${String(at % 60).padStart(2, "0")}` };
}

let index: Promise<CourseIndex | null> | undefined;
/** The index, fetched once; null when the file is missing or the network is down, and tried again on the next open. */
export const loadCourses = () =>
  (index ??= fetch("/course_index.json").then((r) => r.json() as Promise<CourseIndex>).then((f) => (addCredits(f.credits), f)).catch(() => ((index = undefined), null)));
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
