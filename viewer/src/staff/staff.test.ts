import assert from "node:assert/strict";
import { test } from "node:test";
import { findStaff, jobLine, staffSources, type Person } from "./staff.ts";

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
  assert.deepEqual(findStaff([ann], "staff"), { hits: [], asked: false });
});

test("a card names the directory each fact came from", () => {
  const s = (name: string) => ({ name, url: `https://example.org/${name}`, licence: null, read: "2026-12-21", made: null }), file = { sources: { profiles: s("P"), haskayne: s("H") }, people: [] };
  assert.deepEqual(staffSources(file, ann).map((r) => [r.what, r.source]), [["Name, job, contact and office", "P"]]);
  assert.deepEqual(staffSources(file, { ...ann, officeSource: "haskayne" }).map((r) => [r.what, r.source, r.url]), [["Name, job and contact", "P", ann.url], ["Office", "H", "https://example.org/H"]]);
  assert.doesNotMatch(staffSources(file, { ...ann, source: "haskayne" })[0].note!, /edit their own/);
});

test("a row says the job and the unit, without its faculty", () => {
  assert.equal(jobLine(ann), "Professor · Department of Chemistry");
  assert.equal(jobLine(mac), "Dean");
});
