// Offline: data/findings/*.json (scripts/findings.py; schema/findings.ts) -> data/found/: what a card shows of one place, so opening
// one fetches only its own. <CODE>.json a building, rooms/<CODE>.json its rooms, courses/<SUBJECT>.json its courses with their
// teachers' offices (data/instructor_offices.json) and staff cards (data/instructor_staff.json), single research awards (data/awards.json) in their building's file and in campus.json, campus.json the campus and faculties, with who won a teaching award (data/records/teaching_awards.json), spots.json AEDs, help phones and street
// counts, index.json which of them there are and the map modes' numbers. Shapes: src/findings/found.ts. Run: node bake/findings.ts
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { Finding, FindingSource, FindingsFile } from "../../schema/findings.ts";
import { instructors, type Section } from "../src/courses/courses.ts";
import { MODE_KEYS, type Award, type Found, type FoundIndex, type FoundModeName, type Office, type TeachingYear } from "../src/findings/found.ts";
import type { Person } from "../src/staff/staff.ts";

/** The data folder, or one given, ending in a slash (src/findings/found.test.ts). */
const DATA = process.argv[2] ?? new URL("../../data/", import.meta.url).pathname, OUT = DATA + "found/";
const read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));
const list = (dir: string) => (existsSync(DATA + dir) ? readdirSync(DATA + dir).filter((f) => f.endsWith(".json")).sort() : []);

const files: Record<string, Found> = {};
const file = (name: string) => (files[name] ??= { topics: [], sources: {}, methods: {} });
const layout: { buildings: Record<string, { component: number }> } = read("layout.json");
const main = Object.keys(layout.buildings).filter((b) => layout.buildings[b].component === 0);

/** The file a place is in. A room and a course are both "<letters> <rest>": a room's letters are a building's. */
function fileOf(place: string): string {
  const [head, rest] = place.split(/ (.*)/);
  if (place === "campus" || place.startsWith("faculty:")) return "campus";
  return !rest ? place : head in layout.buildings ? `rooms/${head}` : `courses/${head}`;
}
/** Rooms and courses in capitals, as the cards ask for them. */
const named = (place: string) => (/^\S+ /.test(place) && !place.startsWith("faculty:") ? place.toUpperCase() : place);
function add(name: string, d: FindingsFile, place: string, findings: Finding[]) {
  if (!findings.length) return;
  const f = file(name), id = (x: string) => `${d.topic}/${x}`;
  let t = f.topics.find((x) => x.topic === d.topic);
  if (!t) f.topics.push((t = { topic: d.topic, title: d.title, by: {} }));
  t.by[place] = findings.map((x) => ({ ...x, sources: x.sources.map(id), ...(x.method ? { method: id(x.method) } : {}) }));
  for (const x of findings) {
    for (const s of x.sources) f.sources[id(s)] = d.sources[s];
    if (x.method) f.methods[id(x.method)] = d.methods[x.method];
  }
}

const modes: FoundIndex["modes"] = {};
for (const name of list("findings")) {
  const d: FindingsFile = read(`findings/${name}`);
  for (const [as, findings] of Object.entries(d.places)) {
    const place = named(as);
    add(fileOf(place), d, place, findings);
    for (const [m, key] of Object.entries(MODE_KEYS) as [FoundModeName, string][]) {
      const f = main.includes(place) && findings.find((x) => x.key === key);
      if (f && typeof f.value === "number") (modes[m] ??= { unit: f.unit, values: {} }).values[place] = f.value;
    }
  }
  for (const { findings, ...spot } of d.spots) {
    // a residence has no floor plan, so it is a spot, but its card is like a building's: a file of its own, by its model's code
    if (spot.kind === "residence") { add(spot.id, d, spot.id, findings); continue; }
    add("spots", d, spot.id, findings);
    const where = findings.find((f) => f.key === "where")?.value;
    (file("spots").spots ??= []).push({ ...spot, ...(typeof where === "string" ? { where } : {}) });
  }
}
// a map mostly gray says little: a mode needs a number for most main campus buildings
for (const m of Object.keys(modes) as FoundModeName[]) {
  const n = Object.keys(modes[m]!.values).length;
  if (n * 2 <= main.length) console.warn(`findings: no ${m} map mode, only ${n} of ${main.length} buildings have ${MODE_KEYS[m]}`), delete modes[m];
}

const offices: Record<string, Office> = existsSync(DATA + "instructor_offices.json") ? read("instructor_offices.json") : {};
if (Object.keys(offices).length) for (const f of list("sections")) for (const s of read(`sections/${f}`).sections as Section[])
  for (const who of instructors(s)) if (offices[who]) (file(`courses/${s.subject}`).offices ??= {})[who] = offices[who];

// the staff card a teacher's name opens, whole, so a tap needs no other file; someone the directory has since dropped is left out
const cards: Record<string, Record<string, { name: string; url: string }>> = existsSync(DATA + "instructor_staff.json") ? read("instructor_staff.json").people : {};
const byPage = new Map(Object.keys(cards).length ? (read("staff.json").people as Person[]).map((p) => [`${p.url} ${p.name}`, p]) : []);
for (const [subject, names] of Object.entries(cards)) for (const [who, { name, url }] of Object.entries(names)) {
  const p = byPage.get(`${url} ${name}`);
  if (p) (file(`courses/${subject}`).staff ??= {})[who] = p;
}

const paid: { sources: Record<string, FindingSource>; awards: Award[] } | null = existsSync(DATA + "awards.json") ? read("awards.json") : null;
for (const a of paid?.awards ?? []) for (const name of ["campus", ...(a.building ? [a.building] : [])]) {
  const f = file(name);
  (f.awards ??= []).push(a);
  f.sources[`awards/${a.funder}`] = paid!.sources[a.funder];
}

if (existsSync(DATA + "records/teaching_awards.json")) file("campus").teaching = (read("records/teaching_awards.json") as { years: TeachingYear[] }).years;

// emptied, not removed: a running dev server can lose its watch on a folder removed and remade
for (const dir of ["", "rooms/", "courses/"]) {
  mkdirSync(OUT + dir, { recursive: true });
  for (const f of readdirSync(OUT + dir)) if (f.endsWith(".json")) rmSync(OUT + dir + f);
}
for (const [name, f] of Object.entries(files)) writeFileSync(`${OUT}${name}.json`, JSON.stringify(f));
// as it is, for src/staff/: here it is saved for offline with the rest of the campus, not at install as a root file would be
if (existsSync(DATA + "staff.json")) writeFileSync(OUT + "staff.json", JSON.stringify(read("staff.json")));
writeFileSync(OUT + "index.json",JSON.stringify({ files: Object.keys(files), modes } satisfies FoundIndex));
console.log(`findings: ${list("findings").length} topics in ${Object.keys(files).length} files, map modes: ${Object.keys(modes).join(", ") || "none"}`);
