// Offline: data/courses.json (scripts/fetch_courses.py), data/sections/<term>.json and data/offered.json (scripts/fetch_sections.py), data/outlines.json (scripts/fetch_outlines.py), data/past_outlines.json (scripts/fetch_past_outlines.py), data/course_patterns.json (scripts/build_course_patterns.py) ->
// data/course_index.json (every course's number, title and classes by subject, for search), data/course_topics.json (courses by the words
// only their descriptions have, read when a search finds nothing else), data/course_ids.json
// (the course of each id in the student system, read when a student's calendar file is) and data/subjects/<SUBJECT>.json
// (the full records, each term's sections, what each course leads to, when it ran before and usually meets, and its outlines, fetched when a course opens). Shapes: src/courses/courses.ts. The index also
// says which terms have a data/enrolment/<term>.json (scripts/fetch_enrolment.py) and a data/busy/<term>.json (scripts/build_busy.py), which the app reads as they are.
// data/seats/<term>.json (same script) joins each section by its class number.
// Run: node bake/courses.ts
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { addLoad, openTerms, outlinesByTerm, seatsLeft, subjectsByFaculty, termStart, type Course, type CourseIndex, type Outlines, type Section, type SubjectFile, type Topics, type Usual } from "../src/courses/courses.ts";
import { listsNone, namedBy } from "../src/courses/requisites.ts";
import { clearedOn, seatsOf, type SeatsRow } from "../src/courses/seats.ts";
import { words } from "../src/map/places/query/match.ts";
import { dataIn, reminders, SOURCES, states } from "./due.ts";
import { gradingFiles, hider, noFinal, type FactsByUrl, type Row } from "./grading.ts";

/** The data folder, or one given, ending in a slash (src/courses/bake.test.ts). */
const DATA = process.argv[2] ?? new URL("../../data/", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));

const catalog: { fetchedAt: string; credits: CourseIndex["credits"]; courses: Course[] } = read("courses.json");
const index: CourseIndex = { credits: [...catalog.credits], fetched: catalog.fetchedAt, terms: [], subjects: {}, load: {}, names: {}, faculties: subjectsByFaculty(catalog.courses) };
const files: Record<string, SubjectFile> = {};
for (const c of catalog.courses) {
  (index.subjects[c.subject] ??= []).push([c.number, c.title]);
  index.names[c.subject] = c.subjectName;
  (files[c.subject] ??= { courses: {}, sections: {}, leads: {}, past: {} }).courses[c.number] = c;
}

let unlisted = 0;
for (const f of readdirSync(DATA + "sections").filter((f) => f.endsWith(".json")).sort()) {
  const t: { term: string; termName: string; fetchedAt: string; credits: CourseIndex["credits"]; sections: Section[] } = read("sections/" + f);
  index.credits.push(...t.credits);
  const seats = new Map<unknown, SeatsRow>(existsSync(`${DATA}seats/${t.term}.json`) ? read(`seats/${t.term}.json`).sections.map((r: SeatsRow) => [r.classNbr, r]) : []);
  // a term is over after its last meeting
  index.terms.push({ id: t.term, name: t.termName, from: termStart(t.sections), to: t.sections.flatMap((s) => s.meetings.map((m) => m.to ?? "")).sort().at(-1) ?? "", fetched: t.fetchedAt.slice(0, 10), enrolment: existsSync(`${DATA}enrolment/${t.term}.json`), busy: existsSync(`${DATA}busy/${t.term}.json`) ? read(`busy/${t.term}.json`).to : undefined, cleared: clearedOn(read("academic_dates.json").other, t.termName) });
  addLoad(index.load, t.sections);
  for (const s of t.sections) {
    const file = files[s.subject], row = seats.get(s.classNbr);
    if (row) s.seats = seatsOf(row);
    // a section of a course the catalog no longer lists has no course to show under
    if (!file?.courses[s.number]) unlisted++;
    else ((file.sections[s.number] ??= {})[t.term] ??= []).push(s);
  }
}

