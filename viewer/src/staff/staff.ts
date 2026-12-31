// The university's public staff directory (data/staff.json, scripts/fetch_staff.py): who search finds, by name, or by unit where the
// query says staff. Only what the directory prints of a job: it is never joined to what else the app knows of a person. A course card opens a
// teacher's card where we are sure who it is (scripts/build_instructor_staff.py); the card never says what they teach. Pure but for loadStaff.
import type { FindingSource } from "../../../schema/findings.ts";
import { readOn, type FactSource } from "../campus/facts/sources.ts";
import { words } from "../map/places/query/match.ts";

export interface Person {
  name: string; jobs: { title: string; unit?: string }[];
  /** room: as our plan labels it; none where the directory names only the building. */
  offices?: { building: string; room?: string }[];
  email?: string; phone?: string; url: string; source: string; /** where the offices came from another directory */ officeSource?: string;
}
export interface StaffFile { sources: Record<string, FindingSource>; people: Person[] }

/** Rows search shows for a name, and where it asks for staff; the rest are in the directory's own list (DirectoryPanel.tsx). */
const MAX = 8, MAX_ASKED = 60;
const ASKED = new Set(["staff", "directory", "people"]);
/** These ask too, for those with a teaching title: "chemistry professors", "prof lee". */
const TEACHERS = new Set(["professor", "professors", "prof", "profs", "instructor", "instructors", "teacher", "teachers"]);
const TEACH = new Set(["professor", "instructor", "lecturer"]);
/** Typed before a name, and in none the directory prints. */
const TITLES = new Set(["dr", "mr", "mrs", "ms"]);

/** What a printed name has after the last name: "(On Leave)", "Jr." */
const AFTER = /\s*\(.*?\)|,?\s+(?:jr|sr)\.?$/gi;
/** Each person's words, kept: the directory has thousands of people and search asks on every key press. */
const kept = new WeakMap<Person, { name: string[]; last: string[]; job: string[] }>();
function wordsOf(p: Person) {
  let w = kept.get(p);
  if (!w) kept.set(p, (w = { name: words(p.name), last: words(p.name.replace(AFTER, "").trim().toLowerCase().split(" ").at(-1)!), job: words(p.jobs.map((j) => `${j.title} ${j.unit ?? ""}`).join(" ")) }));
  return w;
}

/** The people q names, or, where it asks for staff ("chemistry staff"), those whose title or unit it names. asked: it asks for staff, so they come first.
 *  A name needs two words, one typed whole, or four letters of one: "sci" is a place or a course before it is a person.
 *  subjects: each subject's name by code, so "cpsc staff" asks for computer science. browse: q asks for staff and says no more.
 *  all: how many listStaff has for q, where hits are only the first of them. */
export function findStaff(people: Person[], q: string, subjects: Record<string, string> = {}): { hits: Person[]; asked: boolean; browse?: boolean; whole?: boolean; all?: number } {
  const { terms, asked } = read(q);
  if (asked && !terms.length) return { hits: [], asked, browse: true };
  if (terms.join("").length < 3) return { hits: [], asked: false };
  const { hits, whole } = match(people, q, subjects, asked), most = asked ? MAX_ASKED : MAX, all = hits.length > most && { all: listStaff(people, q, null, subjects).length };
  return { hits: hits.slice(0, most), asked: asked && hits.length > 0, ...(!asked && { whole }), ...all };
}
/** Everyone, in the directory's order: those q names or whose title or unit it names, or with nothing typed those with a last name on this letter, null for any.
 *  A last name of two parts is under both letters, in its place there: the directory files Meade-Clift under C alone. */
export function listStaff(people: Person[], q: string, letter: string | null, subjects: Record<string, string> = {}): Person[] {
  if (words(q).length) return match(people, q, subjects, true).hits;
  if (!letter) return people;
  return people.flatMap((p) => { const part = wordsOf(p).last.find((w) => w.startsWith(letter)); return part ? [{ p, part }] : []; }).sort((a, b) => a.part.localeCompare(b.part)).map((x) => x.p);
}
/** What q says besides that it asks for staff; teach: for those who teach. */
function read(q: string) {
  const all = words(q).filter((t) => !TITLES.has(t)), terms = all.filter((t) => !ASKED.has(t) && !TEACHERS.has(t));
  return { terms, asked: terms.length < all.length, teach: all.some((t) => TEACHERS.has(t)) };
}
function match(people: Person[], q: string, subjects: Record<string, string>, asked: boolean): { hits: Person[]; whole?: boolean } {
  const { terms, teach } = read(q);
  const starts = (ws: string[], ts: string[]) => ts.every((t) => ws.some((w) => w.startsWith(t))), whole = (p: Person) => wordsOf(p).name.includes(terms[0]), teaches = (p: Person) => !teach || wordsOf(p).job.some((w) => TEACH.has(w));
  if (!terms.length) return { hits: people.filter(teaches) };
  let named = people.filter((p) => starts(wordsOf(p).name, terms) && (whole(p) || teaches(p)) && (asked || terms.length > 1 || terms[0].length > 3 || whole(p)));
  if (terms.length === 1) named = [...named.filter(whole), ...named.filter((p) => !whole(p))];
  if (!asked) return { hits: named, whole: named.some((p) => terms.every((t) => wordsOf(p).name.includes(t))) };
  const here = new Set(named), unit = (ts: string[]) => people.filter((p) => !here.has(p) && starts(wordsOf(p).job, ts) && teaches(p));
  let hits = [...named, ...unit(terms)];
  if (!hits.length) hits = unit(terms.flatMap((t) => words(subjects[t.toUpperCase()] ?? t)));
  return { hits };
}

/** Whether a job of theirs has a teaching title. */
export const isTeacher = (p: Person) => wordsOf(p).job.some((w) => TEACH.has(w));
/** Their name without what the directory prints after it, as other sites know them. */
export const plainName = (p: Person) => p.name.replace(AFTER, "").trim();
/** A person's id in a link: their own page, or where a directory has one page for all, that page and their name. No name alone will do: some are two people's. */
export const personId = (p: Person) => p.url.replace("https://", "") + (p.source === "profiles" ? "" : `#${p.name}`);
/** What a row says under each name: the job, and the department too where another row shown has the same last name. */
export function jobLines(people: Person[]): string[] {
  const last = people.map((p) => plainName(p).split(" ").at(-1));
  return people.map(({ jobs: [{ title, unit }] }, i) => (unit && last.indexOf(last[i]) !== last.lastIndexOf(last[i]) ? `${title}, ${unit.replace(/^(.+, )?(Department|Faculty) of /, "")}` : title));
}
export const officeText = (o: { building: string; room?: string }) => [o.building, o.room].filter(Boolean).join(" ");

/** One row, or two where another directory gave the office. */
export function staffSources({ sources }: StaffFile, p: Person): FactSource[] {
  const row = (what: string, id: string, url: string): FactSource => ({ what, kind: "fact", source: sources[id].name, url, date: readOn(sources[id].read),
    note: id === "profiles" ? "People edit their own entry, and it has no date." : "The page has no date." });
  return p.officeSource ? [row("Name, job and contact", p.source, p.url), row("Office", p.officeSource, sources[p.officeSource].url)] : [row("Name, job, contact and office", p.source, p.url)];
}

let file: Promise<StaffFile | null> | undefined;
/** Fetched when a search first needs it; null when it did not load, and tried again on the next search. */
export const loadStaff = () => (file ??= fetch("/found/staff.json").then((r) => (r.ok ? (r.json() as Promise<StaffFile>) : Promise.reject(new Error(`staff.json ${r.status}`)))).catch(() => ((file = undefined), null)));
