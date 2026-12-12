import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, daySlots, dayToShow, level, termPeak, type Enrolled } from "./pulse.ts";

const s = (number: string, days: string, start: string, end: string, enrolled: number | null, from = "2027-01-11", to = "2027-04-13"): Enrolled => ({
  subject: "CPSC", number, section: "01", component: "LEC", session: "Regular", location: "Main UofC Campus", classNbr: number, enrolled, capacity: null,
  meetings: [{ days, start, end, from, to }],
});
// Jan 11, 2027 is a Monday
const A = s("219", "MoWe", "09:00", "09:50", 100), B = s("231", "Mo", "09:30", "10:45", 30), C = s("331", "Tu", "09:00", "10:15", null);
const at = (date: string, time: string) => daySlots([A, B, C], date).find((x) => clock(x.slot) === time)!;

test("a half hour adds up the students of every class on in it, the biggest class first", () => {
  assert.equal(at("2027-01-11", "9:00").students, 100);
  assert.deepEqual(at("2027-01-11", "9:30"), { slot: 19, on: [A, B], students: 130 });
  assert.equal(at("2027-01-11", "10:30").students, 30);
  assert.equal(at("2027-01-11", "11:00").on.length, 0);
});

test("a class that ends on the half hour is not on in the next one", () => {
  const end = daySlots([s("1", "Mo", "09:00", "10:00", 5)], "2027-01-11");
  assert.deepEqual(end.filter((x) => x.students).map((x) => clock(x.slot)), ["9:00", "9:30"]);
});

test("a section with two meetings at once counts once, and one with no number counts as none but is listed", () => {
  const twice = { ...A, meetings: [A.meetings[0], A.meetings[0]] };
  assert.equal(daySlots([twice], "2027-01-11").find((x) => x.slot === 18)!.students, 100);
  assert.deepEqual(at("2027-01-12", "9:00"), { slot: 18, on: [C], students: 0 });
});

test("the day shown is today, else the next one with classes; before the term its first regular day, after it none", () => {
  assert.equal(dayToShow([A, B, C], "2027-01-12"), "2027-01-12");
  assert.equal(dayToShow([A, B, C], "2027-01-14"), "2027-01-18");
  assert.equal(dayToShow([A, B, C, s("9", "Sa", "09:00", "10:00", 5, "2027-01-09", "2027-01-09")], "2026-12-11"), "2027-01-11");
  assert.equal(dayToShow([A, B, C], "2027-05-01"), null);
});

test("a level is a third of the term's peak", () => {
  const top = termPeak([A, B, C]);
  assert.equal(top, 130);
  assert.deepEqual([0, 10, 50, 130].map((x) => level(x, top)), ["No classes", "Quiet", "Steady", "Busy"]);
});
