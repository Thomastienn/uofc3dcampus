import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { academicDay, offSay, type AcademicDates } from "./academic.ts";
import { campusIso } from "./hours.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../../data/${f}`, import.meta.url), "utf8"));
const a: AcademicDates = read("academic_dates.json");
const kind = (date: string) => academicDay(a, date).kind;

test("a holiday in term is a closure by its name, also inside a term break", () => {
  assert.deepEqual(academicDay(a, "2026-10-12"), { kind: "closure", name: "Thanksgiving Day" });
  assert.deepEqual(academicDay(a, "2027-02-15"), { kind: "closure", name: "Family Day" });
  assert.deepEqual(["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01", "2027-01-02"].map(kind), ["between", "closure", "closure", "closure", "between"]);
});

test("a term break runs from its first day to its last", () => {
  assert.deepEqual(["2027-02-13", "2027-02-14", "2027-02-16", "2027-02-20", "2027-02-21"].map(kind), ["classes", "break", "break", "break", "classes"]);
});

test("a term's first and last day of classes and of exams count, the days around them do not", () => {
  assert.deepEqual(["2026-08-31", "2026-09-01", "2026-12-04", "2026-12-05"].map(kind), ["between", "classes", "classes", "between"]);
  assert.deepEqual(["2026-12-07", "2026-12-08", "2026-12-18", "2026-12-19"].map(kind), ["between", "exams", "exams", "between"]);
});

test("spring, whose last day of classes is not printed, has classes until its exams", () => {
  assert.equal(a.terms.find((t) => t.name === "Spring 2027")!.classes[1], null);
  assert.deepEqual(["2027-05-02", "2027-05-03", "2027-06-17", "2027-06-18", "2027-06-23"].map(kind), ["between", "classes", "classes", "exams", "between"]);
});

test("a date outside the list, or any date without it, is unknown", () => {
  assert.deepEqual(["2026-08-23", "2027-08-23", "2030-12-25"].map(kind), ["unknown", "unknown", "unknown"]);
  assert.deepEqual(academicDay(null, "2026-12-25"), { kind: "unknown" });
});

test("the date is Calgary's: late on Family Day it is already the next day in UTC", () => {
  assert.equal(kind(campusIso(new Date("2027-02-16T04:00Z")).slice(0, 10)), "closure");
  assert.equal(kind(campusIso(new Date("2027-02-16T07:00Z")).slice(0, 10)), "break");
});

test("a day says why it has no classes, and a class day says nothing", () => {
  assert.deepEqual(["2027-02-15", "2027-02-16", "2026-12-10", "2027-01-11", "2026-12-20", "2028-01-11"].map((d) => offSay(academicDay(a, d))),
    ["Family Day, university closed", "Term break, no classes", "Final exams, no classes", "", "", ""]);
});

test("the parking file's terms, which go on past the registrar's list, agree with it where both speak", () => {
  const terms: { name: string; classes: [string, string] }[] = read("parking.json").terms;
  for (const t of a.terms) {
    const [first, last] = terms.find((x) => x.name === t.name)!.classes;
    assert.equal(first, t.classes[0], t.name);
    if (t.classes[1]) assert.equal(last, t.classes[1], t.name);
  }
});
