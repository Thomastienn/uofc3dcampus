import assert from "node:assert/strict";
import { test } from "node:test";
import { OUTSIDE_MIN } from "./nav.ts";
import { BEST, defaultPrefs, harder, ICY, icy, insideSay, minutes, outdoorSaved, PRESETS, presetOf, presetPrefs, readRoute, roomsSay, SLIDER_MAX, SLIDER_MIN, stairsSay, toK, toSlider, weatherLean, weatherSay } from "./prefs.ts";

test("sliders: log scale 0 / 200% / 800% at the ends and middle, Never one step past, round-trips on every step", () => {
  assert.equal(toK(0), 0);
  assert.ok(Math.abs(toK(0.5) - 2) < 1e-12);
  assert.ok(Math.abs(toK(1) - 8) < 1e-12);
  assert.equal(toK(SLIDER_MAX), Infinity);
  for (let i = 0; i <= 21; i++) assert.equal(toK(toSlider(toK(i * 0.05))), toK(i * 0.05)); // 0.05 * i is not exact; snapping makes it so
  assert.equal(toSlider(100), 1); // past 800% but not Never
  for (let i = -20; i < 0; i++) assert.equal(toK(toSlider(toK(i * 0.05))), toK(i * 0.05));
  assert.equal(toSlider(-0.99), SLIDER_MIN);
  assert.ok(toK(SLIDER_MIN) >= OUTSIDE_MIN - 1 - 1e-12); // never below the landmarks' pricing
});

test("presets are found again from slider values, anything else is custom", () => {
  for (const p of PRESETS) assert.equal(presetOf({ outdoor: toK(toSlider(p.prefs.outdoor)), stairs: toK(toSlider(p.prefs.stairs)), rooms: toK(toSlider(p.prefs.rooms)) }), p.id);
  assert.equal(presetOf({ ...BEST, outdoor: toK(0.3) }), "custom");
});

test("labels and alternatives", () => {
  assert.equal(insideSay(0), "No preference: shortest way, inside or out");
  assert.equal(insideSay(toK(0.5)), "Stays inside, even when that's up to 3× longer");
  assert.equal(insideSay(toK(SLIDER_MIN)), "Goes outside, even when that's up to 9× longer");
  assert.equal(insideSay(toK(-0.5)), "Goes outside, even when that's up to 3× longer");
  assert.equal(insideSay(Infinity), "Never goes outside");
  assert.equal(roomsSay(Infinity), "Through rooms only when there's no other way");
  assert.equal(stairsSay(toK(0.5)), "Takes stairs only if they save 63 m of walking a floor");
  assert.deepEqual(harder(BEST, "outdoor"), { ...BEST, outdoor: toK(1) });
  assert.equal(harder({ ...BEST, stairs: Infinity }, "stairs"), null);
  assert.equal(minutes(400, "normal"), 5);
  assert.equal(minutes(10, "fast"), 1);
  assert.equal(minutes(400, "normal", 60), 6); // a minute on stairs and elevators on top
});

test("readRoute: saved Never comes back as Infinity, bad or missing values fall back to the defaults", () => {
  const saved = JSON.stringify({ prefs: { outdoor: toK(0.75), stairs: Infinity, rooms: 2 }, pace: "slow" }); // Infinity saves as null
  assert.deepEqual(readRoute(() => saved), { prefs: { outdoor: toK(0.75), stairs: Infinity, rooms: toK(0.5) }, pace: "slow" });
  assert.deepEqual(readRoute(() => null), { prefs: BEST, pace: "normal" });
  assert.deepEqual(readRoute(() => "{bad"), { prefs: BEST, pace: "normal" });
  assert.deepEqual(readRoute(() => '{"prefs":{"outdoor":-1,"stairs":"x"},"pace":"toString"}'), { prefs: BEST, pace: "normal" });
  assert.deepEqual(readRoute(() => '{"prefs":{"outdoor":-0.3,"stairs":-0.3}}').prefs, { ...BEST, outdoor: toK(toSlider(-0.3)) }); // only outdoor goes negative
  const warm = defaultPrefs(true);
  assert.deepEqual(readRoute(() => null, warm), { prefs: warm, pace: "normal" });
  assert.equal(presetOf(warm), "warm");
  assert.equal(defaultPrefs(false), BEST);
  assert.deepEqual(readRoute(() => { throw new Error("blocked"); }), { prefs: BEST, pace: "normal" });
});

test("weather lean: Best down to 0 °C and up to 27 °C, then ECCC's wind chill bands, a little for heat and for rain or snow", () => {
  const lean = (feels: number, falling: string | null = null) => weatherLean({ feels, falling });
  assert.deepEqual([5, 0, -10, -28, -40, -48, -60].map((f) => lean(f)), [0, 0, 0.25, 0.5, 0.75, 1, 1]);
  assert.equal(lean(-19), 0.375);
  assert.deepEqual([20, 27, 30, 35, 40].map((f) => lean(f)), [0, 0, 0.25, 0.5, 0.5]);
  assert.equal(lean(5, "rain"), 0.15);
  assert.equal(lean(-48, "snow"), 1); // never past Inside, so never Never
  assert.equal(toK(lean(-40)), PRESETS.find((p) => p.id === "warm")!.prefs.outdoor); // very high risk: the Indoors preset
});

test("weatherSay and icy: says what the weather did, nothing on a mild dry day", () => {
  assert.equal(weatherSay({ feels: 15, falling: null, snow24: 0 }), "");
  assert.equal(weatherSay({ feels: -31.4, falling: null, snow24: 0 }), "Feels like -31°: stays inside up to 3.3× longer"); // 0.57 snapped to 0.55
  assert.equal(weatherSay({ feels: 2, falling: "snow", snow24: 2 }), "Feels like 2°, snow falling: stays inside up to 1.4× longer · outdoor steps priced as icy");
  assert.deepEqual([icy(0.9), icy(1)], [1, ICY]);
  assert.equal(ICY, 3);
});

test("outdoorSaved: only a saved outdoor pick counts as set by hand", () => {
  assert.equal(outdoorSaved(JSON.stringify({ prefs: { outdoor: 2, stairs: 0 }, pace: "fast" })), true);
  assert.equal(outdoorSaved(JSON.stringify({ prefs: { stairs: 0 }, pace: "fast" })), false);
  assert.equal(outdoorSaved(JSON.stringify({ prefs: { outdoor: Infinity } })), true); // Never saves as null
  assert.deepEqual([outdoorSaved(null), outdoorSaved("{bad"), outdoorSaved("null")], [false, false, false]);
});

test("presets while outdoor is auto: compared and applied without outdoor, except Indoors", () => {
  const cold = { ...BEST, outdoor: toK(0.25), stairs: Infinity }; // the weather's lean, Accessible picked
  assert.equal(presetOf(cold), "custom");
  assert.equal(presetOf(cold, true), "stepfree");
  assert.deepEqual(presetPrefs("easy", cold, true), { ...BEST, stairs: toK(0.75), outdoor: toK(0.25) });
  assert.equal(presetPrefs("warm", cold, true).outdoor, toK(0.75));
  assert.equal(presetPrefs("best", cold, false), BEST);
});
