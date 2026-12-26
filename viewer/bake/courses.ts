// Offline: data/courses.json (scripts/fetch_courses.py), data/sections/<term>.json and data/offered.json (scripts/fetch_sections.py), data/outlines.json (scripts/fetch_outlines.py), data/past_outlines.json (scripts/fetch_past_outlines.py), data/course_patterns.json (scripts/build_course_patterns.py) ->
// data/course_index.json (every course's number, title and classes by subject, for search), data/course_topics.json (courses by the words
// only their descriptions have, read when a search finds nothing else) and data/subjects/<SUBJECT>.json
// (the full records, each term's sections, what each course leads to, when it ran before and usually meets, and its outlines, fetched when a course opens). Shapes: src/courses/courses.ts. The index also
// says which terms have a data/enrolment/<term>.json (scripts/fetch_enrolment.py), which the app reads as it is.
// data/seats/<term>.json (same script) joins each section by its class number.
// Run: node bake/courses.ts
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { addLoad, outlinesByTerm, refetchDue, seatsLeft, termDue, termStart, type Course, type CourseIndex, type Outlines, type Section, type SubjectFile, type Topics, type Usual } from "../src/courses/courses.ts";
import { listsNone, namedBy } from "../src/courses/requisites.ts";
import { passDue } from "../src/courses/pass/pass.ts";
import { clearedOn, seatsOf, type SeatsRow } from "../src/courses/seats.ts";
import { words } from "../src/map/places/query/match.ts";

/** The data folder, or one given, ending in a slash (src/courses/bake.test.ts). */
const DATA = process.argv[2] ?? new URL("../../data/", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));

const catalog: { fetchedAt: string; credits: CourseIndex["credits"]; courses: Course[] } = read("courses.json");
const index: CourseIndex = { credits: [...catalog.credits], fetched: catalog.fetchedAt, terms: [], subjects: {}, load: {}, names: {} };
const files: Record<string, SubjectFile> = {};
for (const c of catalog.courses) {
  (index.subjects[c.subject] ??= []).push([c.number, c.title]);
  index.names[c.subject] = c.subjectName.replace("&amp;", "&"); // one is in the source's HTML: "Ancient &amp; Medieval History"
  (files[c.subject] ??= { courses: {}, sections: {}, leads: {}, past: {} }).courses[c.number] = c;
}

