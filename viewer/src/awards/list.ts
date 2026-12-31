// The undergraduate awards (data/student_awards.json, scripts/fetch_student_awards.py says its shape): which a student can get, which of
// them a search finds, and when to apply. Pure but for loadAwards.
import { nearText, whenText } from "../dates/list.ts";
import { words } from "../map/places/query/match.ts";

export interface Award {
  id: string; name: string; value: string; count?: string; about?: string[]; donor?: string; story?: string;
  type?: string[]; from?: string; faculties?: string[]; majors?: string[]; years?: string[]; residency?: string[]; special?: string[]; teams?: string[];
  apply?: string; applyUrl?: string; closes?: string;
  /** The Students' Union's own awards only: the pages it was read from, its own first. changed: the day one was first seen to say otherwise. */
  pages?: { url: string; read: string; changed?: string }[];
}
/** One row of the awards calendar, its days as printed: "May 1", with no year. */
export interface Application { who: string; group?: string; name: string; open?: string; close?: string; papers?: string; told?: string; paid?: string }
export interface AwardsFile { fetched: string; credits: { what: string; source: string; url: string }[]; applications: Application[]; awards: Award[] }

const PAGE = "https://www.ucalgary.ca/";
export const pageOf = (a: Award) => a.pages?.[0].url ?? PAGE + (a.id.startsWith("node/") ? "" : "registrar/awards/") + a.id;

/** What the list can be narrowed by. An award that names none of a kind is open to all of it, but not so a special one. */
export const FILTERS = [
  { id: "faculties", label: "Faculty", any: "Any faculty", options: ["Arts", "Business", "Education", "Engineering", "Kinesiology", "Law", "Medicine (MD)", "Medicine (non MD)", "Nursing", "Science", "Social Work", "Veterinary Medicine"] },
  { id: "years", label: "Year you are going into", any: "Any year", options: ["1st", "2nd", "3rd", "4th", "5th", "Final", "Graduating"] },
  { id: "residency", label: "Residency", any: "Any residency", options: ["Domestic", "International"] },
  { id: "type", label: "Type", any: "Any type", options: ["Scholarship", "Bursary", "Award", "Athletic", "Prize", "Medal"], strict: true },
  { id: "special", label: "Only for", any: "All students", options: ["Indigenous students", "Mature students", "Single parents", "Students with disabilities"], strict: true },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];
export type Picked = Partial<Record<FilterId, string>>;
/** The filters in a link ("Arts,1st"): no two have an option of the same name. */
export const pickedText = (p: Picked) => FILTERS.flatMap((f) => p[f.id] ?? []).join(",");
export const readPicked = (text = ""): Picked => Object.fromEntries(FILTERS.flatMap((f) => f.options.filter((o) => text.split(",").includes(o)).slice(0, 1).map((o) => [f.id, o])));

/** The most an award pays, null where its value is no amount ("Varies"). */
export function most(value: string): number | null {
  const n = [...value.matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?)/g)].map((m) => Number(m[1].replace(/,/g, "")));
  return n.length ? Math.max(...n) : null;
}
/** Its own day to apply by is over. It may well come again, so it is still listed. */
export const isPast = (a: Award, today: string) => !!a.closes && a.closes < today;

/** Words that ask for awards as such, and those that say nothing about which. */
const ASK = new Set(["scholarship", "scholarships", "bursary", "bursaries", "award", "awards", "financial", "aid"]);
const ASKS = /\b(?:scholarships?|bursar(?:y|ies)|awards?|(?:financial|student) aid|hardship|superwork|wage subsid(?:y|ies)|conference fund(?:s|ing)?|emergency (?:fund(?:s|ing)?|money))\b/i;
const FILL = new Set(["for", "the", "a", "an", "of", "in", "to", "and", "student", "students", "available", "all", "my", "i", "can", "get", "apply", "find", "list", "how", "do", "what", "are", "there", "undergraduate"]);
export const asksAwards = (q: string) => ASKS.test(q);
/** What q says of the award it is after: "engineering" of "scholarships for engineering". */
export const about = (q: string) => words(q).filter((w) => !ASK.has(w) && !FILL.has(w));

/** "bursary" means the kind for those in need, where "scholarship" is said for any award: only the first narrows. */
const saysBursary = (q: string) => /\bbursar(?:y|ies)\b/i.test(q);
/** What the list is opened at for q: nothing where it only says "scholarships". */
export const startOf = (q: string) => (about(q).length || saysBursary(q) ? q.trim() : "");

