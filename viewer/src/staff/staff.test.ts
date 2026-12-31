import assert from "node:assert/strict";
import { test } from "node:test";
import { findStaff, isTeacher, jobLines, listStaff, plainName, staffSources, type Person } from "./staff.ts";

const person = (name: string, title: string, unit?: string): Person => ({ name, jobs: [{ title, unit }], url: name, source: "profiles" });
const ann = person("Ann Lee", "Professor", "Faculty of Science, Department of Chemistry"), bo = person("Bo Leeson", "Advisor", "Student Services"), mac = person("Zoë Mac Ewan", "Dean");
const names = (q: string) => findStaff([ann, bo, mac], q).hits.map((p) => p.name);

test("people are found by name, accents or not", () => {
  assert.deepEqual(names("ann lee"), ["Ann Lee"]);
  assert.deepEqual(names("zoe mac"), ["Zoë Mac Ewan"]);
  assert.deepEqual(names("lee"), ["Ann Lee"]); // one word finds only whole names, so places typed halfway are not buried under people
  assert.deepEqual(names("chemistry"), []);
  assert.deepEqual(names("an"), []);
});

test("asking for staff finds a unit's people too", () => {
  assert.deepEqual(names("chemistry staff"), ["Ann Lee"]);
  assert.deepEqual(names("lee staff"), ["Ann Lee", "Bo Leeson"]);
  assert.equal(findStaff([ann], "chemistry staff").asked, true);
  for (const q of ["staff", "staff ", "professors"]) assert.deepEqual(findStaff([ann], q), { hits: [], asked: true, browse: true });
});

test("staff are asked for only when there is something to show, and a whole name says so", () => {
  assert.deepEqual(findStaff([ann], "swimming teacher"), { hits: [], asked: false });
  assert.deepEqual(["ann lee", "dr ann lee", "ann le", "chemistry"].map((q) => !!findStaff([ann, bo], q).whole), [true, true, false, false]);
});

test("four letters of a name are enough, whole names first", () => {
  assert.deepEqual(names("lees"), ["Bo Leeson"]);
  assert.deepEqual(findStaff([person("Kim Parker", "Advisor"), person("Jo Park", "Advisor")], "park").hits.map((p) => p.name), ["Jo Park", "Kim Parker"]);
});

test("a title before a name is no part of it", () => {
  assert.deepEqual(names("dr ann lee"), ["Ann Lee"]);
  assert.deepEqual(names("prof lee"), ["Ann Lee"]);
});

test("a unit's professors leave out its other staff", () => {
  const cy = person("Cy Day", "Lab Manager", "Faculty of Science, Department of Chemistry");
  assert.deepEqual(findStaff([cy, ann], "chemistry professors").hits, [ann]);
  assert.deepEqual(findStaff([cy, ann], "chemistry staff").hits, [cy, ann]);
  assert.deepEqual(findStaff([person("Kim Chemis", "Advisor"), ann], "chem profs").hits, [ann]); // nor is a name that starts so one of them
});

test("a subject's code asks for its unit", () => {
  assert.deepEqual(findStaff([ann, bo], "chm staff", { CHM: "Chemistry" }).hits, [ann]);
});

test("a search says how many people its few rows leave out, by name and by unit", () => {
  const many = Array.from({ length: 70 }, (_, i) => person(`Ann Lee${"abcdefghij"[i % 10]}`, "Professor", "Department of Chemistry"));
  for (const [q, few] of [["ann", 8], ["chemistry staff", 60]] as const) {
    const { hits, all } = findStaff(many, q);
    assert.deepEqual([hits.length, all], [few, 70], q);
  }
  assert.equal(findStaff([ann, bo], "ann lee").all, undefined, "nothing left out");
});

test("the directory's own list has everyone, by the letter of a last name or by words", () => {
  const all = [ann, bo, mac, person("Flo St-Amand", "Advisor"), person("Lu Dino (Away)", "Advisor"), person("Ed Abel Jr.", "Advisor")], of = (q: string, letter: string | null = null) => listStaff(all, q, letter).map((p) => p.name);
  assert.equal(of("").length, 6);
  assert.deepEqual([of("", "l"), of("", "e"), of("", "a"), of("", "s"), of("", "d"), of("", "j")], [["Ann Lee", "Bo Leeson"], ["Zoë Mac Ewan"], ["Ed Abel Jr.", "Flo St-Amand"], ["Flo St-Amand"], ["Lu Dino (Away)"], []]);
  assert.deepEqual([of("le"), of("chemistry"), of("chemistry staff"), of("staff").length, of("nobody")], [["Ann Lee", "Bo Leeson"], ["Ann Lee"], ["Ann Lee"], 6, []]);
});

test("a row says the department only where another row has the same last name", () => {
  const wrights = ["Faculty of Law", "Faculty of Arts, Department of History", "Haskayne School of Business", undefined].map((unit) => person("David Wright", "Associate Professor", unit));
  assert.deepEqual(jobLines([...wrights, ann]), ["Associate Professor, Law", "Associate Professor, History", "Associate Professor, Haskayne School of Business", "Associate Professor", "Professor"]);
  assert.deepEqual(jobLines([wrights[0], ann]), ["Associate Professor", "Professor"]);
});

test("a card names the directory each fact came from", () => {
  const s = (name: string) => ({ name, url: `https://example.org/${name}`, licence: null, read: "2026-12-21", made: null }), file = { sources: { profiles: s("P"), haskayne: s("H") }, people: [] };
  assert.deepEqual(staffSources(file, ann).map((r) => [r.what, r.source]), [["Name, job, contact and office", "P"]]);
  assert.deepEqual(staffSources(file, { ...ann, officeSource: "haskayne" }).map((r) => [r.what, r.source, r.url]), [["Name, job and contact", "P", ann.url], ["Office", "H", "https://example.org/H"]]);
  assert.doesNotMatch(staffSources(file, { ...ann, source: "haskayne" })[0].note!, /edit their own/);
});

test("only those with a teaching title are teachers, whichever job has it", () => {
  assert.deepEqual([ann, bo, person("Cy Day", "Sessional Instructor"), { ...bo, jobs: [...bo.jobs, ...ann.jobs] }].map(isTeacher), [true, false, true, true]);
  assert.deepEqual(["Ann Lee (On Leave)", "Ed Abel Jr.", "Ann Lee"].map((n) => plainName(person(n, "Professor"))), ["Ann Lee", "Ed Abel", "Ann Lee"]);
});
