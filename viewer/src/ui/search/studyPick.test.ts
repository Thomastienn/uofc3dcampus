import assert from "node:assert/strict";
import { test } from "node:test";
import { bestFirst, seatOf, type Candidate } from "./studyPick.ts";

const at = new Date("2026-12-14T19:00:00Z"), after = (min: number) => new Date(at.getTime() + min * 60e3);
const c = (name: string, minutes: number | null, more: Partial<Candidate> = {}) => ({ name, seat: "desk", state: "open", minutes, until: after(480), percent: null, ...more }) as Candidate & { name: string };
const order = (...all: ReturnType<typeof c>[]) => bestFirst(all, at).map((x) => x.name).join(" ");

test("the shortest walk comes first, and equal ones stay as they came", () => {
  assert.equal(order(c("SS", 9), c("MS", 4), c("ENG", 4), c("ICT", 12)), "MS ENG SS ICT");
});

test("a full place falls behind a slightly longer walk, an empty one gets ahead, one not known is between", () => {
  assert.equal(order(c("FULL", 5, { percent: 95 }), c("UNKNOWN", 6), c("EMPTY", 8, { percent: 10 })), "EMPTY UNKNOWN FULL");
});

test("a food court falls behind desks a few minutes further, a classroom behind desks much further", () => {
  assert.equal(order(c("ROOM", 1, { seat: "poor" }), c("FOOD", 2, { seat: "eatery" }), c("DESKS", 6), c("FAR", 9)), "DESKS FOOD FAR ROOM");
});

test("what closes soon falls behind; closed, closing on arrival and out of reach go last, hours not known before them", () => {
  assert.equal(order(c("SOON", 5, { until: after(30) }), c("LONG", 9), c("ALWAYS", 5, { until: null })), "ALWAYS LONG SOON");
  assert.equal(order(c("SHUT", 1, { state: "closed" }), c("NOWAY", null), c("BARELY", 5, { until: after(12) }), c("CITY", 90), c("UNKNOWN", 20, { state: "unknown", until: null }), c("FAR", 30)), "FAR UNKNOWN SHUT BARELY CITY NOWAY");
});

test("a room that may have a class or a booking, a group's room and one with no table are poor", () => {
  const seat = (NOTES: string | null, CAPACITY: number | null = 40, DEPT = "O & M Admin") => seatOf({ NOTES, CAPACITY, DEPT });
  for (const no of ["Classroom", "English - Classroom", "Open Area - Benches", "Large Staircase", "Computer Science Lab", "Schulich - Home Room", "Breakout Room", "Food Facility Seating. Non Study Space / Short Use Only", null]) assert.equal(seat(no), "poor", String(no));
  assert.equal(seat("Open Area", 40, "Registrar's Office"), "poor");
  assert.equal(seat("Hallway - Cubicles", 2), "poor");
  assert.equal(seat("Open Area", null), "desk");
  assert.equal(seat("Food Facility Seating (The Den)"), "eatery");
  assert.equal(seatOf(undefined), "poor");
});