// How many classes each course has, and the words only descriptions have ("python"): what search ranks and falls back on
const inTitles = new Set(catalog.courses.flatMap((c) => words(c.title))), topics: Topics = {};
for (const [subject, list] of Object.entries(index.subjects)) for (const c of list) {
  const classes = Object.values(files[subject].sections[c[0]] ?? {}).flat();
  if (!classes.length) continue;
  // a course of labs alone lists one per student (PSYC 504B), which says nothing of how many take it
  c.push(classes.some((s) => s.component === "LEC") ? classes.length : 1);
  for (const w of new Set(words(files[subject].courses[c[0]].description))) if (/^\p{L}{3,}$/u.test(w) && !inTitles.has(w)) (topics[w] ??= []).push(`${subject} ${c[0]}`);
}
const COMMON = 40; // a word more descriptions have is how they are written, not what a course is about: "emphasis"
for (const w in topics) if (topics[w].length > COMMON) delete topics[w];

const today = new Date().toISOString().slice(0, 10);
for (const [code, leads] of Object.entries(namedBy(catalog.courses, index))) {
  const [subject, number] = code.split(" "), file = files[subject];
  // the calendar still names courses it no longer lists
  if (file?.courses[number]) file.leads[number] = leads.map((l) => ({ ...l, terms: Object.keys(files[l.subject].sections[l.number] ?? {}) }));
}

// Past terms: those fetched once over (data/offered.json), then the ones whose sections are still in data/sections
const offered: { credits: CourseIndex["credits"]; terms: Record<string, { name: string; courses: Record<string, string[]> }> } = read("offered.json");
index.credits.push(...offered.credits);
const past = new Map(Object.entries(offered.terms).map(([id, t]) => [id, { name: t.name, had: Object.entries(t.courses).flatMap(([s, ns]) => ns.map((n) => [s, n])) }]));
for (const t of index.terms) if (t.to && t.to < today)
  past.set(t.id, { name: t.name, had: Object.entries(files).flatMap(([s, f]) => Object.keys(f.sections).filter((n) => f.sections[n]![t.id]).map((n) => [s, n])) });
const ended = [...past].sort(([a], [b]) => a.localeCompare(b)).map(([, t]) => t);
index.since = ended[0]?.name;
for (const t of ended) for (const [s, n] of t.had) if (files[s]?.courses[n]) (files[s].past[n] ??= []).push(t.name);

type Posted = Outlines["links"][number] & { subject: string; number: string; term: string };
const outlines: Record<string, Posted[]> = {};
for (const f of ["outlines.json", "past_outlines.json"]) {
  const posted: { fetched: string; credits: CourseIndex["credits"]; outlines: Posted[] } = read(f);
  index.credits.push(...posted.credits.map((c) => ({ ...c, read: posted.fetched })));
  for (const o of posted.outlines) (outlines[`${o.subject} ${o.number}`] ??= []).push(o);
}
let noCourse = 0;
for (const [code, rows] of Object.entries(outlines)) {
  const [subject, number] = code.split(" "), file = files[subject];
  // a topic ("CPSC 599.4"), the first half of a two-term course ("BIOL 528A") or a retired course: the catalog has none of them
  if (file?.courses[number]) (file.outlines ??= {})[number] = outlinesByTerm(rows);
  else noCourse++;
}

// What those of Science say, read from the PDFs: a file per subject, as it is fetched only once a course opens
const facts: { fetched: string; credits: CourseIndex["credits"]; outlines: FactsByUrl } = read("outline_facts.json"), posted: Row[] = read("outlines.json").outlines;
index.credits.push(...facts.credits.map((c) => ({ ...c, read: facts.fetched })));
const buildings: { ids: string[] }[] = read("campus.json").buildings;
const level = (s: string, n: string) => { const c = files[s]?.courses[n]; return c && (c.career.startsWith("Undergraduate") ? "undergraduate" : "graduate"); };
const grading = gradingFiles(posted, facts.outlines, level, index.terms.map((t) => t.name), hider(buildings.flatMap((b) => b.ids)));

