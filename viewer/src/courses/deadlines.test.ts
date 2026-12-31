import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import { fits } from "../campus/facts/hints.ts";
import type { Section } from "./courses.ts";
import { deadlineSay, deadlinesLeft } from "./deadlines.ts";

// as the page read on 2026-12-18, in part: the committed file is refetched each term and drops old ones
const W = "Winter 2027", S = "Spring 2027";
const other: NonNullable<AcademicDates["other"]> = [
  { from: "2026-12-24", text: "End of Fall Term", term: "Fall 2026" },
  { from: "2027-01-04", to: "2027-01-08", text: "Block Week", term: W },
  { from: "2027-01-04", text: "Last day to drop a Block Week course", term: W },
  { from: "2027-01-08", text: "Last day to withdraw from a Block Week course", term: W },
  { from: "2027-01-10", text: "Last day to join a Winter Term course waitlist", term: W },
  { from: "2027-01-14", text: "Spring/Summer Term course schedule available to view", term: W },
  { from: "2027-01-15", text: "Deadline to apply for Winter Conferral of Degree", term: W },
  { from: "2027-01-18", text: "All waitlists cleared (purge). Course enrolment becomes first-come, first-served.", term: W },
  { from: "2027-01-21", text: "Last day to drop a Winter class without financial penalty", term: W },
  { from: "2027-01-22", text: "Last day to add/swap a Winter course", term: W },
  { from: "2027-01-29", text: "Tuition and fee payment deadline", term: W },
  { from: "2027-01-29", text: "Last day to enrol in a Winter payment plan", term: W },
  { from: "2027-01-29", text: "Last day to submit third party sponsorship applications", term: W },
  { from: "2027-01-29", text: "Last day to opt in for UPass", term: W },
  { from: "2027-04-01", text: "Registration opens for Spring Term payment plans", term: W },
  { from: "2027-04-13", text: "Last day to withdraw from a Winter course", term: W },
  { from: "2027-04-30", text: "End of term", term: W },
  { from: null, text: "Last day to join a Spring Term course waitlist", term: S },
  { from: "2027-05-06", text: "Last day to drop a class without penalty", term: S },
  { from: "2027-05-06", text: "Last day to add/swap a course", term: S },
  { from: "2027-05-11", text: "Spring tuition and fee payment deadline", term: S },
];
const dates = (term: string, ...days: string[]) => days.map((d) => deadlinesLeft(other, term, d)[0]?.date);
const of = (...sessions: string[]) => sessions.map((session) => ({ session }) as Section);

test("the deadlines left are nearest first, one that is today included", () => {
  assert.deepEqual(deadlinesLeft(other, W, "2027-01-29"), [{ date: "2027-01-29", texts: ["Tuition and fee payment deadline"] }, { date: "2027-04-13", texts: ["Last day to withdraw from a Winter course"] }]);
  assert.deepEqual(deadlinesLeft([...other].reverse(), W, "2026-12-19").map((d) => d.date), ["2027-01-10", "2027-01-18", "2027-01-21", "2027-01-22", "2027-01-29", "2027-04-13"]);
  assert.deepEqual(dates(W, "2027-01-10", "2027-01-11", "2027-01-19", "2027-01-21", "2027-01-22", "2027-01-23", "2027-01-30", "2027-04-13"),
    ["2027-01-10", "2027-01-18", "2027-01-21", "2027-01-21", "2027-01-22", "2027-01-29", "2027-04-13", "2027-04-13"]);
});

test("deadlines on one day come together; payment plans, UPass and sponsorship are none", () => {
  assert.deepEqual(deadlinesLeft(other, S, "2027-05-01")[0], { date: "2027-05-06", texts: ["Last day to drop a class without penalty", "Last day to add/swap a course"] });
  assert.deepEqual(deadlinesLeft(other, W, "2027-01-29")[0].texts, ["Tuition and fee payment deadline"]);
});

test("Block Week's dates and days still TBD are passed over", () => {
  assert.deepEqual(dates(W, "2027-01-04", "2027-01-08"), ["2027-01-10", "2027-01-10"]);
  assert.deepEqual(dates(S, "2026-12-19"), ["2027-05-06"]);
});

test("none after the term's last one, for a term not on the page, or with no dates", () => {
  assert.deepEqual(deadlinesLeft(other, W, "2027-04-14"), []);
  assert.deepEqual(deadlinesLeft(other, "Fall 2026", "2026-12-19"), []);
  assert.deepEqual(deadlinesLeft(other, "Winter 2028", "2026-12-19"), []);
  assert.deepEqual(deadlinesLeft(undefined, W, "2026-12-19"), []);
});

test("the card's line says what is due and when, in what fits beside its title", () => {
  const a = { other } as AcademicDates, says = ["2027-01-10", "2027-01-11", "2027-01-20", "2027-01-22", "2027-01-23", "2027-01-30"].map((d) => deadlineSay(a, W, of("Regular"), d)!.hint);
  assert.deepEqual(says, ["Join wait list by today", "Wait lists end Jan 18", "Drop for free by Jan 21", "Add or swap by today", "Pay fees by Jan 29", "Withdraw by Apr 13"]);
  for (const s of [...says, "Join wait list by Jan 10"]) assert.ok(fits("Next deadline", s), s);
  assert.equal(deadlineSay(a, S, of("Regular"), "2027-05-01")!.hint, "Drop for free by May 6", "the first of two on one day; the other is a row inside");
});

test("the card has them for regular sections only, and says so when the course has others", () => {
  const a = { other } as AcademicDates;
  assert.equal(deadlineSay(a, W, of("Regular"), "2027-01-20")!.some, false);
  assert.deepEqual(deadlineSay(a, W, of("Block Wk", "Regular"), "2027-01-30"), { hint: "Withdraw by Apr 13", days: deadlinesLeft(other, W, "2027-01-30"), some: true });
  for (const s of ["Block Wk", "Non-Standa", "Part B", "LawRegAcad", "Law Part B", "LawBlockWk", "MD Regular"]) assert.equal(deadlineSay(a, W, of(s), "2027-01-20"), null);
  assert.equal(deadlineSay(null, W, of("Regular"), "2027-01-20"), null);
});

// a deadline the Registrar words anew is skipped for a later one: better than no new dates at all, when it is one of a few
test("nearly every deadline in the file read last is understood", () => {
  const file = JSON.parse(readFileSync(new URL("../../../data/academic_dates.json", import.meta.url), "utf8")) as AcademicDates;
  const rows = file.other!.filter((r) => r.from && /waitlist|\b(drop|add|swap|withdraw)\b|fee/i.test(r.text) && !/block week/i.test(r.text));
  assert.ok(rows.length);
  const lost = rows.filter((r) => !deadlinesLeft(file.other, r.term, r.from!)[0]?.texts.includes(r.text)).map((r) => r.text);
  assert.ok(lost.length <= rows.length / 4, lost.join("; "));
});
