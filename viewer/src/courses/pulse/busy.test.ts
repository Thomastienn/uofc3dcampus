import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { AcademicDates } from "../../campus/facts/hours/academic.ts";
import { barsOf, guessWhy, levelAt, whenAt, type Busy } from "./busy.ts";
import { HALVES, OPENS } from "./pulse.ts";

const B: Busy = JSON.parse(readFileSync(new URL("../../../../data/busy.json", import.meta.url), "utf8"));
const dates: AcademicDates = JSON.parse(readFileSync(new URL("../../../../data/academic_dates.json", import.meta.url), "utf8"));
/** Campus time, UTC-6 all year. */
const at = (iso: string) => whenAt(B, dates, new Date(`${iso}:00-06:00`));
const TUESDAY = "2027-01-19";

test("a class day shows the half hour on now", () => {
  assert.deepEqual(at(`${TUESDAY}T10:50`), { date: TUESDAY, slot: 21, live: true });
  assert.deepEqual(at(`${TUESDAY}T21:59`), { date: TUESDAY, slot: 43, live: true });
});

test("with no classes on, it shows the next class day at its busiest, and says it is not now", () => {
  const next = (date: string, weekday: number) => ({ date, slot: B.peaks[weekday], live: false });
  assert.deepEqual(at(`${TUESDAY}T07:59`), next(TUESDAY, 1), "before 8:00");
  assert.deepEqual(at(`${TUESDAY}T22:00`), next(TUESDAY, 1), "after 22:00");
  assert.deepEqual(at("2026-12-26T12:00"), next(B.from, 0), "before the term");
  assert.deepEqual(at("2027-01-23T22:00"), next("2027-01-25", 0), "a Saturday night");
  assert.deepEqual(at("2027-02-15T12:00"), next("2027-02-22", 0), "in the term break");
  assert.deepEqual(at("2027-02-20T12:00"), next("2027-02-22", 0), "a Saturday in the term break");
  assert.equal(at("2027-05-01T12:00"), null, "after the term");
});

test("a digit is a level; a weekend is quiet all day", () => {
  const days = ["036".padEnd(HALVES, "9"), ...Array(4).fill("9".repeat(HALVES))], monday = "2027-01-18", saturday = "2027-01-23";
  assert.deepEqual([0, 1, 2, 3].map((i) => levelAt(days, { date: monday, slot: OPENS + i })), [0, 1, 2, 2]);
  assert.equal(levelAt(days, { date: monday, slot: OPENS - 1 }), undefined);
  assert.equal(barsOf(days, monday).length, HALVES);
  assert.deepEqual(at(`${saturday}T12:00`), { date: saturday, slot: 24, live: true });
  assert.deepEqual(barsOf(days, saturday), Array(HALVES).fill(0));
});

test("every place in the file has its five whole days, and a hall its floor and its way", () => {
  const whole = (days: string[]) => days.length === 5 && days.every((d) => /^\d{28}$/.test(d));
  assert.ok(Object.keys(B.buildings).length > 20 && B.halls.length > 300);
  for (const [id, b] of Object.entries(B.buildings)) assert.ok(whole(b.days) && whole(b.odds), id);
  for (const h of B.halls) assert.ok(whole(h.days) && B.floors[h.floor] && h.at.length >= 4 && h.at.length % 2 === 0 && [1, 2, 3].includes(h.wide), JSON.stringify(h));
  assert.ok(B.peaks.length === 5 && B.peaks.every((s) => s >= OPENS && s < OPENS + HALVES));
});

test("the guess beats saying the same level all day by far, and says how often it was right", () => {
  for (const s of [B.tested.buildings, B.tested.halls]) assert.ok(s.right > 0.7 && s.right > s.same + 0.15, JSON.stringify(s));
  assert.match(guessWhy(B), /the same [78] in 10 times for buildings and [78] in 10 for halls/);
});
