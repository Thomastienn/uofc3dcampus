import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { AcademicDates } from "../../campus/facts/hours/academic.ts";
import type { CourseIndex } from "../courses.ts";
import { asksPass, oddTime, passDay, passDue, passOn, passToday, sessionsOf, sessionTime, type Pass, type Session } from "./pass.ts";

const s = (code: string, day: string, start: string, end: string, only: string | null = null): Session =>
  ({ subject: code.split(" ")[0], number: code.split(" ")[1], only, day, start, end, building: "SA", room: "243", printed: [code, day, `${start} as printed`, "SA 243"] });
const pass = {
  term: "Fall 2026", fetched: "2026-12-19", revised: "2026-09-08", page: "", pdf: "", examReviews: null, credits: [],
  sessions: [s("CHEM 203", "Wednesday", "14:00", "14:50"), s("CHEM 203", "Monday", "22:00", "22:50"), s("CHEM 203", "Monday", "12:00", "12:50"), s("CHEM 201", "Monday", "14:00", "14:50", "LEC 01"), s("MATH 275", "Wednesday", "14:00", "02:50")],
} satisfies Pass;
const dates = JSON.parse(readFileSync(new URL("../../../../data/academic_dates.json", import.meta.url), "utf8")) as AcademicDates;
const fall: AcademicDates = { ...dates, covers: ["2026-08-24", "2027-08-22"], closures: [{ from: "2026-11-11", name: "Remembrance Day" }], breaks: [{ from: "2026-11-08", to: "2026-11-14", name: "Term break" }],
  terms: [{ name: "Fall 2026", classes: ["2026-09-01", "2026-12-04"], exams: ["2026-12-08", "2026-12-18"] }, { name: "Winter 2027", classes: ["2027-01-11", "2027-04-13"], exams: ["2027-04-16", "2027-04-27"] }] };
const ix = { subjects: { CHEM: [["201", "General Chemistry I"], ["203", "General Chemistry II"]], MATH: [["275", "Calculus"]] } } as unknown as CourseIndex;

const winter: Pass = { ...pass, term: "Winter 2027", sessions: [s("CHEM 203", "Friday", "10:00", "10:50")] };

test("by day, the schedule is that of the term on, else of the next to start, else the newest", () => {
  const on = (d: string, a: AcademicDates | null = fall) => passOn([pass, winter], a, d).term;
  for (const d of ["2026-08-20", "2026-11-09", "2026-11-16", "2026-12-18"]) assert.equal(on(d), "Fall 2026", d); // Winter's is out already
  for (const d of ["2026-12-19", "2027-01-18", "2027-06-01"]) assert.equal(on(d), "Winter 2027", d);
  assert.equal(on("2026-11-16", null), "Winter 2027");
  assert.equal(passOn([pass], fall, "2027-01-18"), pass);
});

test("by term, the schedule is that term's also when it lacks the course, and today's when the term has none", () => {
  const of = (d: string, term?: string) => passOn([pass, winter], fall, d, term);
  assert.equal(of("2026-11-16", "Winter 2027"), winter);
  assert.equal(passDay(winter, fall, "2026-11-16").kind, "early");
  assert.equal(of("2027-01-18", "Fall 2026"), pass);
  assert.deepEqual(sessionsOf(of("2026-11-16", "Winter 2027"), "CHEM", "201"), []); // Fall has some
  for (const term of ["Spring 2027", undefined]) assert.equal(of("2026-11-16", term), pass);
});

test("sessions are on only on class days of their own term", () => {
  const kind = (d: string) => passDay(pass, fall, d).kind;
  assert.equal(kind("2026-11-16"), "on");
  assert.equal(kind("2026-12-04"), "on");
  assert.equal(kind("2026-12-19"), "ended");
  assert.equal(kind("2027-01-18"), "ended"); // classes are on again, of another term
  assert.equal(kind("2026-08-31"), "early");
  assert.equal(passDay(pass, null, "2026-11-16").kind, "unknown");
  assert.equal(passDay({ ...pass, term: "Fall 2025" }, fall, "2026-11-16").kind, "unknown");
  assert.match(passDay(pass, fall, "2026-12-19").say, /Fall 2026, which has ended/);
});

test("exam weeks, the term break and holidays claim neither way", () => {
  for (const [d, is, why] of [["2026-12-10", "exams", "Final exams"], ["2026-12-06", "exams", "classes are over"], ["2026-11-09", "off", "Term break"], ["2026-11-11", "off", "Remembrance Day"]]) {
    const { kind, say } = passDay(pass, fall, d);
    assert.equal(kind, is, d);
    assert.match(say, new RegExp(`${why}.*does not say whether sessions run`));
  }
});

test("a course's sessions go through the week, odd times as printed and said so", () => {
  const of = sessionsOf(pass, "CHEM", "203");
  assert.deepEqual(of.map(sessionTime), ["Mon 12:00–12:50", "Mon 22:00–22:50", "Wed 14:00–14:50"]);
  assert.deepEqual(of.map(oddTime), ["", "The schedule prints “22:00 as printed”.", ""]);
  assert.equal(oddTime(sessionsOf(pass, "MATH", "275")[0]), "The schedule prints “14:00 as printed”.");
  assert.deepEqual(sessionsOf(null, "CHEM", "203"), []);
});

test("today's courses, and why there are none", () => {
  const on = (d: string) => passToday(pass, fall, ix, d);
  assert.deepEqual(on("2026-11-16").courses.map((c) => [c.subject, c.number, c.title, c.at.map((x) => x.start)]),
    [["CHEM", "201", "General Chemistry I", ["14:00"]], ["CHEM", "203", "General Chemistry II", ["12:00", "22:00"]]]);
  assert.deepEqual(on("2026-11-17"), { courses: [], say: "The Fall 2026 schedule has none on a Tuesday." });
  for (const d of ["2026-12-19", "2026-12-14", "2026-11-09", "2027-01-18"]) {
    assert.deepEqual(on(d).courses, [], d);
    assert.ok(on(d).say, d);
  }
});

test("a refetch is due once a newer term is a week away, until the schedule is of that term", () => {
  const due = (held: string, d: string) => passDue(held, fall, d);
  assert.equal(due("Fall 2026", "2026-11-16"), undefined);
  assert.equal(due("Fall 2026", "2027-01-03"), undefined);
  assert.equal(due("Fall 2026", "2027-01-04"), "Winter 2027");
  assert.equal(due("Fall 2026", "2027-03-01"), "Winter 2027");
  assert.equal(due("Winter 2027", "2027-03-01"), undefined);
  assert.equal(due("Fall 2026", "2027-04-28"), undefined); // Winter is over too
});

test("which searches ask for study sessions", () => {
  for (const q of ["PASS", "pass sessions", "study session", "study sessions today", "courses with a study session today", "PASS study sessions"]) assert.ok(asksPass(q), q);
  for (const q of ["", "passage", "courses", "study", "session", "chem 201", "bus pass", "pass 101"]) assert.ok(!asksPass(q), q);
});
