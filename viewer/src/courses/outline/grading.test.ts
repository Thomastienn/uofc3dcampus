import assert from "node:assert/strict";
import { test } from "node:test";
import type { Outlines } from "../courses.ts";
import { cut, fixed, forSections, hasFinal, hintOf, pick, termSay, whenSay, type Graded, type Outline, type Part } from "./grading.ts";

const part = (name: string, weight: number, kind: Part["kind"], more: Partial<Part> = {}): Part => ({ name, weight, kind, ...more });
const outline = (parts: Part[] | null, sections: Outline["sections"] = ["LEC 1"]): Outline => ({ sections, url: "u", read: "2026-12-29", said: parts && { parts, textbooks: null } });
const FINAL = part("Final", 40, "final"), MIDTERMS = [part("Midterm 1", 30, "exam"), part("Mid-Term 2", 30, "exam")];

test("the closed line says the final, the tests and the term", () => {
  assert.equal(hintOf([outline([FINAL, ...MIDTERMS])], "Winter 2027"), "Final 40% · 2 midterms · Winter 2027");
  assert.equal(hintOf([outline([part("Test 1", 50, "exam"), part("Essay", 50, "paper")])], "Fall 2026"), "No final exam · 1 test · Fall 2026");
  assert.equal(hintOf([outline([FINAL, part("Tests (best 2 of 3)", 60, "exam")])], "Fall 2026"), "Final 40% · Fall 2026", "one row for several tests does not say how many");
  assert.equal(hintOf([outline([FINAL, ...MIDTERMS]), outline([part("Final", 30, "final"), part("Test", 70, "exam")])], "Fall 2026"), "Final 30 to 40% · differs by section · Fall 2026");
  assert.equal(hintOf([outline(null)], "Fall 2026"), undefined);
  assert.equal(hintOf([outline([part("Test", 100, "exam")]), outline(null)], "Fall 2026"), "1 test · some sections not read · Fall 2026", "the section not read may have a final");
});

test("an outline whose rules speak of a final that its weights lack leaves it open, unless they say there is none", () => {
  const essay = [part("Essay", 100, "paper")];
  assert.deepEqual(["", "The take-home final examination is open book.", "There are no midterm or final exams for this course.", "This course does not have a final exam.",
    "Each piece of work (reports, midterm exam(s) or final examination) will be assigned a grade.", "The same rules as the Deferred Final Exams."].map((s) => hasFinal(essay, s)), [false, undefined, false, false, false, false]);
  assert.equal(hasFinal([FINAL], "There is no final exam."), true);
  const open = outline(essay);
  open.said!.exams = "The take-home final examination is open book.";
  assert.equal(hintOf([open], "Winter 2027"), "Winter 2027");
});

test("a day has its time and length, and its year where that is not the term's", () => {
  const at = { date: "2027-02-05", time: "19:00", minutes: 90 };
  assert.equal(whenSay(at, "Winter 2027"), "Fri, Feb 5 · 19:00–20:30");
  assert.equal(whenSay({ date: at.date }, "Fall 2026"), "Fri, Feb 5, 2027");
  assert.equal(whenSay(at, undefined), "Fri, Feb 5, 2027 · 19:00–20:30");
  assert.equal(whenSay({ ...at, minutes: undefined }, "Winter 2027"), "Fri, Feb 5 · 19:00");
  assert.equal(whenSay({ ...at, minutes: 2880 }, "Winter 2027"), "Fri, Feb 5 · 19:00, for 2 days");
  assert.equal(whenSay({ ...at, minutes: 360 }, "Winter 2027"), "Fri, Feb 5 · 19:00, for 6 hours");
});

test("tests with a day stand out; a quiz only with a time, and homework never", () => {
  const date = "2027-02-05";
  assert.deepEqual([part("M", 1, "exam", { date }), part("M", 1, "exam"), part("Q", 1, "quiz", { date }), part("Q", 1, "quiz", { date, time: "10:00" }), part("A", 1, "assignment", { date, time: "23:00" })].map(fixed), [true, false, false, true, false]);
});

const link = (term: string): Outlines => ({ term, links: [{ sections: null, url: term }] });
const graded: Graded = { level: "undergraduate", terms: [], shown: [{ term: "Fall 2026", outlines: [outline([FINAL])] }] };

test("a card shows its own term's outline, else the newest we have the words of, else the newest link", () => {
  const list = [link("Winter 2027"), link("Fall 2026"), link("Fall 2020")], of = (term: string | undefined, g: Graded | null = graded) => { const p = pick(list, g ?? undefined, term); return [p.links.term, p.others.length, p.read.length]; };
  assert.deepEqual(of("Winter 2027"), ["Winter 2027", 2, 0], "posted and not read: its link, not another term's grading");
  assert.deepEqual(of("Spring 2027"), ["Fall 2026", 2, 1]);
  assert.deepEqual(of(undefined, null), ["Winter 2027", 2, 0]);
});

test("another term's outline says whose it is", () => {
  assert.equal(termSay("Winter 2027", "Winter 2027"), undefined);
  assert.match(termSay("Fall 2026", "Winter 2027")!, /^This is from Fall 2026\. We have no outline for Winter 2027/);
  assert.match(termSay("Fall 2026", undefined)!, /^This is from Fall 2026\./);
  assert.match(termSay("Winter 2027", "Fall 2026")!, /later term than Fall 2026/);
});

test("outlines are named by their sections, two of the same section by their place too", () => {
  assert.deepEqual(forSections([outline([], ["LEC 1", "LEC 3"]), outline([], ["LEC 2"]), outline([], ["LEC 2"]), outline([], [null])]), ["LEC 1, LEC 3", "LEC 2", "LEC 2 (3)", "Outline (4)"]);
});

test("long words are cut after a whole word, and not for a few letters", () => {
  assert.equal(cut("Bring one sheet of notes, and a calculator that is allowed", 24), "Bring one sheet of notes");
  assert.equal(cut("Bring one sheet of notes only", 24), "Bring one sheet of notes only");
});
