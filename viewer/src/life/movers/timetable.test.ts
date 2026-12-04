import assert from "node:assert/strict";
import { test } from "node:test";
import { busiest, busKind, headway, period } from "./timetable.ts";

const at = (d: string) => new Date(d); // local time; 2026-12-02 is a Wednesday, 12-05 a Saturday, 12-06 a Sunday

test("periods: weekday peaks, midday and evening; Saturday day and evening; Sunday; none 1:00 to 5:00", () => {
  const p = (d: string) => period(at(d));
  assert.deepEqual(["06:29", "06:30", "08:29", "08:30", "15:59", "16:00", "17:59", "18:00", "00:30", "01:00", "04:59", "05:00"]
    .map((h) => p(`2026-12-02T${h}`)), [1, 0, 0, 1, 1, 2, 2, 3, 3, -1, -1, 1]);
  assert.deepEqual(["12:00", "18:00", "03:00"].map((h) => p(`2026-12-05T${h}`)), [4, 5, -1]);
  assert.deepEqual(["08:00", "20:00"].map((h) => p(`2026-12-06T${h}`)), [6, 6]);
});

test("headways at twice real life, by route and period", () => {
  assert.equal(headway("9", at("2026-12-02T17:00")), 300); // 10 min PM peak, halved
  assert.equal(headway("MO", at("2026-12-02T12:00")), 330);
  assert.equal(headway("108", at("2026-12-05T12:00")), 1350);
  assert.equal(headway("104", at("2026-12-06T12:00")), 900); // not in the table: 30 min
  assert.equal(headway("9", at("2026-12-02T03:00")), 0);
  assert.equal(busiest("MO"), 210);
});

test("bus kinds by fleet share: mostly Nova CNG, MAX Orange mostly artics", () => {
  const count = (ref: string) => {
    const n: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) n[busKind(ref, (i + 0.5) / 1000)] = (n[busKind(ref, (i + 0.5) / 1000)] ?? 0) + 1;
    return n;
  };
  assert.deepEqual(count("9"), { bus_nova_cng: 501, bus_xd40: 197, bus_d40lf: 176, bus_nova: 126 });
  assert.deepEqual(count("MO"), { bus_xd60_front: 600, bus_nova_cng: 400 });
  assert.equal(busKind("8", 0.999), "bus_nova");
});
