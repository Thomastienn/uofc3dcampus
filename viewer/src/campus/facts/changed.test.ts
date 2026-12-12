import assert from "node:assert/strict";
import { test } from "node:test";
import { newHours, rowWeek, scheduleWeek } from "./changed.ts";
import type { Schedule } from "./dining.ts";

const NOW = new Date("2026-12-12T12:00:00Z"), SEEN = "2026-12-11";
const row = (regular: string, weekend: string) => rowWeek({ regular, weekend });
const sched = (...hours: string[]): Schedule => ({ id: "x", name: "Standard", type: "standard", meal_periods: hours.map((h) => ({ meal_period: "", opening_hours: h })) });
const change = (...runs: [days: string, is: string, was: string][]) => ({ seen: "Dec 11", runs: runs.map(([days, is, was]) => ({ days, is, was })) });

test("names only the days that differ, joined when they say the same", () => {
  const was = row("M-F 0700-2000", "Sat/Sun 1000-1800");
  assert.deepEqual(newHours(SEEN, row("M-F 0700-2000", "Sat/Sun 1000-2000"), was, NOW), change(["Sat-Sun", "10:00-20:00", "10:00-18:00"]));
  assert.deepEqual(newHours(SEEN, row("M-F 0700-2000", "Sat 1000-1800, Sun Secured"), was, NOW), change(["Sun", "Secured", "10:00-18:00"]));
  assert.deepEqual(newHours(SEEN, row("M- 0700-2100, Fri 0700-1900", "Sat/Sun 1000-1800"), was, NOW), change(["Mon-Thu", "07:00-21:00", "07:00-20:00"], ["Fri", "07:00-19:00", "07:00-20:00"]));
});

test("equal days apart from each other stay apart", () => {
  const is = scheduleWeek(sched("Mo 08:00-15:00; Tu 08:00-17:00; We 08:00-15:00")), was = scheduleWeek(sched("Mo-We 08:00-17:00"));
  assert.deepEqual(newHours(SEEN, is, was, NOW), change(["Mon", "08:00-15:00", "08:00-17:00"], ["Wed", "08:00-15:00", "08:00-17:00"]));
});

test("silent when the same hours are only written another way, or the change is old", () => {
  assert.equal(newHours(SEEN, row("M-F 0700-2000", "Sat/Sun 1000-1800"), row("M- 0700-2000, Fri 0700-2000", "Sat 1000-1800, Sun 1000-1800"), NOW), null);
  assert.equal(newHours(SEEN, scheduleWeek(sched("Mo-Su 11:00-15:00", "Mo-Su 15:00-20:00")), scheduleWeek(sched("Mo-Su 11:00-16:00", "Mo-Su 16:00-20:00")), NOW), null);
  assert.equal(newHours("2026-11-01", row("M-F 0700-2000", ""), row("M-F 0700-1900", ""), NOW), null);
});

test("closed and split days; a week not understood is never half-read", () => {
  assert.deepEqual(newHours(SEEN, scheduleWeek(sched("Sa 08:00-11:00,12:00-14:00")), scheduleWeek(sched("Sa off")), NOW), change(["Sat", "08:00-11:00, 12:00-14:00", "Closed"]));
  assert.deepEqual(newHours(SEEN, row("By appointment", ""), row("M-F 0700-2000", ""), NOW), change());
});
