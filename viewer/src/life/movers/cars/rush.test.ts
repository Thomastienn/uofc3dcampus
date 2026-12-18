import assert from "node:assert/strict";
import { test } from "node:test";
import type { AcademicDates } from "../../../campus/facts/hours/academic.ts";
import { carShare, lotTrips, readTraffic, rush, TRAFFIC } from "./rush.ts";

const dates: AcademicDates = {
  formatVersion: 1, source: "", fetched: "", credits: [], covers: ["2026-08-24", "2027-04-30"],
  closures: [{ from: "2027-02-15", name: "Family Day" }], breaks: [{ from: "2027-02-14", to: "2027-02-20", name: "Term Break" }],
  terms: [{ name: "Fall 2026", classes: ["2026-09-01", "2026-12-04"], exams: ["2026-12-08", "2026-12-18"] }, { name: "Winter 2027", classes: ["2027-01-11", "2027-04-13"], exams: ["2027-04-16", "2027-04-27"] }],
};
const at = (d: string, a: AcademicDates | null = dates) => rush(new Date(d), a); // local time; 2026-12-02 is a Wednesday, 2026-12-05 a Saturday

test("weekday: PM peak biggest, AM peak, softer midday, night a tenth", () => {
  assert.equal(at("2026-12-02T16:30"), 1);
  assert.ok(at("2026-12-02T08:00") >= 0.8 && at("2026-12-02T08:00") < 1);
  assert.ok(at("2026-12-02T12:00") < at("2026-12-02T08:00"));
  assert.ok(at("2026-12-02T20:00") < at("2026-12-02T12:00"));
  assert.ok(Math.abs(at("2026-12-02T03:00") - 0.1) < 0.01);
  assert.ok(Math.abs(at("2026-12-02T15:30") - 0.89) < 0.01); // eased between hours
});

test("weekend: lower and flatter, a midday hump", () => {
  assert.ok(at("2026-12-05T12:30") > at("2026-12-05T08:00") && at("2026-12-05T12:30") > at("2026-12-05T18:00"));
  assert.ok(at("2026-12-05T12:30") < at("2026-12-02T16:30"));
  assert.ok(at("2026-12-05T08:00") < at("2026-12-02T08:00"));
});

test("every hour stays in 0.1..1 and wraps smoothly past midnight", () => {
  for (let h = 0; h < 24; h++) for (const d of ["02", "05"]) {
    const v = at(`2026-12-${d}T${String(h).padStart(2, "0")}:59`);
    assert.ok(v >= 0.1 && v <= 1, `${d} ${h}: ${v}`);
  }
});

test("weekday mornings drive in to the lots, afternoons out of them", () => {
  const [fromAm, toAm] = lotTrips(new Date("2026-12-02T08:00"), dates), [fromPm, toPm] = lotTrips(new Date("2026-12-02T17:00"), dates);
  assert.ok(toAm > fromAm && fromPm > toPm);
});

test("a holiday drives like a weekend; a term break and exams leave the city's rush, and only class days fill the lots", () => {
  const trips = (d: string, a: AcademicDates | null = dates) => lotTrips(new Date(`${d}T08:00`), a), weekend = trips("2026-12-05"), classes = trips("2026-12-02");
  assert.equal(at("2027-02-15T16:30"), at("2026-12-05T16:30")); // Family Day, a Monday
  assert.equal(at("2027-02-16T16:30"), 1); // term break
  for (const d of ["2027-02-15", "2027-02-16", "2026-12-10", "2026-12-21"]) assert.deepEqual(trips(d), weekend, d);
  assert.deepEqual(trips("2027-02-12"), classes);
  assert.equal(at("2027-02-15T16:30", null), 1); // holidays not known: its week day
  assert.deepEqual(trips("2027-06-01"), classes); // past the dates known
});

test("the Traffic setting: auto follows the clock but never under light; the rest are fixed; junk reads auto", () => {
  assert.equal(carShare("auto", new Date("2026-12-02T17:00"), dates), 1);
  assert.equal(carShare("auto", new Date("2026-12-02T03:00"), dates), TRAFFIC.light);
  assert.equal(carShare("normal", new Date("2026-12-02T03:00"), dates), TRAFFIC.normal);
  assert.equal(carShare("light", new Date("2026-12-02T17:00"), dates), TRAFFIC.light);
  assert.equal(carShare("off", new Date("2026-12-02T17:00"), dates), 0);
  assert.equal(readTraffic("heavy"), "heavy");
  assert.equal(readTraffic("off"), "off");
  assert.equal(readTraffic("toString"), "auto");
  assert.equal(readTraffic(null), "auto");
});
