// The university's public staff directory (data/staff.json, scripts/fetch_staff.py): who search finds, by name, or by unit where the
// query says staff. Only what the directory prints of a job: it is never joined to what else the app knows of a person. Pure but for loadStaff.
import type { FindingSource } from "../../../schema/findings.ts";
import { readOn, type FactSource } from "../campus/facts/sources.ts";
import { words } from "../map/places/match.ts";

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

/** Each person's words, kept: the directory has thousands of people and search asks on every key press. */
const kept = new WeakMap<Person, { name: string[]; job: string[] }>();
function wordsOf(p: Person) {
  let w = kept.get(p);
  if (!w) kept.set(p, (w = { name: words(p.name), job: words(p.jobs.map((j) => `${j.title} ${j.unit ?? ""}`).join(" ")) }));
  return w;
}

/** The people q names, or, where it asks for staff ("chemistry staff"), those whose title or unit it names. asked: it asks for staff, so they come first.
 *  A name needs two words, or one typed whole: "science" or "ma" is a place or a course before it is a person. */
export function findStaff(people: Person[], q: string): { hits: Person[]; asked: boolean } {
  const all = words(q), terms = all.filter((t) => !ASKED.has(t)), asked = terms.length < all.length;
  if (!terms.length || terms.join("").length < 3) return { hits: [], asked: false };
  const starts = (ws: string[]) => terms.every((t) => ws.some((w) => w.startsWith(t)));
  const named = people.filter((p) => { const ws = wordsOf(p).name; return starts(ws) && (asked || terms.length > 1 || ws.includes(terms[0])); });
  if (!asked) return { hits: named.slice(0, MAX), asked };
  const here = new Set(named);
  return { hits: [...named, ...people.filter((p) => !here.has(p) && starts(wordsOf(p).job))].slice(0, MAX_UNIT), asked };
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
