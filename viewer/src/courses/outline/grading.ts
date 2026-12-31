// What a course's outlines say of its grade (data/grading/<SUBJECT>.json, written by bake/courses.ts with bake/grading.ts), which of
// them its card shows and how it words them. How it changed over the terms and compares: history.ts. Pure but for the fetch.
import { fits } from "../../campus/facts/hints.ts";
import { termOrder, type Outlines } from "../courses.ts";

/** What a part of the grade is, as scripts/outline_facts.py reads it from its name. final: an exam; exam: any other test. */
export type Kind = "final" | "exam" | "quiz" | "lab" | "assignment" | "project" | "presentation" | "paper" | "participation" | "other";
/** Where a part is held. Never a room: which rooms classes and tests are in is not shown (PRODUCT.md). */
export const PLACES = { lecture: "in the lecture", class: "in class", lab: "in the lab", tutorial: "in the tutorial", outside: "outside class hours", registrar: "on the Registrar's exam schedule" };
/** A day and, where printed, the time ("19:00") and length of it. */
export interface When { date?: string; time?: string; minutes?: number }
/** A part of the grade. due: the printed words, where they say more than a day, a time and a place do. old: they give a date that cannot be
 *  in the term, so it is in `due` only. */
export interface Part extends When { name: string; weight: number; kind: Kind; at?: keyof typeof PLACES; how?: "in person" | "online"; due?: string; old?: true; note?: string }
/** Something outside class hours that is no part of the grade: a deferred midterm, a field trip. say: as printed, when its date is not one to plan by. */
export interface Outside extends When { what: string; say?: string }
export interface Book { text: string; need: string }
/** What an outline says. of: the term the file itself is for, when that is another one. textbooks: [] none needed, null not said. */
export interface Said { parts: Part[]; of?: string; approved?: string; bonus?: Part[]; outside?: Outside[]; cutoffs?: Record<string, number>; textbooks: Book[] | null; exams?: string; pass?: string; fees?: string }
/** One outline of a term, for all the sections whose outlines say the same. said: null when we could not read what its grade is made of. */
export interface Outline { sections: (string | null)[]; url: string; read: string; said: Said | null }

/** The kinds as the terms and courses are compared by: a course calls its homework something else each year. */
export type Group = "final" | "tests" | "quizzes" | "labs" | "work" | "other";
export const GROUPS: Record<Kind, Group> = { final: "final", exam: "tests", quiz: "quizzes", lab: "labs", assignment: "work", project: "work", presentation: "work", paper: "work", participation: "other", other: "other" };
/** How much of the grade each group is, none left out. */
export type Mix = Partial<Record<Group, number>>;
/** The outlines of a term that we could read, by what their grade is made of: one, unless the sections differ. */
export interface TermMix { term: string; mixes: Mix[] }
/** What the courses of a subject at one level have for a final: the middle one of `of` courses, `none` of which have none. */
export interface Usual { final: number; of: number; none: number }
/** shown: the outlines of each term a card can be on, and of the newest one; terms: every term read, newest first. */
export interface Graded { level: string; shown: { term: string; outlines: Outline[] }[]; terms: TermMix[] }
export interface GradingFile { courses: Record<string, Graded | undefined>; usual: Record<string, Usual | undefined> }

/** The outlines a card shows: those of its term, else the newest whose words we have, else the newest there is a link to. */
export function pick(outlines: Outlines[], graded: Graded | undefined, term: string | undefined) {
  const of = (t: string) => graded?.shown.find((s) => s.term === t)?.outlines;
  const links = outlines.find((o) => o.term === term) ?? outlines.find((o) => of(o.term)) ?? outlines[0];
  return { links, others: outlines.filter((o) => o !== links), read: of(links.term) ?? [] };
}

/** "LEC 1, LEC 3": the sections an outline is for, told apart from another of the same sections. */
export const forSections = (outlines: Outline[]) => outlines.map(({ sections }, i) => {
  const say = sections.filter(Boolean).join(", ") || "Outline", same = outlines.slice(0, i).filter((o) => o.sections.join() === sections.join()).length;
  return same || say === "Outline" ? `${say} (${i + 1})` : say;
});

const round = (n: number) => Math.round(n * 10) / 10;
export function mixOf(parts: Part[]): Mix {
  const mix: Mix = {};
  for (const p of parts) mix[GROUPS[p.kind]] = (mix[GROUPS[p.kind]] ?? 0) + p.weight;
  return Object.fromEntries(Object.entries(mix).map(([g, n]) => [g, round(n)]).filter(([, n]) => n));
}
/** "30%", or "30 to 40%" for what differs. */
export function percent(ns: number[]) {
  const low = Math.min(...ns), high = Math.max(...ns);
  return low === high ? `${low}%` : `${low} to ${high}%`;
}

/** Whether an outline has a final exam; undefined where its table of weights has none and its rules speak of one, but for the shared line
 *  on "each piece of work" and rules for deferred exams, and do not say that there is none. */
