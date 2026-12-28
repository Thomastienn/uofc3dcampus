import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { asksWork, type WorkTerms } from "./list.ts";

test("a search asks for co-op and internships by any of their names", () => {
  for (const q of ["co-op", "coop", "Co op", "science co-op", "internship", "intern", "work term"]) assert.equal(asksWork(q), true, q);
  for (const q of ["cooperation", "international", "internal medicine", "work", "coo"]) assert.equal(asksWork(q), false, q);
});

test("the file: every program says when, how and where it was read", () => {
  const file = JSON.parse(readFileSync(new URL("../../../data/work_terms_manual.json", import.meta.url), "utf8")) as WorkTerms;
  assert.match(file.read, /^\d{4}-\d\d-\d\d$/);
  for (const p of file.programs) {
    assert.ok(p.when.length && p.needs.length && p.steps.length, p.name);
    assert.ok(p.sources.length && p.sources.every((s) => s.url.startsWith("https://")), p.name);
  }
});
