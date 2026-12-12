// Offline: data/courses.json (scripts/fetch_courses.py) and data/sections/<term>.json (scripts/fetch_sections.py) ->
// data/course_index.json (every course's number and title by subject, for search) and data/subjects/<SUBJECT>.json
// (the full records and each term's sections, fetched when a course opens). Shapes: src/courses/courses.ts.
// Run: node bake/courses.ts
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { addLoad, refetchDue, termStart, type Course, type CourseIndex, type Section, type SubjectFile } from "../src/courses/courses.ts";

const DATA = new URL("../../data/", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));

const catalog: { fetchedAt: string; credits: CourseIndex["credits"]; courses: Course[] } = read("courses.json");
const index: CourseIndex = { credits: [...catalog.credits], fetched: catalog.fetchedAt, terms: [], subjects: {}, load: {}, names: {} };
const files: Record<string, SubjectFile> = {};
for (const c of catalog.courses) {
  (index.subjects[c.subject] ??= []).push([c.number, c.title]);
  index.names[c.subject] = c.subjectName;
  (files[c.subject] ??= { courses: {}, sections: {} }).courses[c.number] = c;
}

let unlisted = 0;
const starts: string[] = [];
for (const f of readdirSync(DATA + "sections").filter((f) => f.endsWith(".json")).sort()) {
  const t: { term: string; termName: string; fetchedAt: string; credits: CourseIndex["credits"]; sections: Section[] } = read("sections/" + f);
  index.credits.push(...t.credits);
  // a term is over after its last meeting
  index.terms.push({ id: t.term, name: t.termName, to: t.sections.flatMap((s) => s.meetings.map((m) => m.to ?? "")).sort().at(-1) ?? "", fetched: t.fetchedAt.slice(0, 10) });
  starts.push(termStart(t.sections));
  addLoad(index.load, t.sections);
  for (const s of t.sections) {
    const file = files[s.subject];
    // a section of a course the catalog no longer lists has no course to show under
    if (!file?.courses[s.number]) unlisted++;
    else ((file.sections[s.number] ??= {})[t.term] ??= []).push(s);
  }
}

// The folder stays: a running dev server can lose its watch on a folder removed and remade, then serves no subject.
mkdirSync(DATA + "subjects", { recursive: true });
for (const f of readdirSync(DATA + "subjects")) if (!files[f.slice(0, -5)]) rmSync(`${DATA}subjects/${f}`); // a subject the catalog dropped leaves no stale file
for (const [s, f] of Object.entries(files)) writeFileSync(`${DATA}subjects/${s}.json`, JSON.stringify(f));
writeFileSync(DATA + "course_index.json", JSON.stringify(index));
// Data is refetched by hand. Nothing else reminds the owner, so warn when it is due: the catalog changes about once a year
const today = new Date().toISOString().slice(0, 10);
const due = refetchDue(index.terms.map((t, i) => ({ ...t, start: starts[i] })), today);
if (due.length) console.warn(`WARNING: course sections are due a refetch (${due.join("; ")}): run python3 scripts/fetch_sections.py`);
const BUILD_INFO = " && python3 scripts/build_building_info.py"; // joins hours and facilities for the browser
// shortcut: the limits are guesses; change them once it is known how often each source changes
for (const [file, limit, run] of [
  ["courses.json", 120, "fetch_courses.py"],
  ["dining.json", 30, "fetch_dining.py"],
  ["hours.json", 90, "fetch_hours.py" + BUILD_INFO],
  ["facilities.json", 365, "fetch_facilities.py" + BUILD_INFO],
] as const) {
  if (!existsSync(DATA + file)) continue; // dining.json is not in git
  const d: { fetched?: string; fetchedAt?: string } = read(file), days = Math.floor((Date.now() - Date.parse((d.fetched ?? d.fetchedAt)!)) / 864e5);
  if (days > limit) console.warn(`WARNING: data/${file} was fetched ${days} days ago: run python3 scripts/${run}`);
}
console.log(`courses: ${catalog.courses.length} in ${Object.keys(files).length} subjects, ${index.terms.map((t) => t.name).join(", ")}; ${unlisted} sections of unlisted courses left out`);
