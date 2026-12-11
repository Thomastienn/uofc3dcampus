import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cover, FRESH, loadWeather, override, parse, WEATHER_KEY, windChill } from "./weather.ts";

// a real Open-Meteo answer for campus, 2026-12-11 (-1.7 °C, 27 km/h, 1.47 cm fell the night before)
const fixture = JSON.parse(readFileSync(new URL("./weather.fixture.json", import.meta.url), "utf8"));

test("wind chill: ECCC's -20 °C in 30 km/h is -33; none above 0 °C or under 5 km/h", () => {
  assert.equal(Math.round(windChill(-20, 30)), -33);
  assert.equal(Math.round(windChill(-30, 20)), -43);
  assert.equal(windChill(5, 40), 5);
  assert.equal(windChill(-10, 4), -10);
});

test("parse: feels, falling, last 24 h of snow and the latest depth; keeps the whole answer", () => {
  const w = parse(fixture)!;
  assert.equal(w.temp, -1.7);
  assert.equal(w.wind, 27);
  assert.ok(w.feels < -8 && w.feels > -10);
  assert.equal(w.falling, null);
  assert.ok(Math.abs(w.snow24 - 1.47) < 1e-9);
  assert.equal(w.depth, 0); // 1 cm the hours before, melted by now
  assert.equal(w.cloud, 0.91);
  assert.equal(w.raw, fixture);
  assert.equal(parse({}), null);
  assert.equal(parse({ current: { temperature_2m: "x", wind_speed_10m: 3 } }), null);
});

test("parse: snow or rain coming down now", () => {
  const at = (c: object) => parse({ ...fixture, current: { ...fixture.current, ...c } })!.falling;
  assert.equal(at({ snowfall: 0.2 }), "snow");
  assert.equal(at({ showers: 0.4 }), "rain");
});

test("?weather=: feels as given, snow brings snowfall and cover; absent is null", () => {
  assert.equal(override("?dev"), null);
  const w = override("?weather=-30,snow")!;
  assert.deepEqual([w.feels, w.falling, w.snow24, cover(w), w.forced], [-30, "snow", 5, 1, true]);
  assert.deepEqual([override("?weather=12")!.feels, cover(override("?weather=12")!)], [12, 0]);
  assert.equal(override("?weather=rain")!.falling, "rain");
});

test("cover: half near 1 cm, full from 5 cm, null without a depth", () => {
  const w = parse(fixture)!;
  assert.ok(Math.abs(cover({ ...w, depth: 0.01 })! - 0.45) < 0.01);
  assert.equal(cover({ ...w, depth: 0.08 }), 1);
  assert.equal(cover({ ...w, depth: null }), null);
});

test("loadWeather: a fresh cache is used without a fetch; a failed fetch falls back on a stale one, then null", async () => {
  const store = (at: number) => ({ getItem: () => JSON.stringify({ at, json: fixture }), setItem: () => {} });
  const real = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => (calls++, new Response("nope", { status: 500 }));
  try {
    assert.equal((await loadWeather(store(1e6), 1e6 + FRESH - 1))!.temp, -1.7);
    assert.equal(calls, 0);
    assert.equal((await loadWeather(store(1e6), 1e6 + FRESH + 1))!.temp, -1.7);
    assert.equal(calls, 1);
    assert.equal(await loadWeather(store(0), 1e9), null);
    assert.equal(await loadWeather({ getItem: () => null, setItem: () => {} }), null);
  } finally {
    globalThis.fetch = real;
  }
  assert.ok(WEATHER_KEY);
});
