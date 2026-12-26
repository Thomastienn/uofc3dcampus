// The university's public staff directory (data/staff.json, scripts/fetch_staff.py): who search finds, by name, or by unit where the
// query says staff. Only what the directory prints of a job: it is never joined to what else the app knows of a person. Pure but for loadStaff.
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

/** Rows shown for a name, and for a unit's staff. */
const MAX = 8, MAX_UNIT = 60;
const ASKED = new Set(["staff", "directory", "people"]);
/** These ask too, for those with a teaching title: "chemistry professors", "prof lee". */
const TEACHERS = new Set(["professor", "professors", "prof", "profs", "instructor", "instructors", "teacher", "teachers"]);
const TEACH = new Set(["professor", "instructor", "lecturer"]);
/** Typed before a name, and in none the directory prints. */
const TITLES = new Set(["dr", "mr", "mrs", "ms"]);

/** Each person's words, kept: the directory has thousands of people and search asks on every key press. */
const kept = new WeakMap<Person, { name: string[]; job: string[] }>();
function wordsOf(p: Person) {
  let w = kept.get(p);
  if (!w) kept.set(p, (w = { name: words(p.name), job: words(p.jobs.map((j) => `${j.title} ${j.unit ?? ""}`).join(" ")) }));
  return w;
}

/** The people q names, or, where it asks for staff ("chemistry staff"), those whose title or unit it names. asked: it asks for staff, so they come first.
 *  A name needs two words, one typed whole, or four letters of one: "sci" is a place or a course before it is a person.
 *  subjects: each subject's name by code, so "cpsc staff" asks for computer science. hint: q asks for staff and says no more. */
export function findStaff(people: Person[], q: string, subjects: Record<string, string> = {}): { hits: Person[]; asked: boolean; hint?: boolean; whole?: boolean } {
  const all = words(q).filter((t) => !TITLES.has(t)), teach = all.some((t) => TEACHERS.has(t)), terms = all.filter((t) => !ASKED.has(t) && !TEACHERS.has(t)), asked = terms.length < all.length;
  if (asked && !terms.length) return { hits: [], asked, hint: true };
  if (terms.join("").length < 3) return { hits: [], asked: false };
  const starts = (ws: string[], ts: string[]) => ts.every((t) => ws.some((w) => w.startsWith(t))), whole = (p: Person) => wordsOf(p).name.includes(terms[0]), teaches = (p: Person) => !teach || wordsOf(p).job.some((w) => TEACH.has(w));
  let named = people.filter((p) => starts(wordsOf(p).name, terms) && (whole(p) || teaches(p)) && (asked || terms.length > 1 || terms[0].length > 3 || whole(p)));
  if (terms.length === 1) named = [...named.filter(whole), ...named.filter((p) => !whole(p))];
  if (!asked) return { hits: named.slice(0, MAX), asked, whole: named.some((p) => terms.every((t) => wordsOf(p).name.includes(t))) };
  const here = new Set(named), unit = (ts: string[]) => people.filter((p) => !here.has(p) && starts(wordsOf(p).job, ts) && teaches(p));
  let hits = [...named, ...unit(terms)];
  if (!hits.length) hits = unit(terms.flatMap((t) => words(subjects[t.toUpperCase()] ?? t)));
  return { hits: hits.slice(0, MAX_UNIT), asked: hits.length > 0 };
}

/** "Professor · Department of Chemistry": the first job, its unit without the faculty before it. */
export const jobLine = ({ jobs: [j] }: Person) => [j.title, j.unit?.split(", ").at(-1)].filter(Boolean).join(" · ");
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
