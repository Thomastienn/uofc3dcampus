import assert from "node:assert/strict";
import { test } from "node:test";
import { override, parse } from "../../weather.ts";
import { wetness } from "./wet.ts";

const HOUR = 3600, NOW = 1_780_000_000;
/** The weather with `rain` mm in each of the last hours, oldest first, now dry at `temp`; left: s till the last of them is out. */
const after = (rain: number[], temp: number, left = 0) => parse({ current: { time: NOW, interval: 900, temperature_2m: temp, wind_speed_10m: 0, rain: 0, showers: 0, snowfall: 0 },
  hourly: { time: rain.map((_, i) => NOW + left - (rain.length - 1 - i) * HOUR), rain, temperature_2m: rain.map(() => temp) } });

test("wet ground: soaked while it rains, dry without rain or weather", () => {
  assert.equal(wetness(override("?weather=12,rain")), 1);
  assert.equal(wetness(override("?weather=12")), 0);
  assert.equal(wetness(override("?weather=-5,snow")), 0);
  assert.equal(wetness(null), 0);
});

test("wet ground: it dries in the hours after the rain, sooner when warm, and never glistens in frost", () => {
  const at = (hours: number, t: number) => wetness(after([0, 5, ...Array(hours).fill(0)], t));
  assert.equal(at(0, 12), 1);
  assert.ok(at(1, 12) < 1 && at(1, 12) > 0.3);
  assert.ok(at(1, 25) < at(1, 5));
  assert.equal(at(8, 12), 0);
  assert.equal(at(1, -2), 0);
});

test("wet ground: a shower that ended within the running hour still shows; rain of a later hour does not", () => {
  assert.equal(wetness(after([0, 5], 12, 900)), 1);
  assert.equal(wetness(after([0, 5], 12, HOUR)), 0);
});
