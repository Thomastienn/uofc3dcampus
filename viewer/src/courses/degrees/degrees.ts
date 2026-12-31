// Every program the university offers, and what each degree says to take, year by year (data/programs.json, scripts/fetch_programs.py
// says its shape): the programs a search asks for, and the words their card uses. Pure but for loadPrograms.
import { dayIn, readOn, type FactSource } from "../../campus/facts/sources.ts";
import { words } from "../../map/places/query/match.ts";
import type { CourseIndex, CourseRef } from "../courses.ts";

/** courses: all of them. set: some courses of a list. */
export type Choice = { courses: string[] } | { set: string } | { text: string };
/** any: one choice is enough. most: units is the most it takes. */
export interface Item { any: Choice[]; units?: number; most?: boolean; note?: string; area?: string; grade?: string; critical?: boolean }
/** term: null where the plan gives the year only. */
export interface PlanTerm { year: number; term: string | null; items: Item[] }
export interface Plan { name: string; note?: string; terms: PlanTerm[] }
export interface Guide { edition: string; url: string; part?: string; visual?: boolean }
/** Every kind of program, in the order a student meets them. says: the words of a search that ask for it. */
export const KINDS = [
  { id: "degree", label: "Undergraduate", says: ["bachelor", "bachelors", "undergraduate"] },
  { id: "minor", label: "Minors", says: ["minor", "minors"] },
  { id: "certificate", label: "Certificates", says: ["certificate", "certificates", "diploma", "diplomas"] },
  { id: "master", label: "Master's", says: ["master", "masters"] },
  { id: "doctor", label: "Doctoral", says: ["phd", "phds", "doctorate", "doctorates", "doctoral"] },
  { id: "specialization", label: "Specializations", says: ["specialization", "specializations"] },
] as const;
export type Kind = (typeof KINDS)[number]["id"];
/** kind: null for a plan the calendar gives without naming its program. departments: the calendar's codes of the faculties and departments that give it. */
export interface Program { code: string; kind: Kind | null; name: string; departments: string[]; effective: string; url: string; plans: Plan[]; guides: Guide[] }
export type Sets = Record<string, { name: string; courses: string[] }>;
export interface ProgramsFile { fetched: string; credits: { what: string; source: string; url: string }[]; programs: Program[]; sets: Sets }

/** What comes before a program's field: "Minor in", "Graduate Certificate in", "Master of Science (MSc) Thesis-based,". After a comma may stand how it is taken, which is no field. */
const TITLE = /^(Minor|(?:Graduate |Embedded )?(?:Certificate|Diploma)|.+?\([A-Za-z]+\)(?: Honours|,? (?:Thesis|Cour?se)-based)?)(?: in |, (?!(?:Course|Thesis|Laddered|Direct|Combined|Medicine)\b)(?:Specialization in )?)(.+?)( - Honours)?$/;
/** "Bachelor of Science (BSc) in Computer Science - Honours": the field, and the credential with its honours. A name without a field stays whole. */
export function titleOf(name: string): { field: string; credential?: string } {
  const m = TITLE.exec(name);
  return m ? { field: m[2], credential: m[1] + (m[3] ? ", Honours" : "") } : { field: name };
}

/** These ask for degrees and say no more. */
const ASK = new Set(["degree", "degrees", "program", "programs", "programme", "programmes", "major", "majors"]);
/** These ask too, for the programs with the word whole in their name. */
const CREDENTIAL = new Set(["bsc", "ba", "bcomm", "bfa", "bkin", "bhsc", "bmus", "honours", "msc", "meng", "mba", "med", "msw", "mfa", "llm"]);
const kindSaid = (t: string) => KINDS.find((k) => (k.says as readonly string[]).includes(t))?.id;
const FILL = new Set(["of", "in", "the", "and", "for", "a", "with", "plan", "plans", "guide", "guides", "requirements", "year", "by", "all", "list", "offered"]);
const GRAD = new Set(["graduate", "grad"]);
const isGrad = (p: Program) => p.kind === "master" || p.kind === "doctor" || p.kind === "specialization" || p.name.startsWith("Graduate ");
/** Alone, a word of a place's name first: the places stay above the degrees. "ba" and "med" alone are the start of too many to answer. */
const PLACE_TOO = new Set(["program", "programs", "programme", "programmes", "major", "majors"]);

