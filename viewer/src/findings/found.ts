// What the findings (schema/findings.ts) say of one place, as its card shows it: the headings they go under, each value in words, and
// the rows for the card's Sources. bake/findings.ts writes the files. Pure, shared by the bake and the app.
import type { Finding, FindingSource, Method, Spot } from "../../../schema/findings.ts";
import { fit, fits } from "../campus/facts/hints.ts";
import { lower } from "../campus/facts/roomFacts.ts";
import type { FactSource } from "../campus/facts/sources.ts";
import { pageRead, readOn } from "../campus/facts/sources.ts";
import { words } from "../map/places/query/match.ts";
import type { Person } from "../staff/staff.ts";

/** The link that opens Campus in numbers (ui/App.tsx). */
export const NUMBERS = "numbers";

/** Where a teacher's office is, as the university's directory prints it; building and room only where it says. also: the others of the few who have two. */
export interface Office { title?: string | null; unit?: string | null; building?: string | null; room?: string | null; url: string; read: string; also?: Office[] }
/** One topic's findings, by place: a building code, "ST 140", "CPSC 219", "faculty:Science", "campus" or a spot's id. */
export interface FoundTopic { topic: string; title: string; by: Record<string, Finding[]> }
/** data/found/<file>.json. Source and method ids are "<topic>/<id>", as two topics may use the same one.
 *  offices, staff: courses/<SUBJECT>.json only, by the name in the class search; staff has only those we are sure of
 *  (scripts/build_instructor_staff.py). spots: spots.json only, their findings under topics. */
export type FoundSpot = Omit<Spot, "findings"> & { /** its place in the source's words, which tells apart the several of one building */ where?: string };
/** One grant or research chair a federal funder paid in its last fiscal year (data/awards.json, scripts/fetch_awards.py). dollars: that year's payment.
 *  building: where its department is based, so not always where the work is done; null for none. */
export interface Award { funder: string; id: string; title: string | null; holder: string | null; program: string; department: string | null; building: string | null; dollars: number }
/** A school year's Teaching Excellence Awards of the Students' Union (data/records/teaching_awards.json, scripts/fetch_teaching_awards.py), without the teaching
 *  assistants, who are students. Never joined to a staff or course card (../PRODUCT.md). */
export interface TeachingYear { year: string; url: string; winners: { name: string; faculty: string | null; award: "winner" | "honourable" | "hall of fame" }[] }
export interface Found {
  topics: FoundTopic[]; sources: Record<string, FindingSource>; methods: Record<string, Method>;
  offices?: Record<string, Office>; staff?: Record<string, Person>; spots?: FoundSpot[];
  /** Largest first: a building's file has those of the departments based there, campus.json all. Their sources are "awards/<funder>". */
  awards?: Award[];
  /** campus.json only, newest first. */
  teaching?: TeachingYear[];
}
/** The numbers a map mode colours by, by building code. */
export interface FoundMode { unit?: string; values: Record<string, number> }
/** data/found/index.json. files: every file there is, without .json, so none is asked for in vain. */
export interface FoundIndex { files: string[]; modes: Partial<Record<FoundModeName, FoundMode>> }

/** The map modes made from findings, and the finding each colours by. */
export const MODE_KEYS = { energy: "energy-per-m2", washrooms: "seats-per-washroom" } as const;
export type FoundModeName = keyof typeof MODE_KEYS;

/** The headings of a card, in order, and the topics under each, in order. A topic of no heading goes under the last. */
const GROUPS: [title: string, topics: string[]][] = [
  ["Rooms and classes", ["rooms-and-seats", "space", "courses", "access-hours"]],
  ["People and research", ["units", "labs", "research", "teaching-awards", "people-and-money"]],
  ["Access and safety", ["safety", "walks", "counts"]],
  ["Past and planned", ["history", "growth", "works", "planned"]],
  ["Energy and nature", ["energy", "power", "climate-and-air", "land", "canopy", "wildlife"]],
];
const OTHER = "More about it";

