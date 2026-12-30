import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { asksWork, whenShort, workRead, type WorkTerms } from "./list.ts";

test("a search asks for co-op and internships by any of their names", () => {
  for (const q of ["co-op", "coop", "Co op", "science co-op", "internship", "intern", "work term"]) assert.equal(asksWork(q), true, q);
  for (const q of ["cooperation", "international", "internal medicine", "work", "coo"]) assert.equal(asksWork(q), false, q);
});

test("a program's line says when to apply where that fits beside its name", () => {
  const say = (name: string, ...when: string[]) => whenShort({ name, when: when.map((text) => ({ text, note: "" })) });
  assert.equal(say("Haskayne Co-op", "Apply October 1 to 31", "Apply February 1 to 28"), "Oct 1 to 31, Feb 1 to 28");
  assert.equal(say("Arts Co-op", "Apply by October 15"), "By Oct 15");
  assert.equal(say("Engineering Internship", "Employers hire all year"), "All year");
  assert.equal(say("Science master's work term", "Part of the program"), undefined);
});

test("a page's day is the later of read by hand and confirmed since, and it says when the page has changed", () => {
  const file = { read: "2026-12-28", pages: { a: { read: "2027-01-05" }, b: { read: "2026-12-28", gone: "2027-01-12" } } };
  assert.deepEqual(["a", "b", "c"].map((url) => workRead(file, url)), [{ read: "2027-01-05", changed: undefined }, { read: "2026-12-28", changed: "2027-01-12" }, { read: "2026-12-28", changed: undefined }]);
});

test("the file:every program says when, how and where it was read", () => {
  const file = JSON.parse(readFileSync(new URL("../../../data/work_terms_manual.json", import.meta.url), "utf8")) as WorkTerms;
  assert.match(file.read, /^\d{4}-\d\d-\d\d$/);
  for (const p of file.programs) {
    assert.ok(p.when.length && p.needs.length && p.steps.length, p.name);
    assert.ok(p.sources.length && p.sources.every((s) => s.url.startsWith("https://")), p.name);
  }
});
