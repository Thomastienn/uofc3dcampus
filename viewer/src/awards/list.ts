// The undergraduate awards (data/student_awards.json, scripts/fetch_student_awards.py says its shape): which a student can get, which of
// them a search finds, and when to apply. Pure but for loadAwards.
import { nearText, whenText } from "../dates/list.ts";
import { isOn, monthDay, type Window } from "../dates/strips/year.ts";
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
/** open: only what one can apply for today (isOpen). */
export type Picked = Partial<Record<FilterId, string>> & { open?: boolean };
export const OPEN_NOW = "Open now";
/** The filters in a link ("Arts,1st,Open now"): no two have an option of the same name. */
export const pickedText = (p: Picked) => [...FILTERS.map((f) => p[f.id]), p.open && OPEN_NOW].filter(Boolean).join(",");
export const readPicked = (text = ""): Picked => {
  const said = text.split(",");
  return { ...Object.fromEntries(FILTERS.flatMap((f) => f.options.filter((o) => said.includes(o)).slice(0, 1).map((o) => [f.id, o]))), ...(said.includes(OPEN_NOW) && { open: true }) };
};

/** The most an award pays, null where its value is no amount ("Varies"). */
export function most(value: string): number | null {
  const n = [...value.matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?)/g)].map((m) => Number(m[1].replace(/,/g, "")));
  return n.length ? Math.max(...n) : null;
}
/** A value as a price list has it. pays: the most it comes to, written one way; without one, notes say what it is instead ("Gold Medal"). notes: what the amount alone would get wrong. */
export function priceOf(value: string): { pays?: string; notes: string[] } {
  const n = most(value.replace("€", "$")), has = (re: RegExp) => re.test(value);
  if (n === null) return { notes: [/^variab/i.test(value) ? "Varies" : value.replace("max of ", "") || "Not given"] };
  const notes = [has(/\/year/) && "a year", has(/minimum/) ? "or more" : has(/\bup t|\bmax|\$.*\$/i) && "at most", has(/\bU\.?S/) && "US dollars", has(/\(renewable/i) && "renewable"];
  return { pays: `${has(/€/) ? "€" : "$"}${n.toLocaleString("en-CA", { minimumFractionDigits: n % 1 ? 2 : 0 })}`, notes: notes.filter((x) => x !== false) };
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
  "Undergraduate Bursary": "Student Peer Assistance Bursaries",
};
/** The calendar's row for the application that covers an award: one of its own name before the one its page names; undefined where there is none we know. */
export function applicationOf(a: Award, all: Application[]): Application | undefined {
  const name = a.apply?.replace(/^My UCalgary Portal:\s*/i, "");
  return name ? all.find((x) => a.name.startsWith(x.name)) ?? all.find((x) => x.name.includes(ALSO[name] ?? name)) : undefined;
}
/** What stands for a day to apply by where nobody applies, in the page's own terms. */
export const noForm = (a: Award) => (/nominat/i.test(a.apply ?? "") ? "By nomination" : /no application/i.test(a.apply ?? "") ? "No application needed" : undefined);

/** A printed day as the app writes one: "Sept. 30" as "Sep 30", "March 1" as "Mar 1". */
const short = (say: string) => say.replace(/^([A-Z][a-z]{2})[a-z]*\.?/, "$1");
/** The days a text names, as printed and as those of any year: "Oct. 1", "10-01". */
const daysIn = (text = "") => (text.match(/[A-Z][a-z]+\.? \d+/g) ?? []).flatMap((say) => { const day = monthDay(say); return day ? { say, day } : []; });
/** The days an application takes, every year. open, last: the first and the last; more: what else is printed of the last, "Sept. 30 for fall disbursement; Jan. 15 for winter disbursement". */
export function daysOf({ open, close = "" }: Application): { window: Window; open: string; last: string; more: string } | undefined {
  const [first] = daysIn(open), after = (day: string) => `${day < first.day ? 1 : 0}${day}`;
  // of two last days the later one ends it, which in a window over New Year is the one in January
  const last = first && daysIn(close).sort((a, b) => after(a.day).localeCompare(after(b.day))).at(-1);
  if (!last) return;
  const more = close.startsWith(last.say) ? close.slice(last.say.length).trim() : close;
  return { window: { from: first.day, to: last.day }, open: short(first.say), last: short(last.say), more: more.replace(/^[a-z]/, (c) => c.toUpperCase()) };
}
export const windowOf = (x: Application): Window | undefined => daysOf(x)?.window;

/** The day an award's own page prints to apply from: "(Application Open: February 15, 2027)". */
export function opensOn(a: Award): string | undefined {
  const [, day, year] = /Open: ([A-Z][a-z]+ \d+), (\d{4})/.exec(a.apply ?? "") ?? [];
  return day && `${year}-${monthDay(day)}`;
}
/** The last day to apply for it, with its year: its own, which may be over, or that of the application that covers it while that is open. */
export function lastDay(a: Award, all: Application[], today: string): string | undefined {
  const form = a.closes ? undefined : applicationOf(a, all), window = form && windowOf(form);
  return window && isOn(window, today) ? `${Number(today.slice(0, 4)) + (window.to < today.slice(5) ? 1 : 0)}-${window.to}` : a.closes;
}
/** Whether one can apply for it today. */
export const isOpen = (a: Award, all: Application[], today: string) => !noForm(a) && (opensOn(a) ?? today) <= today && (lastDay(a, all, today) ?? "") >= today;

/** When an award closes, in a row's few words. state: over, or in the next two weeks. The calendar's days have no year, so only one whose application is open can be near. */
export function closing(a: Award, all: Application[], today: string): { say?: string; state?: "past" | "soon" } {
  const last = lastDay(a, all, today), state = isPast(a, today) ? "past" : last && nearText(last, today) ? "soon" : undefined;
  if (a.closes) return { say: `${state === "past" ? "Closed" : "Closes"} ${whenText({ from: a.closes })}${a.closes.slice(0, 4) === today.slice(0, 4) ? "" : `, ${a.closes.slice(0, 4)}`}`, state };
  // "Sept. 30 for fall disbursement; Jan. 15 for winter disbursement", "Oct. 30 - Fall Selection Jan. 30 - Winter Selection": the card has it whole
  const close = applicationOf(a, all)?.close ?? "", days = daysIn(close).map((d) => short(d.say)), each = /; | - /.test(close);
  return { say: days.length ? `Closes ${each ? days.join(" or ") : days[0]}${!each && days.length > 1 ? ", earlier for some" : /earlier/.test(close) ? " or sooner" : ""}` : noForm(a), state };
}
/** Who can get it, by the page's own filters, and only what they narrow: "Law", "2nd, 3rd year", "domestic". */
export function whoOf(a: Award): string[] {
  const only = [
    ...(a.special ?? []), ...(a.teams ?? []), a.faculties?.join(" or ") ?? (a.majors && "some majors"),
    a.years && `${a.years.join(", ").toLowerCase()} year`, ...(a.residency ?? []).map((r) => r.toLowerCase()),
  ].filter((x) => x !== undefined);
  return only.length ? only : ["any faculty", "any year"];
}
/** A long text in paragraphs of a few sentences, as the page's own breaks are lost. No break after "Dr." or "Inc.". */
export const paragraphs = (text: string) => (text.match(/.{200,}?[a-z\d)]{4}[.!?](?= [A-Z])|.+/g) ?? []).map((x) => x.trim());

let file: Promise<AwardsFile | null> | undefined;
/** Fetched when they are first asked for; null when it did not load, and tried again the next time. */
export const loadAwards = () => (file ??= fetch("/student_awards.json").then((r) => (r.ok ? (r.json() as Promise<AwardsFile>) : Promise.reject(new Error(`student_awards.json ${r.status}`)))).catch(() => ((file = undefined), null)));
