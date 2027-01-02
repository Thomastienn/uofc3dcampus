import assert from "node:assert/strict";
import { test } from "node:test";
import type { AcademicDates } from "../../campus/facts/hours/academic.ts";
import type { Term } from "../courses.ts";
import { clock, daySlots, dayToShow, level, outlook, termPeak, termsNear, type Enrolled } from "./pulse.ts";

const s = (number: string, days: string, start: string, end: string, enrolled: number | null, from = "2027-01-11", to = "2027-04-13"): Enrolled => ({
  subject: "CPSC", number, section: "01", component: "LEC", session: "Regular", location: "Main UofC Campus", classNbr: number, enrolled, capacity: null,
  meetings: [{ days, start, end, from, to }],
});
const dates: AcademicDates = {
  formatVersion: 1, source: "", fetched: "2026-12-18", credits: [], covers: ["2026-08-24", "2027-08-22"],
  closures: [{ from: "2027-02-15", name: "Family Day" }, { from: "2027-03-29", name: "Easter Monday" }], breaks: [{ from: "2027-02-14", to: "2027-02-20", name: "Term Break" }],
  terms: [{ name: "Winter 2027", classes: ["2027-01-11", "2027-04-13"], exams: ["2027-04-16", "2027-04-27"] }],
};
// Jan 11, 2027 is a Monday
const A = s("219", "MoWe", "09:00", "09:50", 100), B = s("231", "Mo", "09:30", "10:45", 30), C = s("331", "Tu", "09:00", "10:15", null);
const at = (date: string, time: string) => daySlots([A, B, C], dates, date).find((x) => clock(x.slot) === time)!;

test("a half hour adds up the students of every class on in it, the biggest class first", () => {
  assert.equal(at("2027-01-11", "9:00").students, 100);
  assert.deepEqual(at("2027-01-11", "9:30"), { slot: 19, on: [A, B], students: 130 });
  assert.equal(at("2027-01-11", "10:30").students, 30);
  assert.equal(at("2027-01-11", "11:00").on.length, 0);
});

test("a class that ends on the half hour is not on in the next one", () => {
  const end = daySlots([s("1", "Mo", "09:00", "10:00", 5)], dates, "2027-01-11");
  assert.deepEqual(end.filter((x) => x.students).map((x) => clock(x.slot)), ["9:00", "9:30"]);
});

test("a section with two meetings at once counts once, and one with no number counts as none but is listed", () => {
  const twice = { ...A, meetings: [A.meetings[0], A.meetings[0]] };
  assert.equal(daySlots([twice], dates, "2027-01-11").find((x) => x.slot === 18)!.students, 100);
  assert.deepEqual(at("2027-01-12", "9:00"), { slot: 18, on: [C], students: 0 });
});

test("the day shown is today, else the next one with classes; before the term its first regular day, after it none", () => {
  assert.equal(dayToShow([A, B, C], dates, "2027-01-12"), "2027-01-12");
  assert.equal(dayToShow([A, B, C], dates, "2027-01-14"), "2027-01-18");
  assert.equal(dayToShow([A, B, C, s("9", "Sa", "09:00", "10:00", 5, "2027-01-09", "2027-01-09")], dates, "2026-12-11"), "2027-01-11");
  assert.equal(dayToShow([A, B, C], dates, "2027-05-01"), null);
});

test("a holiday and a term break have no classes, and the next class day comes after them", () => {
  for (const d of ["2027-02-15", "2027-02-16", "2027-02-17", "2027-03-29"]) assert.ok(daySlots([A, B, C], dates, d).every((x) => !x.on.length), d);
  assert.equal(dayToShow([A, B, C], dates, "2027-02-11"), "2027-02-22");
  assert.equal(dayToShow([A, B, C], dates, "2027-02-16"), "2027-02-22");
  assert.equal(dayToShow([A, B, C], dates, "2027-03-29"), "2027-03-30");
  const sunday = [A, B, C, s("9", "Su", "08:00", "08:30", 16)];
  assert.equal(dayToShow(sunday, dates, "2027-02-15"), "2027-02-21");
  assert.equal(dayToShow(sunday, dates, "2027-02-15", true), "2027-02-22");
  assert.equal(dayToShow(sunday, dates, "2027-02-21", true), "2027-02-22", "nor today's own");
  assert.equal(dayToShow(sunday, dates, "2027-02-22", true), "2027-02-22");
});

test("without the dates, or past them, a day shows the schedule as it is", () => {
  assert.equal(dayToShow([A, B, C], null, "2027-02-15"), "2027-02-15");
  assert.equal(dayToShow([A, B, C], { ...dates, covers: ["2026-08-24", "2027-01-31"] }, "2027-02-15"), "2027-02-15");
});

test("a level is a third of the term's peak, which a holiday does not set", () => {
  const top = termPeak([A, B, C, s("9", "Mo", "09:00", "10:00", 999, "2027-02-15", "2027-02-15")], dates);
  assert.equal(top, 130);
  assert.deepEqual([0, 10, 50, 130].map((x) => level(x, top)), ["No classes", "Quiet", "Steady", "Busy"]);
});

test("in the night it is quiet, and the outlook says when that ends", () => {
  assert.equal(outlook(["Quiet", "Steady", "Busy"], -1), "Quiet now, busier from 8:30");
  assert.equal(outlook(["Steady", "Steady"], -5), "Quiet now, busier from 8:00");
  assert.equal(outlook(["Quiet", "Busy"], 30), "Quiet for the rest of the day");
});

test("only the terms on now and the next to start are fetched", () => {
  const term = (id: string, from: string, to: string, enrolment = true): Term => ({ id, name: id, from, to, fetched: "2027-03-01", enrolment });
  const terms = [term("2267", "2026-09-08", "2026-12-18"), term("2271", "2027-01-11", "2027-05-21"), term("2273", "2027-05-03", "2027-06-18"), term("2275", "2027-06-28", "2027-08-20"), term("2277", "2027-09-07", "2027-12-08")];
  const near = (today: string, list = terms) => termsNear(list, today).map((t) => t.id);
  assert.deepEqual(near("2027-01-01"), ["2271"]);
  assert.deepEqual(near("2027-03-02"), ["2271", "2273"]);
  assert.deepEqual(near("2027-05-04"), ["2271", "2273", "2275"], "winter's last few classes");
  assert.deepEqual(near("2027-10-01"), ["2277"]);
  assert.deepEqual(near("2027-03-02", [terms[1], term("2273", "2027-05-03", "2027-06-18", false), terms[3]]), ["2271", "2275"], "one with no numbers yet is passed over");
  assert.deepEqual(near("2028-03-02"), []);
});

test("the outlook names the next change that holds for an hour", () => {
  const say = (...students: number[]) => outlook(students.map((n) => level(n, 90)), 0);
  assert.equal(say(80, 80, 40, 40), "Busy now, quieter from 9:00");
  assert.equal(say(80, 40, 80, 40, 10), "Busy now, quieter from 9:30");
  assert.equal(say(10, 10, 40, 80), "Quiet now, busier from 9:00");
  assert.equal(say(10, 10, 10), "Quiet for the rest of the day");
  assert.equal(say(80, 10), "Busy now, quieter from 8:30");
  assert.equal(outlook(["Busy", "Quiet", "Quiet", "Steady"], 1), "Quiet for the rest of the day"); // what came before does not count
  assert.equal(say(0, 0, 0), "No classes for the rest of the day");
  assert.equal(say(0, 10, 10), "Quiet for the rest of the day"); // a few still come
  assert.equal(say(0, 10, 10, 40, 40), "No classes now, busier from 9:30"); // a few students are still quiet
});