const own = new WeakMap<Award, { name: string[]; all: string[] }>();
/** An award's words, made once: there are 1,779 to go through at each letter typed. */
function wordsOf(a: Award) {
  let w = own.get(a);
  if (!w) own.set(a, (w = { name: words(a.name), all: words([a.name, ...(a.about ?? []), ...(a.faculties ?? []), ...(a.majors ?? []), ...(a.special ?? []), ...(a.teams ?? []), ...(a.type ?? []), a.donor ?? "", a.story ?? ""].join(" ")) }));
  return w;
}

/** The awards that fit, best first: those with every word of q in the name, those open still, those that name the faculty picked, the largest. Those for some majors, with no faculty given, come after the ones for all. */
export function findAwards(awards: Award[], q: string, picked: Picked, today: string): Award[] {
  const ts = about(q), wants: Picked = { type: saysBursary(q) ? "Bursary" : undefined, ...picked }, has = (ws: string[]) => ts.every((t) => ws.some((w) => w.startsWith(t)));
  const fits = (a: Award) => FILTERS.every((f) => { const want = wants[f.id]; return !want || (a[f.id] ? a[f.id]!.includes(want) : !("strict" in f)); });
  return awards.filter((a) => fits(a) && has(wordsOf(a).all))
    .map((a) => ({ a, rank: (ts.length && !has(wordsOf(a).name) ? 8 : 0) + (isPast(a, today) ? 4 : 0) + (picked.faculties && !a.faculties ? (a.majors ? 2 : 1) : 0), pays: most(a.value) ?? -1 }))
    .sort((x, y) => x.rank - y.rank || y.pays - x.pays || x.a.name.localeCompare(y.a.name)).map((x) => x.a);
}

/** What an award's page calls an application, where the calendar has another name for it. */
const ALSO: Record<string, string> = {
  "High School Prestige Awards": "Prestige Awards", "Medical Elective Awards": "Cumming School of Medicine Elective Awards", "Undergraduate Continuing Awards": "Continuing Undergraduate Awards",
};
/** The calendar's row for the application that covers an award; undefined where it names none we know. */
export function applicationOf(a: Award, all: Application[]): Application | undefined {
  const name = a.apply?.replace(/^My UCalgary Portal:\s*/i, "");
  return name ? all.find((x) => x.name.includes(ALSO[name] ?? name)) : undefined;
}
/** What stands for a day to apply by where nobody applies, in the page's own terms. */
export const noForm = (a: Award) => (/nominat/i.test(a.apply ?? "") ? "By nomination" : /no application/i.test(a.apply ?? "") ? "No application needed" : undefined);

/** When an award closes, in a row's few words. state: over, or in the next two weeks, where its page gives the year; the calendar's days have none. */
export function closing(a: Award, all: Application[], today: string): { say?: string; state?: "past" | "soon" } {
  if (a.closes) {
    const day = `${whenText({ from: a.closes })}${a.closes.slice(0, 4) === today.slice(0, 4) ? "" : `, ${a.closes.slice(0, 4)}`}`;
    return isPast(a, today) ? { say: `closed ${day}`, state: "past" } : { say: `closes ${day}`, state: nearText(a.closes, today) ? "soon" : undefined };
  }
  // "Sept. 30 for fall disbursement; Jan. 15 for winter disbursement", "Oct. 30 - Fall Selection Jan. 30 - Winter Selection": the card has it whole
  const close = applicationOf(a, all)?.close ?? "", days = close.match(/[A-Z][a-z]+\.? \d+/g), each = /; | - /.test(close);
  return { say: days ? `closes ${each ? days.join(" or ") : days[0]}${!each && days.length > 1 ? ", earlier for some" : /earlier/.test(close) ? " or sooner" : ""}` : noForm(a)?.replace(/^[A-Z]/, (c) => c.toLowerCase()) };
}
/** Who can get it, by the page's own filters: "Law", "2nd, 3rd year", "domestic". */
export const whoOf = (a: Award): string[] => [
  ...(a.special ?? []), ...(a.teams ?? []), a.faculties?.join(" or ") ?? (a.majors ? "Some majors" : "Any faculty"),
  a.years ? `${a.years.join(", ").toLowerCase()} year` : "any year", ...(a.residency ?? []).map((r) => r.toLowerCase()),
];

let file: Promise<AwardsFile | null> | undefined;
/** Fetched when they are first asked for; null when it did not load, and tried again the next time. */
export const loadAwards = () => (file ??= fetch("/student_awards.json").then((r) => (r.ok ? (r.json() as Promise<AwardsFile>) : Promise.reject(new Error(`student_awards.json ${r.status}`)))).catch(() => ((file = undefined), null)));