export interface Part { topic: string; title: string; findings: Finding[] }
export interface Group { title: string; parts: Part[] }
/** The findings of `place` under their headings; a heading with none is left out. */
export function groupsOf(found: Found | null | undefined, place: string): Group[] {
  const by = new Map<string, Part[]>(), order = GROUPS.flatMap(([, ts]) => ts);
  const topics = (found?.topics ?? []).filter((t) => t.by[place]?.length);
  const at = (t: string) => (order.indexOf(t) + 1 || order.length + 1);
  for (const t of topics.sort((a, b) => at(a.topic) - at(b.topic))) {
    const title = GROUPS.find(([, ts]) => ts.includes(t.topic))?.[0] ?? OTHER;
    by.set(title, [...(by.get(title) ?? []), { topic: t.topic, title: t.title, findings: t.by[place] }]);
  }
  return [...by].map(([title, parts]) => ({ title, parts }));
}

/** "12,340 students", "45%", "$1,200", a text as it is. A year ("year" as its unit) keeps no comma. */
export function amount(value: string | number, unit?: string): string {
  const n = typeof value === "number" ? (unit === "year" ? String(value) : value.toLocaleString("en-CA", { maximumFractionDigits: Math.abs(value) < 10 ? 2 : 1 })) : value;
  if (!unit || unit === "year") return n;
  if (unit === "%") return `${n}%`;
  if (unit === "$" || unit === "CAD") return `$${n}`;
  if (unit === "million $") return `$${n} million`;
  return `${n} ${unit}`;
}
export const said = (f: Finding) => (f.value === null || f.mark === "unknown" ? "Not known" : amount(f.value, f.unit));
/** What its tag says; null where the mark changes nothing for the reader. */
export const markOf = (f: Finding) => ({ guess: "Guess", signal: "Signal", fact: null, unknown: null } as const)[f.mark];

/** What is under a heading, in what the heading leaves of a line: its topics; of one topic, whose name is much the heading's, its first figure, without the walking time if that is what it takes. */
export function hintOf({ title: heading, parts }: Group): string | undefined {
  const [{ title, findings: [first] }] = parts, whole = `${first.label}: ${said(first)}`;
  return parts.length > 1 ? fit(heading, parts.map((p, i) => (i ? lower(p.title) : p.title)))
    : [whole, whole.replace(/, (under a minute|about \d+ min)$/, ""), first.label, title].find((s) => fits(heading, s));
}
/** "3 offices", or the name of the only one where it fits. */
function offices(list: string): string {
  const [name, ...more] = list.split("; ").map((x) => x.replace(/ \([^)]*\)$/, ""));
  return more.length ? `${more.length + 1} offices` : fits("People and research", name) ? name : "1 office";
}
const count = (n: string, one: string) => `${n} ${one}${n === "1" ? "" : "s"}`;
/** The figures a closed heading answers with, by key, the most telling first: the first that a place has stands for its topics' names. */
const QUOTES: Record<string, Record<string, (value: string) => string>> = {
  "Rooms and classes": { "classroom-seats": (n) => count(n, "seat"), "study-places": (n) => count(n, "study place"), "floor-space": (n) => `${n} m²`, "nearest-washroom": (at) => `Washroom: ${at.split(",")[0]}` },
  "People and research": { students: (n) => `${n} students, all sites`, units: offices },
  "Access and safety": { "step-free": (n) => `${n}% step-free`, "assembly-point": () => "Where to gather" },
  "Past and planned": { built: (when) => `Built ${when.split(";")[0].match(/\d{4}/g)?.at(-1) ?? when}`, permits: (n) => `${count(n, "permit")} since 1999` },
  "Energy and nature": { species: (n) => `${n} species seen`, "energy-per-m2": (n) => `${n} kWh/m² a year` },
};
export function quoteOf({ title, parts }: Group): { say: string; guess: boolean } | undefined {
  const all = parts.flatMap((p) => p.findings);
  for (const [key, say] of Object.entries(QUOTES[title] ?? {})) {
    const f = all.find((x) => x.key === key && x.value !== null);
    if (f) return { say: say(amount(f.value!)), guess: markOf(f) === "Guess" };
  }
}
/** The same line cut before the figure it quotes, where that is a guess; else undefined. */
export function hintGuess(g: Group): [before: string, guess: string] | undefined {
  const say = hintOf(g), [first] = g.parts[0].findings, before = `${first.label}: `;
  return g.parts.length === 1 && markOf(first) === "Guess" && say?.startsWith(before) ? [before, say.slice(before.length)] : undefined;
}

