import assert from "node:assert/strict";
import { test } from "node:test";
import { carShare, lotTrips, readTraffic, rush, TRAFFIC } from "./rush.ts";

const at = (d: string) => rush(new Date(d)); // local time; 2026-12-02 is a Wednesday, 2026-12-05 a Saturday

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
  const [fromAm, toAm] = lotTrips(new Date("2026-12-02T08:00")), [fromPm, toPm] = lotTrips(new Date("2026-12-02T17:00"));
  assert.ok(toAm > fromAm && fromPm > toPm);
});

test("the Traffic setting: auto follows the clock but never under light; the rest are fixed; junk reads auto", () => {
  assert.equal(carShare("auto", new Date("2026-12-02T17:00")), 1);
  assert.equal(carShare("auto", new Date("2026-12-02T03:00")), TRAFFIC.light);
  assert.equal(carShare("normal", new Date("2026-12-02T03:00")), TRAFFIC.normal);
  assert.equal(carShare("light", new Date("2026-12-02T17:00")), TRAFFIC.light);
  assert.equal(carShare("off", new Date("2026-12-02T17:00")), 0);
  assert.equal(readTraffic("heavy"), "heavy");
  assert.equal(readTraffic("off"), "off");
  assert.equal(readTraffic("toString"), "auto");
  assert.equal(readTraffic(null), "auto");
});
