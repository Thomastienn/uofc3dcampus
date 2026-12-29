import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { academicDay, type AcademicDates } from "../campus/facts/hours/academic.ts";
import { readDates, spans } from "./read.ts";

/** One accordion of the page, as its markup is. */
const term = (title: string, ...dates: [string, ...string[]][]) =>
  `<h4 class="minimal-accordion-item-title"><a class="collapsed" href="#c">${title}\n <span aria-hidden="true"></span></a></h4>
<div id="c"><div class="minimal-accordion-item-body">\n${dates.map(([d, ...items]) => `<p><strong>${d}</strong></p><ul>${items.map((t) => `<li>${t}</li>`).join("")}</ul>`).join("")}\n</div></div>`;

const FALL = term("Fall 2026 (late August through December)",
  ["Sept. 1, 2026", "First day of Fall classes"],
  ["Sept. 30, 2026", "National Day for Truth and Reconciliation (University closure)", '<a href="/x">Jason Lang Scholarship</a> (Alberta Student Aid) application closes'],
  ["Nov. 8–14, 2026", "Term break (no classes)"],
  ["Dec. 4, 2026", 'Last day to <a href="/x">withdraw</a> from a Fall course', "Last day of Fall classes"],
  ["Dec. 8, 2026", 'Start of Fall <a href="/x">final exams</a>'],
  ["Dec. 18, 2026", "End of Fall final exams"],
  ["Dec. 25–31, 2026", "Holiday observance (university closure)"]);
const SPRING = term("Spring 2027 (May through June)",
  ["TBD:", "First-year student registration"],
  ["May 3, 2027", "First day of Spring Term classes"],
  ["June 18, 2027", "First day of Spring Term final exams"],
  ["June 22, 2027", "End of Spring Term final exams"]);

test("a printed date: a day, a range, a list of ranges, none yet", () => {
  assert.deepEqual(spans("Sept. 7, 2026"), [{ from: "2026-09-07" }]);
  assert.deepEqual(spans("Dec. 25–31, 2026"), [{ from: "2026-12-25", to: "2026-12-31" }]);
  assert.deepEqual(spans("Feb. 28–March 2, 2027"), [{ from: "2027-02-28", to: "2027-03-02" }]);
  assert.deepEqual(spans("March 23-24, 30-31, and April 1-2, 2027"), [
    { from: "2027-03-23", to: "2027-03-24" }, { from: "2027-03-30", to: "2027-03-31" }, { from: "2027-04-01", to: "2027-04-02" }]);
  assert.deepEqual(spans("TBD:"), [{ from: null }]);
});

test("a date not understood is kept as printed, never as a wrong day", () => {
  for (const printed of ["Early May, 2027", "May 3", "Dec. 28–Jan. 2, 2027", "May 33, 2027", "Feb. 30, 2027", "Foo 3, 2027", "3, 2027"])
    assert.deepEqual(spans(printed), [{ from: null, printed }]);
});

test("every entry is sorted once", () => {
  const d = readDates(FALL + SPRING, "2026-12-18");
  assert.equal(d.fetched, "2026-12-18");
  assert.deepEqual(d.covers, ["2026-09-01", "2027-06-22"]);
  assert.deepEqual(d.closures, [{ from: "2026-09-30", name: "National Day for Truth and Reconciliation" }, { from: "2026-12-25", to: "2026-12-31", name: "Holiday observance" }]);
  assert.deepEqual(d.breaks, [{ from: "2026-11-08", to: "2026-11-14", name: "Term break" }]);
  assert.deepEqual(d.terms, [
    { name: "Fall 2026", classes: ["2026-09-01", "2026-12-04"], exams: ["2026-12-08", "2026-12-18"] },
    { name: "Spring 2027", classes: ["2027-05-03", null], exams: ["2027-06-18", "2027-06-22"] }]);
  assert.deepEqual(d.other, [
    { from: "2026-09-30", text: "Jason Lang Scholarship (Alberta Student Aid) application closes", term: "Fall 2026" },
    { from: "2026-12-04", text: "Last day to withdraw from a Fall course", term: "Fall 2026" },
    { from: null, text: "First-year student registration", term: "Spring 2027" }]);
});

test("a new term whose days are not set yet does not stop the others", () => {
  const next = term("Fall 2027 (late August through December)", ["TBD:", "First day of Fall classes"], ["Early December, 2027", "Start of Fall final exams"], ["Sept. 6, 2027", "Labour Day (university closure)"]);
  const d = readDates(FALL + next, "2027-03-01");
  assert.deepEqual(d.terms.map((t) => t.name), ["Fall 2026"]);
  assert.ok(d.closures.some((c) => c.name === "Labour Day"));
  assert.deepEqual(d.other!.slice(-2), [
    { from: null, text: "First day of Fall classes", term: "Fall 2027" },
    { from: null, printed: "Early December, 2027", text: "Start of Fall final exams", term: "Fall 2027" }]);
});

test("a term with one day not set yet keeps the days it has in the list, and its days are unknown, not free", () => {
  const d = readDates(FALL + SPRING.replace("June 22, 2027", "TBD"), "2026-12-18");
  assert.deepEqual(d.terms.map((t) => t.name), ["Fall 2026"]);
  assert.deepEqual(d.other!.filter((o) => o.term === "Spring 2027").map((o) => [o.from, o.text]), [
    [null, "First-year student registration"], ["2027-05-03", "First day of Spring Term classes"], ["2027-06-18", "First day of Spring Term final exams"], [null, "End of Spring Term final exams"]]);
  assert.deepEqual(["2027-05-10", "2027-02-01"].map((day) => academicDay(d, day).kind), ["unknown", "between"]);
});

test("a layout that would lose entries is refused", () => {
  assert.throws(() => readDates(FALL.replace("<ul><li>Term break (no classes)</li></ul>", "<div><ul><li>Term break (no classes)</li></ul></div>") + SPRING, "2026-12-18"), /new way/);
  assert.throws(() => readDates(FALL.replace("<strong>Sept. 1, 2026</strong>", "Sept. 1, 2026"), "2026-12-18"), /has no date/);
  assert.deepEqual(readDates(FALL.replaceAll("<li>", '<li class="x">').replaceAll("<strong>", '<strong dir="ltr">'), "2026-12-18"), readDates(FALL, "2026-12-18"));
});

test("a page whose words or markup changed is refused", () => {
  assert.throws(() => readDates("<p>moved</p>", "2026-12-18"), /academic dates/);
  assert.throws(() => readDates(FALL.replace("Start of Fall", "Beginning of Fall"), "2026-12-18"), /Fall 2026 has no/);
  assert.throws(() => readDates(FALL.replaceAll("niversity closure", "niversity shut"), "2026-12-18"), /closures/);
});

test("the committed file is whole", () => {
  const d = JSON.parse(readFileSync(new URL("../../../data/academic_dates.json", import.meta.url), "utf8")) as AcademicDates;
  assert.ok(d.terms.length && d.closures.length && d.other!.length);
  for (const t of d.terms) {
    const days = [...t.classes, ...t.exams].filter(Boolean) as string[], within = (list: { from: string }[]) => list.some((x) => days[0] <= x.from && x.from <= days.at(-1)!);
    assert.deepEqual(days, [...days].sort(), t.name);
    // Thanksgiving Day and the November break, Family Day and the February one
    if (/^(Fall|Winter)/.test(t.name)) assert.ok(within(d.closures) && within(d.breaks), `${t.name} has no holiday or no break`);
  }
});