/** The rows of a card's Sources: one per source, mark and method, naming all it was read for. */
export function foundSources(found: Found | null | undefined, places: string[]): FactSource[] {
  const rows = new Map<string, { labels: Set<string>; row: Omit<FactSource, "what"> }>();
  for (const place of places) for (const f of groupsOf(found, place).flatMap((g) => g.parts.flatMap((p) => p.findings))) for (const id of f.sources) {
    const s = found!.sources[id], k = [id, f.mark, f.method].join("|");
    if (!s) continue;
    if (!rows.has(k)) rows.set(k, { labels: new Set(), row: {
      kind: f.mark, source: s.name, url: s.url, date: [s.made, pageRead(s), s.licence].filter(Boolean).join(" · "),
      ...(f.method && found!.methods[f.method] ? { method: found!.methods[f.method] } : {}), ...(f.mark === "unknown" ? { note: "This source does not say." } : {}),
    } });
    rows.get(k)!.labels.add(f.label);
  }
  for (const funder of new Set(found?.awards?.map((a) => a.funder))) {
    const s = found!.sources[`awards/${funder}`];
    rows.set(`awards/${funder}`, { labels: new Set(["Research awards"]), row: { kind: "fact", source: s.name, url: s.url, date: [s.made, readOn(s.read), s.licence].filter(Boolean).join(" · ") } });
  }
  return [...rows.values()].map(({ labels, row }) => ({ what: [...labels].join(", "), ...row }));
}

/** The awards with every word of q starting a word of what a row shows; all of them for no words. */
export function findAwards(awards: Award[], q: string): Award[] {
  const terms = words(q);
  return terms.length ? awards.filter((a) => { const ws = words([a.title, a.holder, a.program, a.department, a.funder].join(" ")); return terms.every((t) => ws.some((w) => w.startsWith(t))); }) : awards;
}

/** Whether q asks who won the Students' Union's Teaching Excellence Awards; "best professors" finds that list too, which ranks nobody. No name is looked up.
 *  Not "teacher education awards" or "awards for teaching students": those are scholarships. */
export const asksTeaching = (q: string) =>
  /\bteach(?:ing|ers?)\s+(?:excellence\s+)?awards?\b|\bawards?\s+for\s+(?:the\s+)?(?:best\s+)?teach(?:ing|ers?)\s*$|\bteaching excellence\b|\b(?:best|award[ -]winning)\s+(?:prof(?:essor)?s?|teachers?|instructors?)\b/i.test(q);

const saying = (label: string, unit?: string) => (unit && label.toLowerCase().split(/\W+/).includes(unit.toLowerCase()) ? undefined : unit); // not "Students: 22,222 students"
/** What the campus figures over time say of one year, only those with a figure for it: how many students, how much floor, how warm first. */
export function yearSays(found: Found | null | undefined, year: number): { f: Finding; name: string; value: string }[] {
  const first = ["people-and-money", "space", "climate-and-air"], at = (t: string) => (first.indexOf(t) + 1 || 9);
  return [...(found?.topics ?? [])].sort((a, b) => at(a.topic) - at(b.topic)).flatMap((t) => (t.by.campus ?? []).flatMap((f) =>
    (f.key.endsWith("-by-decade") ? [] : f.series ?? []).flatMap((s) => s.points.filter(([y]) => y === year).map(([, v]) => ({ f, name: [f.label, s.label].filter(Boolean).join(", "), value: amount(v, saying(f.label, s.unit ?? f.unit)) })))));
}
