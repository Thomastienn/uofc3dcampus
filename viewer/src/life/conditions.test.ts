import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PRESETS } from "../quality.ts";
import { fallAmount, fallCount, sayWeather } from "./conditions.ts";
import { override, parse } from "./weather.ts";

const fixture = JSON.parse(readFileSync(new URL("./weather.fixture.json", import.meta.url), "utf8"));
const now = (current: Record<string, number>) => parse({ ...fixture, current: { ...fixture.current, ...current } })!;

test("sayWeather: temperature and the WMO code, by day or night; ?weather= by what falls", () => {
  assert.equal(sayWeather(parse(fixture)), "−2° · Cloudy");
  assert.equal(sayWeather(now({ weather_code: 0, is_day: 1, temperature_2m: 12.4 })), "12° · Sunny");
  assert.equal(sayWeather(now({ weather_code: 1, is_day: 0 })), "−2° · Clear");
  assert.equal(sayWeather(now({ weather_code: 73 })), "−2° · Snow");
  assert.equal(sayWeather(now({ weather_code: 81 })), "−2° · Showers");
  assert.equal(sayWeather(override("?weather=-5,snow")), "−5° · Snow");
  assert.equal(sayWeather(override("?weather=10,rain")), "10° · Rain");
  assert.equal(sayWeather(override("?weather=20")), "20° · Clear");
  assert.equal(sayWeather(null), "");
});

test("fallAmount: none when dry, light snow light, heavy full; the 15-minute sums count per hour", () => {
  assert.equal(fallAmount(parse(fixture)), 0);
  assert.equal(fallAmount(override("?weather=-5,snow")), 0.5);
  const light = fallAmount(now({ snowfall: 0.05 })), heavy = fallAmount(now({ snowfall: 1.5 }));
  assert.ok(light > 0.1 && light < 0.3, `${light}`); // 0.2 cm/h
  assert.equal(heavy, 1);
  assert.equal(fallAmount(now({ rain: 0.6, showers: 0 })), Math.sqrt(0.24)); // 2.4 mm/h
});

test("fallCount: high all, medium half, none on low (still) or very low", () => {
  assert.equal(fallCount(PRESETS.high, 0.5, 1000), 500);
  assert.equal(fallCount(PRESETS.medium, 0.5, 1000), 250);
  assert.equal(fallCount(PRESETS.low, 1, 1000), 0);
  assert.equal(fallCount(PRESETS.verylow, 1, 1000), 0);
});
