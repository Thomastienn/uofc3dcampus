import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cover, FRESH, loadWeather, override, parse, unplowed, WEATHER_KEY, windChill } from "./weather.ts";

// a real Open-Meteo answer for campus, 2026-12-11 (-1.8 °C, 23.8 km/h, 1.47 cm fell the night before; first lasting snow Nov 18)
const fixture = JSON.parse(readFileSync(new URL("./weather.fixture.json", import.meta.url), "utf8"));

test("wind chill: ECCC's -20 °C in 30 km/h is -33; none above 0 °C or under 5 km/h", () => {
  assert.equal(Math.round(windChill(-20, 30)), -33);
  assert.equal(Math.round(windChill(-30, 20)), -43);
  assert.equal(windChill(5, 40), 5);
  assert.equal(windChill(-10, 4), -10);
});

test("parse: feels, falling, last 24 h of snow and the latest depth; keeps the whole answer", () => {
  const w = parse(fixture)!;
  assert.equal(w.temp, -1.8);
  assert.equal(w.wind, 23.8);
  assert.ok(w.feels < -7 && w.feels > -10);
  assert.equal(w.falling, null);
  assert.ok(Math.abs(w.snow24 - 1.47) < 1e-9);
  assert.ok(w.depth! >= 0.0147 && w.depth! < 0.035); // the model says 0 by now, but nothing above 0 °C melted the night's snow
  assert.equal(w.cloud, 1);
  assert.equal(w.icy, true); // the 1.47 cm
  assert.equal(w.lasting, 1794981600e3); // Nov 18: 5 cm, then 4 for days; Oct 23's 2 cm melted the next day
  assert.equal(w.raw, fixture);
  assert.equal(parse({}), null);
  assert.equal(parse({ current: { temperature_2m: "x", wind_speed_10m: 3 } }), null);
});

test("parse: snow on the ground stays in frost, melts with the warmth, and is null when the model gives none", () => {
  const h = fixture.hourly, now = fixture.current.time;
  const at = (temp: number, last: number | null = 0) => parse({ ...fixture, hourly: { ...h, snowfall: h.time.map(() => 0),
    temperature_2m: h.time.map(() => temp), snow_depth: h.time.map((t: number) => (last === null ? null : t <= now - 12 * 3600 ? 0.03 : last)) } })!.depth;
  assert.equal(at(-5), 0.03); // the model dropped it to 0 twelve hours ago
  assert.ok(Math.abs(at(4)! - 0.012) < 0.002); // 12 h at +4 °C: 1.8 cm gone
  assert.equal(at(9), 0); // 12 h at +9 °C: 4 cm would go, so all 3
  assert.equal(at(5, 0.08), 0.08); // never under the model's own depth
  assert.equal(at(-5, null), null);
});

test("parse: snow or rain coming down now", () => {
  const at = (c: object) => parse({ ...fixture, current: { ...fixture.current, ...c } })!.falling;
  assert.equal(at({ snowfall: 0.2 }), "snow");
  assert.equal(at({ showers: 0.4 }), "rain");
});

test("parse: icy after a thaw that froze again or freezing rain, not on dry cold; lasting needs history", () => {
  const h = fixture.hourly, now = fixture.current.time;
  const dry = { ...h, snowfall: h.snowfall.map(() => 0) }; // no new snow: only a thaw can ice it
  const icy = (hourly: object, c: object = {}) => parse({ ...fixture, hourly, current: { ...fixture.current, ...c } })!.icy;
  assert.equal(icy(dry), false); // above 0 yesterday, but on bare dry ground
  const wet = { ...dry, rain: h.time.map((t: number) => (t === now - 12 * 3600 ? 0.5 : 0)), temperature_2m: h.time.map(() => 2) };
  assert.equal(icy(wet, { temperature_2m: -1 }), true); // rain at +2, -1 now
  assert.equal(icy(wet, { temperature_2m: 2 }), false); // still thawing: wet, not ice
  assert.equal(icy(dry, { weather_code: 66 }), true);
  assert.equal(parse({ ...fixture, daily: undefined })!.lasting, null); // a cache from before the history was asked for
});

test("?weather=: feels as given, snow brings snowfall and cover; absent is null", () => {
  assert.equal(override("?dev"), null);
  const w = override("?weather=-30,snow")!;
  assert.deepEqual([w.feels, w.falling, w.snow24, cover(w), w.forced], [-30, "snow", 5, 1, true]);
  assert.deepEqual([override("?weather=12")!.feels, cover(override("?weather=12")!)], [12, 0]);
  assert.equal(override("?weather=rain")!.falling, "rain");
});

test("unplowed: new snow lies on the paving only while it falls, full from 2 cm", () => {
  const w = override("?weather=-10,snow")!;
  assert.equal(unplowed(w), 1);
  assert.equal(unplowed({ ...w, snow24: 0.5 }), 0.25);
  assert.equal(unplowed({ ...w, falling: null }), 0);
  assert.equal(unplowed(null), 0);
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
    assert.equal((await loadWeather(store(1e6), 1e6 + FRESH - 1))!.temp, -1.8);
    assert.equal(calls, 0);
    assert.equal((await loadWeather(store(1e6), 1e6 + FRESH + 1))!.temp, -1.8);
    assert.equal(calls, 1);
    assert.equal(await loadWeather(store(0), 1e9), null);
    assert.equal(await loadWeather({ getItem: () => null, setItem: () => {} }), null);
  } finally {
    globalThis.fetch = real;
  }
  assert.ok(WEATHER_KEY);
});
