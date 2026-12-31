import assert from "node:assert/strict";
import { test } from "node:test";
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import { byDay, byMonth, coming, dateRows, findDates, leftText, nearText, termParts, whenText } from "./list.ts";

const A: AcademicDates = {
  formatVersion: 1, source: "https://x.test/dates", fetched: "2026-12-18", credits: [], covers: ["2026-09-01", "2027-04-27"],
  closures: [{ from: "2026-12-25", to: "2026-12-31", name: "Holiday observance" }, { from: "2027-02-15", name: "Family Day" }],
  breaks: [{ from: "2027-02-14", to: "2027-02-20", name: "Term break" }],
  terms: [{ name: "Winter 2027", classes: ["2027-01-11", "2027-04-13"], exams: ["2027-04-16", "2027-04-27"] }],
  other: [
    { from: "2026-09-18", text: "Fall tuition and fee payment deadline", term: "Fall 2026" },
    { from: "2027-01-29", text: "Tuition and fee payment deadline", term: "Winter 2027" },
    { from: "2027-01-29", text: "Last day to enrol in a Winter payment plan", term: "Winter 2027" },
    { from: "2027-01-21", text: "Last day to drop a Winter class without financial penalty", term: "Winter 2027" },
    { from: "2027-01-15", text: "Alberta Student Aid Awards application closes", term: "Winter 2027" },
    { from: "2027-03-31", text: "Deadline to apply for Spring Graduation", term: "Winter 2027" },
    { from: "2027-02-01", text: "Campus photo day", term: "Winter 2027" },
    { from: null, text: "Open Studies course registration", term: "Spring 2027" },
    { from: null, printed: "Early May, 2027", text: "Transfer student course registration", term: "Spring 2027" },
  ],
};
const ROWS = dateRows(A), TODAY = "2026-12-19";
const kindOf = (text: string) => ROWS.find((r) => r.text.startsWith(text))!.kind;
const found = (q: string) => findDates(ROWS, q, TODAY).hits.map((r) => r.text);

test("each date has the kind its words say, and one no kind claims is still listed", () => {
  assert.equal(kindOf("Tuition"), "fees");
  assert.equal(kindOf("Last day to enrol in a Winter payment plan"), "fees");
  assert.equal(kindOf("Last day to drop"), "enrolment");
  assert.equal(kindOf("Alberta"), "awards");
  assert.equal(kindOf("Deadline to apply"), "graduation");
  assert.equal(kindOf("Family Day"), "off");
  assert.equal(kindOf("Winter final exams"), "classes");
  assert.equal(kindOf("Campus photo day"), "other");
  const unset = dateRows({ ...A, other: [{ from: null, text: "Labour Day (university closure)", term: "Fall 2027" }, { from: null, text: "First day of Fall classes", term: "Fall 2027" }] }).filter((r) => !r.from);
  assert.deepEqual(unset.map((r) => r.kind), ["off", "classes"]);
});

test("only what is not over, by month, with the dates that have no day last", () => {
  const months = byMonth(coming(ROWS, "2026-12-28"), "2026-12-28");
  assert.deepEqual(months.map(([m]) => m), ["December 2026", "January 2027", "February 2027", "March 2027", "April 2027", "No day posted yet"]);
  assert.deepEqual(months[0][1].map((r) => r.text), ["Holiday observance, university closed"]);
  assert.deepEqual(byMonth(coming(ROWS, "2027-02-16"), "2027-02-16")[0], ["February 2027", [ROWS.find((r) => r.text.startsWith("Term break"))]]);
});

test("a day's dates share one date, and one already on is under now", () => {
  const days = (today: string) => byDay(coming(ROWS, today), today).map(([day, rows]) => [day, rows.length]);
  assert.deepEqual(days("2027-01-22").slice(0, 2), [["2027-01-29", 2], ["2027-02-01", 1]]);
  assert.deepEqual(days("2027-02-15").slice(0, 3), [["now", 1], ["2027-02-15", 1], ["2027-03-31", 1]]);
  assert.deepEqual(days("2027-02-15").at(-1), [null, 2]);
});

