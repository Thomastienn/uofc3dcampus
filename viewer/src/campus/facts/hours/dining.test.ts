import assert from "node:assert/strict";
import { test } from "node:test";
import { openingHours, openSay, outletAt, scheduleOn, type Schedule } from "./dining.ts";

const at = (s: string) => new Date(`2026-12-${s}:00-06:00`); // Calgary is UTC-6 all year; the 14th is a Monday
const sched = (name: string, type: Schedule["type"], periods: string[], start?: string, end?: string): Schedule =>
  ({ id: name, name, type, start_date: start, end_date: end, meal_periods: periods.map((p, i) => ({ meal_period: `P${i}`, opening_hours: p })) });

test("opening_hours: ranges, single days, off, later rules win, and nonsense", () => {
  const w = openingHours("Mo-Th 07:00-17:00; Fr 07:00-16:00; Sa-Su off")!;
  assert.deepEqual(w[1], [[420, 1020]]);
  assert.deepEqual(w[4], [[420, 1020]]);
  assert.deepEqual(w[5], [[420, 960]]);
  assert.deepEqual(w[0], []);
  assert.deepEqual(openingHours("Mo-Su 08:00-11:00; We off")![3], [], "a later rule replaces the range's day");
  assert.deepEqual(openingHours("Sa-Mo 10:00-12:00")!.map((d) => !!d), [true, true, false, false, false, false, true], "wraps the week");
  assert.deepEqual(openingHours(""), Array(7).fill(undefined));
  assert.equal(openingHours("Mo 7am-5pm"), null);
  assert.equal(openingHours("PH off"), null);
});

const LANDING = [
  sched("Standard", "standard", ["Mo-Fr 07:00-11:00; Sa-Su 08:00-11:00", "", "Mo-Su 11:00-16:00", "Mo-Fr 16:00-23:00; Sa-Su 16:00-21:00"]),
  sched("Block Week", "special", ["Mo-Su off"], "2026-12-07", "2026-12-18"),
  sched("Holiday", "special", ["Mo-Su off"], "2026-12-15", "2026-12-15"),
];

test("the shortest special period around the day wins, else standard", () => {
  assert.equal(scheduleOn(LANDING, "2026-12-14")!.name, "Block Week");
  assert.equal(scheduleOn(LANDING, "2026-12-15")!.name, "Holiday");
  assert.equal(scheduleOn(LANDING, "2026-12-19")!.name, "Standard");
});

test("an outlet's state: meal periods back to back are one opening, closed by a special period says so", () => {
  assert.deepEqual(outletAt(LANDING, at("19T12:00")), { state: "open", until: at("19T21:00"), label: null });
  assert.deepEqual(outletAt(LANDING, at("19T22:00")), { state: "closed", until: at("20T08:00"), label: null });
  assert.deepEqual(outletAt(LANDING, at("14T12:00")), { state: "closed", until: at("19T08:00"), label: "Block Week" });
  assert.equal(outletAt([sched("Standard", "standard", ["Mo 7am"])], at("14T12:00")).state, "unknown");
  assert.equal(outletAt([sched("Standard", "standard", ["Tu-Fr 07:00-17:00"])], at("14T12:00")).state, "unknown", "silent about Monday");
});

test("in words", () => {
  const now = at("14T12:00");
  assert.equal(openSay({ state: "open", until: at("14T19:00") }, now), "Open until 19:00");
  assert.equal(openSay({ state: "closed", until: at("14T19:00") }, now), "Closed · opens 19:00");
  assert.equal(openSay({ state: "closed", until: at("19T08:00"), label: "Block Week" }, now), "Closed during Block Week · opens Sat 08:00");
  assert.equal(openSay({ state: "unknown", until: null }, now), null);
  assert.equal(openSay({ state: "open", until: at("14T22:00"), building: true }, now), "Building open until 22:00", "the building's hours, not the café's");
  assert.equal(openSay({ state: "closed", until: at("19T06:00"), building: true }, now), "Building closed · opens Sat 06:00");
  assert.equal(openSay({ state: "closed", until: at("21T07:00") }, now), "Closed · opens Mon Dec 21 07:00", "a week off or more: the date, as the week day is today's too");
});
