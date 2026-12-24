import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, days, first, hoursSay, key, light, moved, parts, until } from "./day.ts";

const at = (iso: string) => new Date(`${iso}:00-06:00`).getTime();
const near = (t: number, iso: string, min: number) => assert.ok(Math.abs(t - at(iso)) <= min * 60_000, `${clock(t)}, not ${iso}`);

test("sunrise and sunset are Calgary's, to 3 minutes (api.sunrise-sunset.org for 51.078, -114.13, read 2026-12-23, in UTC-6)", () => {
  const long = light("2026-06-21"), short = light("2026-12-21");
  near(long.rise, "2026-06-21T05:21", 3), near(long.set, "2026-06-21T21:55", 3);
  near(short.rise, "2026-12-21T09:37", 3), near(short.set, "2026-12-21T17:32", 3);
});

test("it starts at now, or at the next sunrise in the dark", () => {
  assert.equal(first(at("2026-12-23T13:00")), at("2026-12-23T13:00"));
  assert.equal(first(at("2026-12-23T05:00")), light("2026-12-23").rise);
  assert.equal(first(at("2026-12-23T21:00")), light("2026-12-24").rise);
  assert.deepEqual(days(at("2026-12-23T21:00")).map((d) => [d.name, d.date]), [["Tomorrow", "2026-12-24"], ["Jun 21", "2026-06-21"], ["Dec 21", "2026-12-21"]]);
  assert.equal(days(at("2026-12-23T13:00"))[0].name, "Today");
});

test("another day keeps the time, within its daylight", () => {
  assert.equal(moved(at("2026-06-21T13:00"), "2026-12-21"), at("2026-12-21T13:00"));
  assert.equal(moved(at("2026-06-21T21:00"), "2026-12-21"), light("2026-12-21").set);
});

test("the key names no more hours than the day has", () => {
  assert.deepEqual(key("day", light("2026-12-21")).map((r) => r.label), ["6 h", "4 h", "2 h", "0 h"]);
  assert.deepEqual(key("day", light("2026-06-21")).map((r) => r.label), ["16 h", "12 h", "8 h", "4 h", "0 h"]);
});

test("how long the sun stays, and hours in words", () => {
  const { set } = light("2026-06-21"), from = at("2026-06-21T12:00");
  assert.equal(clock(until(from, set, (t) => t < at("2026-06-21T14:10"))), "14:10");
  assert.equal(until(from, set, () => true), set);
  assert.deepEqual([0.1, 0.5, 1.2, 5.4].map(hoursSay), ["Hardly any sun", "About ½ h of sun", "About 1 h of sun", "About 5½ h of sun"]);
  const { n, mid } = parts({ rise: 0, set: 3_600_000 });
  assert.deepEqual([n, mid(0), mid(3)], [4, 450_000, 3_150_000]);
});
