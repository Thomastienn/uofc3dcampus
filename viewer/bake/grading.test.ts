// bake/grading.ts: what a card shows of an outline, from the facts read out of its PDF.
import assert from "node:assert/strict";
import { test } from "node:test";
import { gradingFiles, hider, noFinal, type Facts, type Row } from "./grading.ts";

const hide = hider(["SA", "MS", "BI", "TI", "ST"]);
const facts = (more: Partial<Facts> = {}): Facts => ({
  term: "Winter 2027", approved: "2026-12-17", bonus: [], cutoffs: null, textbooks: null, examPolicy: null, passRule: null, fees: null, outOfClass: [], read: "2026-12-29",
  parts: [{ name: "Midterm", weight: 60, kind: "exam", due: "Feb 05 2027 Out-of-class", date: "2027-02-05", where: "Out-of-class" }, { name: "Final Exam", weight: 40, kind: "final", due: "Scheduled by Registrar" }], ...more,
});
const row = (url: string, more: Partial<Row> = {}): Row => ({ subject: "BIOL", number: "211", term: "Winter 2027", sections: "LEC 1", url, ...more });
const bake = (rows: Row[], by: Record<string, Facts>, terms = ["Winter 2027"]) => gradingFiles(rows, by, (_, n) => (n === "599.8" ? undefined : +n < 600 ? "undergraduate" : "graduate"), terms, hide).BIOL;
const only = (f: Facts) => bake([row("a")], { a: f }).courses["211"]!.shown[0].outlines[0].said!;

test("rooms and emails are taken out of printed words, and what only looks like one stays", () => {
  assert.equal(hide("Held in SA204, MS 317 and BI 211/249. Ask a.b@ucalgary.ca"), "Held in [room], [room] and [room]. Ask [email]");
  assert.equal(hide("in room 148"), "in [room]");
  for (const s of ["A TI 30X calculator", "after BIOL 211", "pp 120 to 130", "due @ 11:59 PM", "leave the room 15 minutes early"]) assert.equal(hide(s), s);
});

test("no room is left in what a card gets, wherever the outline prints it", () => {
  const said = only(facts({
    parts: [{ name: "Quiz in ST 140", weight: 100, kind: "quiz", due: "Feb 05 2027 in class (SA 109)", date: "2027-02-05", where: "in class (SA 109)", note: "Come to MS 521." }],
    examPolicy: "Written in ST 140.", outOfClass: [{ activity: "Field trip", when: "Monday at ST 140", date: null, time: null, minutes: null }],
  }));
  assert.doesNotMatch(JSON.stringify(said), /ST 140|SA 109|MS 521/);
  assert.equal(said.parts[0].at, "class");
});

test("a test gets the time its outline prints among the activities outside class hours; the rest of those are listed apart", () => {
  const at = { date: "2027-02-05", time: "19:00", minutes: 90 };
  const said = only(facts({ outOfClass: [{ activity: "Midterm", when: "Friday, February 5, 2027 at 7:00 pm (90 Minutes)", ...at }, { activity: "Deferred Midterm", when: "Saturday", ...at, date: "2027-03-06" }] }));
  assert.deepEqual(said.parts[0], { name: "Midterm", weight: 60, kind: "exam", ...at, at: "outside" });
  assert.deepEqual(said.outside, [{ what: "Deferred Midterm", ...at, date: "2027-03-06" }]);
});

test("a date that cannot be in the term is only ever printed words", () => {
  const said = only(facts({
    parts: [{ name: "Midterm", weight: 100, kind: "exam", due: "Feb 10 2026 at 08:00 am", date: "2026-02-10", time: "08:00", minutes: 75, dateOff: true }],
    outOfClass: [{ activity: "Make-up", when: "February 4, 2026", date: "2026-02-04", time: null, minutes: null },
      { activity: "Contest", when: "June 4, 2027", date: "2027-06-04", time: null, minutes: null, dateOff: true }],
  }));
  assert.deepEqual(said.parts, [{ name: "Midterm", weight: 100, kind: "exam", due: "Feb 10 2026 at 08:00 am", old: true }]);
  assert.deepEqual(said.outside, [{ what: "Make-up", say: "February 4, 2026" }, { what: "Contest", say: "June 4, 2027" }]);
});