/** Whether q asks for degrees at all, before their file is in. */
export const asksDegrees = (q: string) => { const ts = words(q); return !(ts.length === 1 && (ts[0] === "ba" || ts[0] === "med")) && ts.some((t) => ASK.has(t) || CREDENTIAL.has(t) || kindSaid(t)); };

/** The programs q asks for: those whose field starts with its words, or whose code does ("cpsc degree"), then those with the words elsewhere
 *  in their name. Those with a plan come first. first: q asks for them before any place. browse: q names no field, so it asks for the whole
 *  list (ProgramsPanel.tsx), or one kind of it; null for all. */
export function findDegrees(programs: Program[], q: string): { hits: Program[]; first: boolean; browse?: Kind | null } {
  if (!asksDegrees(q)) return { hits: [], first: false };
  const all = words(q), kinds = all.filter((t) => CREDENTIAL.has(t)), of = all.flatMap((t) => kindSaid(t) ?? []), terms = all.filter((t) => !ASK.has(t) && !CREDENTIAL.has(t) && !kindSaid(t) && !FILL.has(t) && !GRAD.has(t)), grad = all.some((t) => GRAD.has(t));
  const first = !all.every((t) => PLACE_TOO.has(t));
  if (!terms.length && !kinds.length) return { hits: [], first, browse: of[0] ?? null };
  const found = programs.flatMap((p) => {
    const name = words(p.name), { field } = titleOf(p.name), own = words(field), starts = (ws: string[]) => (t: string) => ws.some((w) => w.startsWith(t));
    if (!kinds.every((k) => name.includes(k)) || (of.length && !of.includes(p.kind!)) || (grad && !isGrad(p))) return [];
    const near = terms.every((t) => starts(own)(t) || (t.length > 3 && p.code.toLowerCase().startsWith(t)));
    return near || terms.every(starts(name)) ? [{ p, field, rank: (near ? 0 : 4) + (p.plans.length ? 0 : 2) + (/Honours/.test(p.name) ? 1 : 0) }] : [];
  });
  // with nothing named, honours stay beside their own degree
  const by = (r: number) => (terms.length ? r : r >> 1);
  const hits = found.sort((a, b) => by(a.rank) - by(b.rank) || order(a.p) - order(b.p) || a.field.localeCompare(b.field) || a.rank - b.rank).map((x) => x.p);
  return { hits, first: first && hits.length > 0 };
}
const order = (p: Program) => KINDS.findIndex((k) => k.id === p.kind);

/** The programs of one kind, or all, that have each of q's words in their name. */
export function listPrograms(programs: Program[], kind: Kind | null, q: string): Program[] {
  const ts = words(q);
  return programs.filter((p) => (!kind || p.kind === kind) && ts.every((t) => words(p.name).some((w) => w.startsWith(t))));
}

