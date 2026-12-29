import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { academicDay, offSay, type AcademicDates } from "./academic.ts";
import { campusIso } from "./hours.ts";

// as the page read on 2026-12-18, in part: the committed file is refetched each term and drops old ones
const a: AcademicDates = {
  formatVersion: 1, source: "", fetched: "2026-12-18", credits: [], covers: ["2026-08-24", "2027-08-22"],
  closures: [{ from: "2026-10-12", name: "Thanksgiving Day" }, { from: "2026-12-25", to: "2026-12-31", name: "Holiday observance" }, { from: "2027-01-01", name: "New Year’s Day" }, { from: "2027-02-15", name: "Family Day" }],
  breaks: [{ from: "2027-02-14", to: "2027-02-20", name: "Term Break" }],
  terms: [
    { name: "Fall 2026", classes: ["2026-09-01", "2026-12-04"], exams: ["2026-12-08", "2026-12-18"] },
    { name: "Winter 2027", classes: ["2027-01-11", "2027-04-13"], exams: ["2027-04-16", "2027-04-27"] },
    { name: "Spring 2027", classes: ["2027-05-03", null], exams: ["2027-06-18", "2027-06-22"] },
  ],
};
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

test("the parking file's terms, which go on past the registrar's list, agree with it to a few days where both speak", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../../data/${f}`, import.meta.url), "utf8"));
  const terms: { name: string; classes: [string, string] }[] = read("parking.json").terms;
  // the registrar can move a day of a term, and the parking file was read once
  const near = (a: string, b: string | null, name: string) => assert.ok(!b || Math.abs(Date.parse(a) - Date.parse(b)) <= 10 * 864e5, `${name}: ${a}, ${b}`);
  for (const t of (read("academic_dates.json") as AcademicDates).terms) terms.find((x) => x.name === t.name)?.classes.forEach((day, i) => near(day, t.classes[i], t.name));
});
