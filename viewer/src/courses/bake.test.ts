// bake/courses.ts on a small made-up data folder: what it writes is what search and the course card read.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { GradingFile } from "./outline/grading.ts";
import { MAIN, type CourseIndex, type SubjectFile, type Topics } from "./courses.ts";
import { findCourses } from "./find/find.ts";

const course = (subject: string, number: string, title: string, description = "") => ({ id: subject + number, code: `${subject} ${number}`, subject, number, title, description, subjectName: "Computer Science", faculty: "SC - Faculty of Science", units: { min: 3, max: 3, operator: "" }, components: [], career: "Undergraduate Programs" });
const section = (number: string, classNbr: number, from = "2099-01-11", to = "2099-01-12") => ({ subject: "CPSC", number, section: "01", component: "LEC", session: "Regular", location: MAIN, status: "Open", classNbr,
  meetings: [{ days: "Mo", start: "10:00", end: "10:50", from, to }] });

test("bake/courses.ts: the index finds its courses, and each subject's file has their sections, leads and past terms", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "bake-courses-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const put = (file: string, data: unknown) => writeFileSync(join(dir, file), JSON.stringify(data));
  for (const d of ["sections", "subjects"]) mkdirSync(join(dir, d));
  // read for the buildings' codes, and at the end for their dates
  for (const f of ["pass", "academic_dates", "amenities", "campus"]) copyFileSync(new URL(`../../../data/${f}.json`, import.meta.url), join(dir, `${f}.json`));
  put("courses.json", { fetchedAt: "2098-12-01", credits: [], courses: [course("CPSC", "217", "Intro", "An intro to Python."), course("CPSC", "218", "Free"), course("CPSC", "219", "Next", "Prerequisite(s): CPSC 217. Python.")] });
  put("sections/2991.json", { term: "2991", termName: "Winter 2099", fetchedAt: "2098-12-01T00:00", credits: [], sections: [section("217", 1), section("999", 2)] });
  put("sections/2993.json", { term: "2993", termName: "Spring 2099", fetchedAt: "2098-12-01T00:00", credits: [], sections: [section("218", 3, "2099-05-04", "2099-05-05")] });
  put("sections/2201.json", { term: "2201", termName: "Winter 2020", fetchedAt: "2019-12-01T00:00", credits: [], sections: [section("218", 4, "2020-01-13", "2020-01-14")] });
  put("offered.json", { credits: [], terms: { 2977: { name: "Fall 2097", courses: { CPSC: ["217"] } } } });
  put("outlines.json", { fetched: "2098-12-01", credits: [], outlines: [{ subject: "CPSC", number: "217", term: "Winter 2099", sections: "LEC 1", url: "https://a.b/217.pdf" }] });
  put("outline_facts.json", { fetched: "2098-12-02", credits: [{ what: "What the course outlines say", source: "", url: "" }], outlines: { "https://a.b/217.pdf": {
    term: "Winter 2099", approved: null, bonus: [], cutoffs: null, textbooks: [], examPolicy: null, passRule: null, fees: null, outOfClass: [], read: "2098-12-02", parts: [{ name: "Essay", weight: 100, kind: "paper", due: "Bring it to ICT 602" }] } } });
  put("past_outlines.json", { fetched: "2098-12-01", credits: [], outlines: [] });
  put("course_patterns.json", { fetched: "2098-12-01", credits: [], courses: {} });
  put("subjects/GONE.json", {});

  const bake = () => execFileSync(process.execPath, [new URL("../../bake/courses.ts", import.meta.url).pathname, dir + "/"], { stdio: ["ignore", "ignore", "pipe"] });
  bake();

  const read = (file: string) => JSON.parse(readFileSync(join(dir, file), "utf8"));
  const ix: CourseIndex = read("course_index.json"), file: SubjectFile = read("subjects/CPSC.json");
  assert.deepEqual(findCourses(ix, "cpsc 219").hits, [{ subject: "CPSC", number: "219", title: "Next" }]);
  assert.deepEqual(findCourses(ix, "cpsc").hits, [{ subject: "CPSC", name: "Computer Science", count: 3 }]);
  assert.deepEqual(ix.subjects.CPSC, [["217", "Intro", 1], ["218", "Free", 2], ["219", "Next"]]); // 219 has no classes
  assert.deepEqual(ix.faculties, { SC: ["CPSC"] });
  assert.deepEqual(read("course_ids.json"), { CPSC217: "CPSC 217", CPSC218: "CPSC 218", CPSC219: "CPSC 219" });
  const topics: Topics = read("course_topics.json");
  assert.deepEqual([topics.python, topics.intro], [["CPSC 217"], undefined]); // courses with classes, by the words no title has
  assert.deepEqual(ix.terms.map((t) => [t.name, t.to]), [["Winter 2020", "2020-01-14"], ["Winter 2099", "2099-01-12"], ["Spring 2099", "2099-05-05"]]);
  assert.deepEqual(Object.keys(ix.load), ["2020-01-13", "2099-01-12", "2099-05-04"]); // the only Monday of each one's two days
  assert.equal(file.sections["217"]!["2991"].length, 1);
  assert.equal(file.sections["999"], undefined); // the catalog does not list it
  assert.deepEqual(file.leads["217"]!.map((l) => l.number), ["219"]);
  assert.deepEqual(file.past["217"], ["Fall 2097"]);
  assert.equal(existsSync(join(dir, "subjects/GONE.json")), false);
  const grading: GradingFile = read("grading/CPSC.json");
  assert.equal(grading.courses["217"]!.shown[0].outlines[0].said!.parts[0].due, "Bring it to [room]");
  // a list for each term not over, and the one they open on is the next to start
  const none = { subjects: {}, of: 0, read: "2098-12-02" };
  assert.deepEqual([ix.next, ix.noFinal], ["2991", { 2991: { ...none, subjects: { CPSC: [["217", "Intro"]] }, of: 1 }, 2993: none }]);
  assert.deepEqual(ix.free, { 2991: { subjects: { CPSC: [["217", "Intro"]] } }, 2993: { subjects: { CPSC: [["218", "Free"]] } } });
  assert.deepEqual(findCourses(ix, "cpsc no final exam").hits, [{ subject: "CPSC", number: "217", title: "Intro", term: "2991" }]);
  assert.deepEqual(findCourses(ix, "cpsc no prereqs spring 2099").hits, [{ subject: "CPSC", number: "218", title: "Free", term: "2993" }]);

  assert.equal(ix.terms[1].busy, undefined); // no busy folder
  mkdirSync(join(dir, "busy"));
  put("busy/2991.json", { to: "2099-01-11" });
  bake();
  assert.equal((read("course_index.json") as CourseIndex).terms[1].busy, "2099-01-11");
});