test("when a date is, in words", () => {
  const row = (text: string) => ROWS.find((r) => r.text.startsWith(text))!;
  assert.equal(whenText(row("Tuition")), "Fri, Jan 29");
  assert.equal(whenText(row("Winter final exams")), "Fri, Apr 16 to Tue, Apr 27");
  assert.equal(whenText(row("Open Studies")), "Not posted yet");
  assert.equal(whenText(row("Transfer")), "Early May, 2027");
  assert.equal(leftText(row("Tuition"), TODAY), "In 41 days");
  assert.equal(leftText(row("Tuition"), "2027-01-28"), "Tomorrow");
  assert.equal(leftText(row("Tuition"), "2027-01-29"), "Today");
  assert.equal(leftText(row("Winter final exams"), "2027-04-20"), "On now");
  assert.equal(leftText(row("Winter final exams"), "2027-04-27"), "Last day");
  assert.equal(leftText(row("Open Studies"), TODAY), "");
  assert.deepEqual(["2026-12-19", "2027-01-02", "2027-01-03"].map((d) => nearText(d, TODAY)), ["Today", "In 14 days", ""]);
});

test("search finds a date by the words people use", () => {
  assert.deepEqual(found("when does school start"), ["First day of Winter classes"]);
  assert.deepEqual(found("reading week"), ["Term break, no classes"]);
  assert.equal(found("pay fees")[0], "Tuition and fee payment deadline");
  assert.equal(found("christmas")[0], "Holiday observance, university closed");
  assert.deepEqual(found("winter drop deadline"), ["Last day to drop a Winter class without financial penalty"]);
  assert.equal(found("deadlines")[0], "Alberta Student Aid Awards application closes");
});

test("dates past the few listed are told of", () => {
  assert.deepEqual([findDates(ROWS, "deadline", TODAY).more, findDates(ROWS, "photo day", TODAY).more], [true, undefined]);
});

test("a search for something else gets no dates", () => {
  for (const q of ["", "ms", "ICT 121", "mac hall", "winter", "2027", "washroom"]) assert.deepEqual(findDates(ROWS, q, TODAY), { hits: [], asked: false }, q);
  for (const q of ["dates pizza", "when does the library open", "math 211 date"]) assert.deepEqual(findDates(ROWS, q, TODAY), { hits: [], asked: false }, q);
  assert.equal(findDates(ROWS, "dates", TODAY).asked, true);
  assert.deepEqual(["last day to drop", "first day of classes", "first aid", "day care"].map((q) => findDates(ROWS, q, TODAY).asked), [true, true, false, false]);
});

test("a term is its classes, breaks and exams, laid end to end, with today on it", () => {
  const { name, parts, at } = termParts(A, "2027-02-10")!;
  assert.deepEqual([name, parts.map((p) => `${p.kind} ${p.from} ${p.to}`)], ["Winter 2027", ["classes 2027-01-11 2027-04-13", "break 2027-02-14 2027-02-20", "exams 2027-04-16 2027-04-27"]]);
  assert.deepEqual([parts[0].start, parts[2].end], [0, 1]);
  assert.ok(at! < parts[1].start && at! > 0.25);
  // before it starts it is the next one, with no today on it; past the last there is none
  assert.equal(termParts(A, TODAY)!.at, null);
  assert.equal(termParts(A, "2027-04-28"), null);
  // Spring prints no last day of classes: drawn up to the exams, and none is said
  const [classes, exams] = termParts({ ...A, breaks: [], terms: [{ name: "Spring 2027", classes: ["2027-05-03", null], exams: ["2027-06-18", "2027-06-22"] }] }, "2027-05-03")!.parts;
  assert.deepEqual([classes.to, classes.end], [null, exams.start]);
});
