import assert from "node:assert/strict";
import { test } from "node:test";
import { OUTSIDE_MIN } from "./nav.ts";
import { BEST, defaultPrefs, harder, insideSay, minutes, PRESETS, presetOf, readRoute, roomsSay, SLIDER_MAX, SLIDER_MIN, stairsSay, toK, toSlider } from "./prefs.ts";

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