/** "Bachelor of Education (BEd) Four-Year - Elementary Science - On-Campus Pathway": what is taught stands in the middle. */
const PATHWAY = /^.+? \((\w+)\) (.+?) - (.+) - (.+) Pathway$/;
/** "Biostatistics Interdisciplinary Specialization": the credential comes last. */
const LAST = /^(.+?) (Interdisciplinary Specialization|(?:Post-Bachelor's )?Certificate)$/;
/** A program's row in the list, and in a few words what it is there: "Computer Science", "BSc Honours". A name with no field is split at its letters: "Master of Laws", "LLM Thesis-based". */
function placeOf({ name, kind }: Program): { field: string; as: string } {
  const way = PATHWAY.exec(name), last = LAST.exec(name), { field, credential } = titleOf(name), as = (credential ?? name).replace(/^.+? \(([A-Za-z/]+)\),?/, "$1");
  if (way) return { field: way[3].replace(/[()]/g, ""), as: `${way[1]} ${way[2]} ${way[4]}` };
  if (credential) return { field, as };
  if (last) return { field: last[1], as: last[2] };
  return as !== name ? { field: name.slice(0, name.indexOf(" (")), as } : { field, as: KINDS.find((k) => k.id === kind)?.label ?? "Program" };
}
/** A way to take a field: "BSc Honours". */
export interface Way { as: string; program: Program }
/** The programs by field, A to Z, each field once with every way to take it, from bachelor's to doctoral. */
export function byField(programs: Program[]): { field: string; ways: Way[] }[] {
  const by = new Map<string, Way[]>();
  for (const program of programs) { const { field, as } = placeOf(program); by.set(field, [...(by.get(field) ?? []), { as, program }]); }
  const named = (w: Way, _: number, all: Way[]) => (all.some((x) => x !== w && x.as === w.as) ? { ...w, as: `${w.as}, ${w.program.code}` } : w); // the calendar has two of one name
  return [...by].map(([field, ways]) => ({ field, ways: ways.sort((a, b) => order(a.program) - order(b.program) || a.as.localeCompare(b.as)).map(named) })).sort((a, b) => a.field.localeCompare(b.field));
}
/** What a field's row says of year-by-year plans: "Year by year" where each bachelor's has one, as few others do, else which have: "Year by year: BSc". A line of it ends only after a comma. */
export function planSay(ways: Way[]): string {
  const has = ways.filter((w) => w.program.plans.length), degrees = ways.filter((w) => w.program.kind === "degree");
  return !has.length ? "" : (degrees.length ? degrees : ways).every((w) => has.includes(w)) ? "Year by year" : `Year by year:\u00a0${has.map((w) => w.as.replaceAll(" ", "\u00a0")).join(", ")}`;
}

/** Graduate studies and the university as a whole stand among a program's departments too. */
const NO_FACULTY = new Set(["GS", "UCALG"]);
/** Each faculty's programs, by its code. A program is in every faculty it names; one that names departments alone is in the faculty that stands beside
 *  them most often in the file. A few name none and are in no faculty. */
export function byFaculty(programs: Program[], codes: string[]): Map<string, Program[]> {
  const named = (p: Program) => codes.filter((c) => p.departments.includes(c));
  const beside = (d: string) => {
    const all = NO_FACULTY.has(d) ? [] : programs.filter((p) => p.departments.includes(d)).flatMap(named), times = (c: string) => all.filter((x) => x === c).length;
    return [...all].sort((a, b) => times(b) - times(a)).slice(0, 1);
  };
  const of = new Map(programs.map((p) => [p, named(p).length ? named(p) : p.departments.flatMap(beside)]));
  return new Map(codes.map((c) => [c, programs.filter((p) => of.get(p)!.includes(c))]));
}

/** What tells a program's plans apart: their names without the words all share. The plan that adds nothing has the degree's own field. */
export function planNames(p: Program): string[] {
  const names = p.plans.map((x) => x.name.replace(/^Recommended Course Sequence:\s*|\s*(Recommended Degree Guide|Degree Map)$/g, ""));
  if (names.length < 2) return names;
  let shared = names[0];
  for (const n of names) while (!n.startsWith(shared)) shared = shared.slice(0, -1);
  // cut between words, at a mark, unless one plan is all of it: "Admission Pre-Diploma" keeps its "Admission"
  if (!names.includes(shared)) shared = /^.*(?:[-–:,] |\) | (?=\())/.exec(shared)?.[0] ?? "";
  return names.map((n) => n.slice(shared.length).replace(/^[\s–,:-]+/, "").replace(/^\((.+?)\)/, "$1") || titleOf(p.name).field);
}

export const yearsOf = (p: Plan) => [...new Set(p.terms.map((t) => t.year))];

/** What an item is, and how many units of it where the words do not say. A list that says how many it takes in all is not said to be this
 *  year's: "3 of the 9 units of Technical Electives". */
export function unitsOf(units: number | undefined, name: string, most?: boolean): { text: string; units?: string } {
  const text = name.replace(/\u200b/g, "").trim(), own = /^((?:[^:]*: )?(?:[a-z]\. )?(?:An additional )?)(\d+) units\b/.exec(text);
  if (!units || (own && +own[2] === units)) return { text };
  if (own && +own[2] > units) return { text: `${own[1]}${units} of the ${own[2]} units${text.slice(own[0].length)}` };
  return { text, units: `${most ? "Up to " : ""}${units} units` };
}

/** A line of an item: a course, or words with the courses they choose from. join: how it follows the line before it. */
export type Line = { join?: "or" | "and" } & ({ course: string } | { text: string; units?: string; courses: string[] });

/** An item's lines. Its units are said once, at its first choice that is no course: a course has its own. */
export function linesOf(item: Item, sets: Sets): Line[] {
  let units = item.units;
  return item.any.flatMap((c, i): Line[] => {
    const join = i ? { join: "or" as const } : {};
    if ("courses" in c) return c.courses.map((course, j) => ({ ...(j ? { join: "and" as const } : join), course }));
    const set = "set" in c ? sets[c.set] : undefined, say = unitsOf(units, set?.name ?? ("text" in c ? c.text : ""), item.most);
    units = undefined;
    return [{ ...join, ...say, courses: set?.courses ?? [] }];
  });
}

/** A term's items, those that come again counted instead: "Open Option", 2 times 3 units. Not a choice, nor words that hold their own units: a count beside
 *  those would not say of what. */
export function countItems(items: Item[], sets: Sets): { item: Item; times: number }[] {
  const by = new Map<string, { item: Item; times: number }>();
  items.forEach((item, i) => {
    const [line, more] = linesOf(item, sets), counts = !more && line && "units" in line && line.units;
    const key = !counts ? `${i}` : JSON.stringify([item.any, item.units, item.most, item.note]), had = by.get(key);
    if (had) had.times++;
    else by.set(key, { item, times: 1 });
  });
  return [...by.values()];
}

/** The plan's notes on a year's items, each once, with what it is on. */
export function notesOf(terms: PlanTerm[], sets: Sets): { note: string; on: string[] }[] {
  const by = new Map<string, Set<string>>();
  for (const item of terms.flatMap((t) => t.items)) if (item.note)
    for (const l of linesOf(item, sets)) by.set(item.note, (by.get(item.note) ?? new Set()).add("course" in l ? l.course : l.text));
  return [...by].map(([note, on]) => ({ note, on: [...on] }));
}

export function courseRef(code: string, ix: CourseIndex | null): CourseRef {
  const [subject, number] = code.split(" ");
  return { subject, number, title: ix?.subjects[subject]?.find(([n]) => n === number)?.[1] ?? "" };
}

/** A guide's row; newest: the edition the newest guides have. */
export const guideSay = (g: Guide, newest: string) => ({
  label: `${g.visual ? "Visual guide" : "Program guide"} ${g.edition}`,
  sub: [g.part, g.edition < newest && `Older: other guides are for ${newest}`].filter(Boolean).join(". "),
});
export const newestEdition = (f: ProgramsFile) => f.programs.flatMap((p) => p.guides.map((g) => g.edition)).sort().at(-1) ?? "";

export function degreeSources(f: ProgramsFile, p: Program): FactSource[] {
  const date = readOn(f.fetched), pages = f.credits.filter((c) => p.guides.some((g) => new URL(g.url).host === new URL(c.url).host));
  // the calendar dates a few old programs from 1901
  const from = [p.plans.length > 0 && "The plan is in the calendar's public data. The web page linked here lists the requirements and may not show it.",
    p.effective > "2000" && `This version of the program applies from ${dayIn(p.effective)}.`].filter(Boolean).join(" ") || undefined;
  return [
    { what: "Year-by-year plan", kind: p.plans.length ? "fact" : "unknown", source: f.credits[0].source, url: p.url, date, note: from },
    ...pages.map((c) => ({ what: "Program guides", kind: "fact" as const, source: c.source, url: c.url, date, note: "These files and the calendar's plan can differ." })),
  ];
}

let file: Promise<ProgramsFile | null> | undefined;
/** Fetched when a search first asks for degrees; null when it did not load, and tried again on the next search. */
export const loadPrograms = () => (file ??= fetch("/programs.json").then((r) => (r.ok ? (r.json() as Promise<ProgramsFile>) : Promise.reject(new Error(`programs.json ${r.status}`)))).catch(() => ((file = undefined), null)));