test("textbooks not needed and not said stay apart, and fees that are none are left out", () => {
  assert.deepEqual([only(facts({ textbooks: [] })).textbooks, only(facts()).textbooks], [[], null]);
  assert.equal(only(facts({ fees: "There are no mandatory or optional course supplemental fees for this course." })).fees, undefined);
  assert.equal(only(facts({ fees: "There are no fees. A field trip costs $20." })).fees, "There are no fees. A field trip costs $20.");
});

test("sections that say the same share one outline, others have their own, and one we could not read has no words", () => {
  const rows = [row("a"), row("b", { sections: "LEC 2" }), row("c", { sections: "LEC 3" }), row("d", { sections: "LEC 4" })];
  const { outlines } = bake(rows, { a: facts(), b: facts(), c: facts({ passRule: "Pass the final." }), d: facts({ parts: null }) }).courses["211"]!.shown[0];
  assert.deepEqual(outlines.map((o) => [o.sections, !!o.said]), [[["LEC 1", "LEC 2"], true], [["LEC 3"], true], [["LEC 4"], false]]);
});

test("the words are kept of the newest term and those a card can be on, the make-up of every term", () => {
  const rows = [row("a", { term: "Fall 2024" }), row("b", { term: "Fall 2025" }), row("c", { term: "Winter 2025" })], { shown, terms } = bake(rows, { a: facts(), b: facts(), c: facts() }, ["Fall 2024"]).courses["211"]!;
  assert.deepEqual(shown.map((s) => s.term), ["Fall 2025", "Fall 2024"]);
  assert.deepEqual(terms.map((t) => t.term), ["Fall 2025", "Winter 2025", "Fall 2024"]);
  assert.deepEqual(terms[0].mixes, [{ tests: 60, final: 40 }]);
});

test("the usual final is the middle one of a subject's courses of a level, by the newest outline of each; a topic with no course is not counted", () => {
  const final = (n: number) => facts({ parts: [{ name: "Final", weight: n, kind: "final", due: null }, { name: "Work", weight: 100 - n, kind: "paper", due: null }] });
  const rows = [row("30"), row("90", { term: "Fall 2024" }), row("0", { number: "305" }), row("50", { number: "311" }), row("70", { number: "601" }), row("80", { number: "599.8" })];
  assert.deepEqual(bake(rows, Object.fromEntries(rows.map((r) => [r.url, final(+r.url)]))).usual, { undergraduate: { final: 30, of: 3, none: 1 }, graduate: { final: 70, of: 1, none: 0 } });
});

test("a course has no final only where each of its outlines was read, is of the term and has none", () => {
  const none = facts({ parts: [{ name: "Essay", weight: 100, kind: "paper", due: null }] }), by = { none, final: facts(), unread: facts({ parts: null }), old: { ...none, termOff: true }, open: { ...none, passRule: "Pass the Take-Home Final Examination." } };
  const of = (...urls: string[]) => noFinal(urls.map((u) => row(u)), by);
  assert.deepEqual([of("none"), of("none", "final"), of("none", "unread"), of("none", "old"), of("none", "missing"), of("open"), of()], [true, false, undefined, undefined, undefined, undefined, undefined]);
});

test("an outline of another term says so and is not counted among the terms", () => {
  const file = bake([row("a")], { a: facts({ termOff: true, term: "Fall 2025" }) });
  assert.equal(file.courses["211"]!.shown[0].outlines[0].said!.of, "Fall 2025");
  assert.deepEqual([file.courses["211"]!.terms, file.usual], [[], {}]);
});