export function hasFinal(parts: Pick<Part, "kind">[], rules: string): boolean | undefined {
  if (parts.some((p) => GROUPS[p.kind] === "final")) return true;
  const said = rules.replace(/\s+/g, " ").replace(/each piece of work \([^.]*/gi, "").replace(/deferred final exams?/gi, "");
  return !/\bfinal exam/i.test(said) || /\b(no|not (have|include) an?)\b[^.]{0,40}\bfinal exam/i.test(said) ? false : undefined;
}
const finalOf = (s: Said) => hasFinal(s.parts, `${s.exams ?? ""}\n${s.pass ?? ""}`);
/** The outline's own words disagree on whether there is a final. */
export const unsure = (s: Said) => finalOf(s) === undefined;

/** "2 midterms", "1 test"; undefined with none, or where one row stands for several ("Tests (best 2 of 3)") and does not say how many. */
function tests(parts: Part[]) {
  const all = parts.filter((p) => p.kind === "exam");
  if (!all.length || all.some((p) => /\b(tests|exams|mid-?\s?terms)\b/i.test(p.name))) return undefined;
  const word = all.every((p) => /mid-?\s?(term|session)/i.test(p.name)) ? "midterm" : "test";
  return `${all.length} ${word}${all.length > 1 ? "s" : ""}`;
}
/** The closed section's line, as much of it as fits beside its title: "Final 40%, 2 midterms", and whose term it is where that is not the one
 *  shown; undefined when no outline could be read, or that term, or that not all were read, does not fit too. It says that there is no final only when every outline was read and none leaves it open. */
export function hintOf(title: string, outlines: Outline[], term: string, shown: string | undefined): string | undefined {
  const said = outlines.flatMap((o) => o.said ?? []), all = said.length === outlines.length;
  if (!said.length) return undefined;
  const finals = said.map((s) => mixOf(s.parts).final ?? 0), counts = new Set(said.map((s) => tests(s.parts))), of = said[0].of ?? term, past = of !== shown && of;
  const final = Math.max(...finals) ? `Final ${percent(finals)}` : all && !said.some(unsure) && (past ? "No final" : "No final exam");
  const partly = !all && "not all read", parts = [final, past, partly, counts.size === 1 ? [...counts][0] : "sections differ"].filter((p) => !!p);
  const least = [final, past, partly].filter((p) => !!p).length; // never less than these
  for (let n = parts.length; n && n >= least; n--) { const say = parts.slice(0, n).join(", "); if (fits(title, say)) return say.replace(/^./, (c) => c.toUpperCase()); }
}

const clock = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
/** "Fri, Feb 5 · 19:00–20:30", with the year where it is not that of the term the card is on (undefined: an outline of another term); a test one takes home says for how long. */
export function whenSay({ date, time, minutes }: When, term: string | undefined) {
  if (!date) return "";
  const day = new Date(`${date}T00:00`).toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric", ...(date.slice(0, 4) !== term?.slice(-4) && { year: "numeric" }) });
  if (!time) return day;
  const start = +time.slice(0, 2) * 60 + +time.slice(3), long = minutes ?? 0;
  if (!long) return `${day} · ${time}`;
  if (start + long < 1440) return `${day} · ${time}–${clock(start + long)}`;
  const [n, unit] = long >= 1440 ? [round(long / 1440), "day"] : [round(long / 60), "hour"];
  return `${day} · ${time}, for ${n} ${unit}${n === 1 ? "" : "s"}`;
}
/** A test whose day is known: what a student puts in a calendar. */
export const fixed = (p: Part) => !!p.date && (p.kind === "final" || p.kind === "exam" || (p.kind === "quiz" && !!p.time));

/** Printed words cut after a whole word, or whole when little would go. */
export function cut(text: string, room: number) {
  if (text.length <= room * 1.25) return text;
  const kept = text.slice(0, room);
  return (/\w/.test(text[room]) ? kept.replace(/\s+\S*$/, "") : kept).replace(/[\s,;:.(]+$/, "");
}

/** What stands over the outline: whose term it is. shown: the term the card is on. We look for outlines on some sites only, so it never says that none is posted. */
export function termSay(term: string, shown: string | undefined) {
  if (term === shown) return undefined;
  if (shown && termOrder(term) > termOrder(shown)) return `This is for ${term}, a later term than ${shown}.`;
  return `This is from ${term}. We have ${shown ? `no outline for ${shown}` : "no newer outline"}, and grading, dates and the textbook may change.`;
}

const files = new Map<string, Promise<GradingFile | null>>();
/** A subject's outlines, fetched once; null when that failed, and tried again on the next open. */
export function loadGrading(subject: string) {
  let p = files.get(subject);
  if (!p) {
    p = fetch(`/grading/${subject}.json`).then((r) => r.json() as Promise<GradingFile>).catch(() => (files.delete(subject), null));
    files.set(subject, p);
  }
  return p;
}