let unlisted = 0;
const starts: string[] = [];
for (const f of readdirSync(DATA + "sections").filter((f) => f.endsWith(".json")).sort()) {
  const t: { term: string; termName: string; fetchedAt: string; credits: CourseIndex["credits"]; sections: Section[] } = read("sections/" + f);
  index.credits.push(...t.credits);
  const seats = new Map<unknown, SeatsRow>(existsSync(`${DATA}seats/${t.term}.json`) ? read(`seats/${t.term}.json`).sections.map((r: SeatsRow) => [r.classNbr, r]) : []);
  // a term is over after its last meeting
  index.terms.push({ id: t.term, name: t.termName, to: t.sections.flatMap((s) => s.meetings.map((m) => m.to ?? "")).sort().at(-1) ?? "", fetched: t.fetchedAt.slice(0, 10), enrolment: existsSync(`${DATA}enrolment/${t.term}.json`), cleared: clearedOn(read("academic_dates.json").other, t.termName) });
  starts.push(termStart(t.sections));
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

// when each course usually meets: the guesses go to the card, the counts behind them stay in the source file
const patterns: { fetched: string; credits: CourseIndex["credits"]; courses: Record<string, Usual> } = read("course_patterns.json");
index.credits.push(...patterns.credits.map((c) => ({ ...c, read: patterns.fetched })));
for (const [code, kinds] of Object.entries(patterns.courses)) {
  const [subject, number] = code.split(" "), file = files[subject];
  if (file?.courses[number]) (file.usual ??= {})[number] = Object.fromEntries(Object.entries(kinds).map(([k, by]) =>
    [k, Object.fromEntries(Object.entries(by).map(([season, { guess, pct, terms, ties }]) => [season, { guess, pct, terms, ties }]))]));
}

const next = index.terms.find((_, i) => starts[i] > today) ?? index.terms.at(-1);
if (next) {
  index.free = { term: next.name, subjects: {} };
  for (const c of catalog.courses)
    if (c.career.startsWith("Undergraduate") && listsNone(c.description) && seatsLeft(files[c.subject].sections[c.number]?.[next.id] ?? []))
      (index.free.subjects[c.subject] ??= []).push([c.number, c.title]);
}

// The folder stays: a running dev server can lose its watch on a folder removed and remade, then serves no subject.
mkdirSync(DATA + "subjects", { recursive: true });
for (const f of readdirSync(DATA + "subjects")) if (!files[f.slice(0, -5)]) rmSync(`${DATA}subjects/${f}`); // a subject the catalog dropped leaves no stale file
for (const [s, f] of Object.entries(files)) writeFileSync(`${DATA}subjects/${s}.json`, JSON.stringify(f));
writeFileSync(DATA + "course_index.json", JSON.stringify(index));
writeFileSync(DATA + "course_topics.json", JSON.stringify(topics));
// Data is refetched by hand. Nothing else reminds the owner, so warn when it is due: the catalog changes about once a year
const due =refetchDue(index.terms.map((t, i) => ({ ...t, start: starts[i] })), today);
if (due.length) console.warn(`WARNING: course sections are due a refetch (${due.join("; ")}): run python3 scripts/fetch_sections.py`);
const held: string = read("pass.json").term, passTerm = passDue(held, read("academic_dates.json"), today);
if (passTerm) console.warn(`WARNING: data/pass.json holds the ${held} PASS sessions, and the ${passTerm} schedule may be out: run python3 scripts/fetch_pass.py`);
// How busy? (src/courses/pulse/pulse.ts) has nothing to show for a term whose enrolment was never read
index.terms.forEach((t, i) => {
  if (t.to < today) return;
  const run = `run python3 scripts/fetch_enrolment.py ${t.id}`;
  if (t.enrolment) {
    const old = termDue(starts[i], read(`enrolment/${t.id}.json`).from.slice(0, 10), today);
    if (old) console.warn(`WARNING: enrolment is due a refetch (${t.name}: ${old.why}): ${run} --before ${old.day}`);
  } else if (i === index.terms.length - 1) console.warn(`WARNING: ${t.name} has no enrolment yet: ${run}`);
});
// and the map has no building or hall to colour once the term its guess was made for is over
const on = index.terms.find((t) => t.enrolment && t.to >= today);
if (on) {
  const { term, credits } = read("busy.json");
  if (term !== on.id || credits[0].read !== read(`enrolment/${on.id}.json`).from.slice(0, 10)) console.warn(`WARNING: data/busy.json is not from the latest enrolment of ${on.name}: run python3 scripts/build_busy.py`);
}
const BUILD_INFO = " && python3 scripts/build_building_info.py"; // joins hours and facilities for the browser
const warn = (what: string, date: string, limit: number, todo: string) => {
  const days = Math.floor((Date.now() - Date.parse(date)) / 864e5);
  if (days > limit) console.warn(`WARNING: ${what} was read ${days} days ago: ${todo}`);
};
const OSM_DAY = "2026-11-28"; // the OSM files did not record their day until their next fetch: the day the oldest one was committed
// shortcut: the limits are guesses; change them once it is known how often each source changes
for (const [file, limit, run] of [
  ["courses.json", 120, "fetch_courses.py"],
  ["dining.json", 30, "fetch_dining.py"],
  ["hours.json", 90, "fetch_hours.py" + BUILD_INFO],
  ["facilities.json", 365, "fetch_facilities.py" + BUILD_INFO],
  ["bookable.json", 120, "fetch_bookable.py"],
  ["map_layers.json", 180, "fetch_map_layers.py && python3 scripts/fetch_amenities.py --points && python3 scripts/fetch_parking.py && python3 scripts/build_loops.py"],
  ["parking.json", 180, "fetch_parking.py"],
  ["outlines.json", 30, "fetch_outlines.py"],
  ["past_outlines.json", 120, "fetch_past_outlines.py"],
  ["osm.json", 365, "fetch_osm.py && python3 scripts/build_layout.py"],
  ["osm_paths.json", 180, "fetch_osm.py paths"],
  ["osm_ground.json", 180, "fetch_osm.py ground"],
  ["osm_bus.json", 120, "fetch_osm.py bus"],
  ["transit_timetable.json", 75, "fetch_transit_timetable.py"],
] as const) {
  if (!existsSync(DATA + file)) continue; // dining.json is not in git
  const d: { fetched?: string; fetchedAt?: string; osmRead?: string } = read(file);
  warn(`data/${file}`, d.fetched ?? d.fetchedAt ?? d.osmRead ?? OSM_DAY, limit, `run python3 scripts/${run}`);
}
warn("data/academic_dates.json", read("academic_dates.json").fetched, 120, "run node scripts/fetch_academic_dates.ts");
// Files with a day per source, oldest first. A run of fetch_places.py renews only the map points: the pages were read by hand
const reads = (file: string) => (read(file).credits as { read?: string }[]).flatMap((c) => c.read ?? []).sort();
warn("data/amenities.json", reads("amenities.json")[0], 180, "run python3 scripts/fetch_amenities.py");
warn("data/places.json", reads("places.json").at(-1)!, 120, "run python3 scripts/fetch_places.py");
warn("a page behind data/places.json", reads("places.json")[0], 180, "read the pages again, then set their day in scripts/places_list.py");
warn("data/parking_manual.json", read("parking_manual.json").checked, 180, "read the university's parking pages again, then run python3 scripts/fetch_parking.py");
console.log(`courses: ${catalog.courses.length} in ${Object.keys(files).length} subjects, ${index.terms.map((t) => t.name).join(", ")}; ${unlisted} sections of unlisted courses left out; outlines of ${Object.keys(outlines).length - noCourse} courses, ${noCourse} more not in the catalog`);