// when each course usually meets: the guesses go to the card, the counts behind them stay in the source file
const patterns: { fetched: string; credits: CourseIndex["credits"]; courses: Record<string, Usual> } = read("course_patterns.json");
index.credits.push(...patterns.credits.map((c) => ({ ...c, read: patterns.fetched })));
for (const [code, kinds] of Object.entries(patterns.courses)) {
  const [subject, number] = code.split(" "), file = files[subject];
  if (file?.courses[number]) (file.usual ??= {})[number] = Object.fromEntries(Object.entries(kinds).map(([k, by]) =>
    [k, Object.fromEntries(Object.entries(by).map(([season, { guess, pct, terms, ties }]) => [season, { guess, pct, terms, ties }]))]));
}

index.next = (index.terms.find((t) => t.from > today) ?? index.terms.at(-1))?.id;
index.free = {}, index.noFinal = {};
for (const t of openTerms(index.terms, today)) {
  const free: CourseIndex["subjects"] = {}, without: CourseIndex["subjects"] = {};
  let of = 0;
  for (const c of catalog.courses) {
    const sections = files[c.subject].sections[c.number]?.[t.id];
    if (!sections) continue;
    if (c.career.startsWith("Undergraduate") && listsNone(c.description) && seatsLeft(sections)) (free[c.subject] ??= []).push([c.number, c.title]);
    const none = noFinal(posted.filter((r) => r.term === t.name && r.subject === c.subject && r.number === c.number), facts.outlines);
    if (none !== undefined) of++;
    if (none) (without[c.subject] ??= []).push([c.number, c.title]);
  }
  index.free[t.id] = { subjects: free }, index.noFinal[t.id] = { subjects: without, of, read: facts.fetched };
}

// The folder stays: a running dev server can lose its watch on a folder removed and remade, then serves no subject.
mkdirSync(DATA + "subjects", { recursive: true });
mkdirSync(DATA + "grading", { recursive: true });
for (const d of ["subjects", "grading"]) for (const f of readdirSync(DATA + d)) if (!files[f.slice(0, -5)]) rmSync(`${DATA}${d}/${f}`); // a subject the catalog dropped leaves no stale file
for (const [s, f] of Object.entries(files)) {
  writeFileSync(`${DATA}subjects/${s}.json`, JSON.stringify(f));
  writeFileSync(`${DATA}grading/${s}.json`, JSON.stringify(grading[s] ?? { courses: {}, usual: {} })); // one with none too: a missing file would read as a failed fetch
}
writeFileSync(DATA + "course_index.json", JSON.stringify(index));
writeFileSync(DATA + "course_topics.json", JSON.stringify(topics));
writeFileSync(DATA + "course_ids.json", JSON.stringify(Object.fromEntries(catalog.courses.map((c) => [c.id, `${c.subject} ${c.number}`]))));
// A job reads the sources again (scripts/refresh.ts): a build elsewhere, or after the job stopped, says what is due
const data = dataIn(DATA);
for (const s of states(SOURCES, data, today)) if (s.why && !s.source.own) console.warn(`WARNING: ${s.source.id} is due a refetch (${s.why}): run node scripts/refresh.ts --only ${s.source.id}`);
for (const r of reminders(data, today)) console.warn(`WARNING: ${r}`);
console.log(`courses: ${catalog.courses.length} in ${Object.keys(files).length} subjects, ${index.terms.map((t) => t.name).join(", ")}; ${unlisted} sections of unlisted courses left out; outlines of ${Object.keys(outlines).length - noCourse} courses, ${noCourse} more not in the catalog`);
