import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { asksWork, whenShort, windowOf, workRead, type WorkTerms } from "./list.ts";

test("a search asks for co-op and internships by any of their names", () => {
  for (const q of ["co-op", "coop", "Co op", "science co-op", "internship", "intern", "work term"]) assert.equal(asksWork(q), true, q);
  for (const q of ["cooperation", "international", "internal medicine", "work", "coo"]) assert.equal(asksWork(q), false, q);
});

test("a program's year has the days to apply in, by the line that says them", () => {
  assert.deepEqual(["Apply October 1 to 31", "Apply February 1 to 28", "Apply by October 15", "Apply January to February", "Employers hire all year"].map((t) => [whenShort(t), windowOf(t)]), [
    ["Oct 1 to 31", { from: "10-01", to: "10-31" }], ["Feb 1 to 28", { from: "02-01", to: "02-28" }], ["By Oct 15", { to: "10-15" }], ["Jan to Feb", { from: "01-01", to: "02-28" }], ["Employers hire all year", { from: "01-01", to: "12-31" }],
  ]);
  assert.equal(windowOf("Part of the program"), undefined);
  assert.equal(windowOf("On-campus jobs show about 2 months before each term"), undefined);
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
    for (const { text } of p.when) if (/^Apply\b/.test(text)) assert.ok(windowOf(text), `${p.name}: its year has no days for “${text}”`);
    assert.ok(p.sources.length && p.sources.every((s) => s.url.startsWith("https://")), p.name);
  }
});
