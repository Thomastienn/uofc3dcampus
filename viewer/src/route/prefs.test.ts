import assert from "node:assert/strict";
import { test } from "node:test";
import { BEST, farther, harder, minutes, PRESETS, presetOf, readRoute, SLIDER_MAX, stairsWorth, toK, toSlider } from "./prefs.ts";

test("sliders: log scale 0 / 200% / 800% at the ends and middle, Never one step past, round-trips on every step", () => {
  assert.equal(toK(0), 0);
  assert.ok(Math.abs(toK(0.5) - 2) < 1e-12);
  assert.ok(Math.abs(toK(1) - 8) < 1e-12);
  assert.equal(toK(SLIDER_MAX), Infinity);
  for (let i = 0; i <= 21; i++) assert.equal(toK(toSlider(toK(i * 0.05))), toK(i * 0.05)); // 0.05 * i is not exact; snapping makes it so
  assert.equal(toSlider(100), 1); // past 800% but not Never
});

test("presets are found again from slider values, anything else is custom", () => {
  for (const p of PRESETS) assert.equal(presetOf({ outdoor: toK(toSlider(p.prefs.outdoor)), stairs: toK(toSlider(p.prefs.stairs)), rooms: toK(toSlider(p.prefs.rooms)) }), p.id);
  assert.equal(presetOf({ ...BEST, outdoor: toK(0.3) }), "custom");
});

test("labels and alternatives", () => {
  assert.equal(farther(0), "Don't mind");
  assert.equal(farther(toK(0.5)), "Up to 3× farther");
  assert.equal(farther(Infinity), "Never");
  assert.equal(stairsWorth(toK(0.5)), "A floor of stairs counts as 36 m");
  assert.deepEqual(harder(BEST, "outdoor"), { ...BEST, outdoor: toK(1) });
  assert.equal(harder({ ...BEST, stairs: Infinity }, "stairs"), null);
  assert.equal(minutes(400, "normal"), 5);
  assert.equal(minutes(10, "fast"), 1);
});

test("readRoute: saved Never comes back as Infinity, bad or missing values fall back to the defaults", () => {
  const saved = JSON.stringify({ prefs: { outdoor: toK(0.75), stairs: Infinity, rooms: 2 }, pace: "slow" }); // Infinity saves as null
  assert.deepEqual(readRoute(() => saved), { prefs: { outdoor: toK(0.75), stairs: Infinity, rooms: toK(0.5) }, pace: "slow" });
  assert.deepEqual(readRoute(() => null), { prefs: BEST, pace: "normal" });
  assert.deepEqual(readRoute(() => "{bad"), { prefs: BEST, pace: "normal" });
  assert.deepEqual(readRoute(() => '{"prefs":{"outdoor":-1,"stairs":"x"},"pace":"toString"}'), { prefs: BEST, pace: "normal" });
  assert.deepEqual(readRoute(() => { throw new Error("blocked"); }), { prefs: BEST, pace: "normal" });
});
