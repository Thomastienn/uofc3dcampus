import assert from "node:assert/strict";
import { test } from "node:test";
import { OUTSIDE_MIN, type Prefs } from "./nav.ts";
import { BEST, defaultPrefs, fastestOutdoor, harder, ICY, icy, insideSay, minutes, PRESETS, presetOf, presetPrefs, readRoute, roomsSay, savedMode, SLIDER_MAX, SLIP, SLIDER_MIN, stairsSay, toK, toSlider, weatherLean, weatherSay } from "./prefs.ts";

test("sliders: log scale 0 / 200% / 800% at the ends and middle, Never one step past, round-trips on every step", () => {
  assert.equal(toK(0), 0);
  assert.ok(Math.abs(toK(0.5) - 2) < 1e-12);
  assert.ok(Math.abs(toK(1) - 8) < 1e-12);
  assert.equal(toK(SLIDER_MAX), Infinity);
  for (let i = 0; i <= 21; i++) assert.equal(toK(toSlider(toK(i * 0.05))), toK(i * 0.05)); // 0.05 * i is not exact; snapping makes it so
  assert.equal(toSlider(100), 1); // past 800% but not Never
  for (let i = -21; i < 0; i++) assert.equal(toK(toSlider(toK(i * 0.05))), toK(i * 0.05));
  assert.equal(toSlider(-0.99), SLIDER_MIN);
  assert.ok(Math.abs(toK(-1) - (OUTSIDE_MIN - 1)) < 1e-12);
});

test("presets are found again from slider values, anything else is custom", () => {
  for (const p of PRESETS) {
    const mode = p.id === "fast" ? "fastest" : "hand"; // Fastest has Best's prefs: its mode tells them apart
    const slid = Object.fromEntries(Object.entries(p.prefs).map(([key, k]) => [key, toK(toSlider(k))])) as unknown as Prefs;
    assert.equal(presetOf(slid, mode), p.id);
  }
  assert.equal(presetOf({ ...BEST, outdoor: toK(0.3) }), "custom");
  assert.equal(presetOf({ ...BEST, crossings: toK(0.3) }, "weather"), "custom");
});

test("labels and alternatives", () => {
  assert.equal(insideSay(0), "No preference");
  assert.equal(insideSay(toK(0.5)), "Inside, up to 3× longer");
  assert.equal(insideSay(toK(SLIDER_MIN)), "Outside, up to 9× longer");
  assert.equal(insideSay(toK(-0.5)), "Outside, up to 3× longer");
  assert.equal(insideSay(Infinity), "Never outside");
  assert.equal(roomsSay(Infinity), "Only if no other way");
  assert.equal(roomsSay(0), "When shorter");
  assert.equal(roomsSay(toK(0.5)), "Corridors, up to 3× longer");
  assert.equal(stairsSay(Infinity), "No stairs");
  assert.equal(stairsSay(0), "Whichever is quicker");
  assert.equal(stairsSay(toK(0.5)), "Stairs to save 63 m a floor");
  assert.deepEqual(harder(BEST, "outdoor"), { ...BEST, outdoor: toK(1) });
  assert.equal(harder({ ...BEST, stairs: Infinity }, "stairs"), null);
  assert.equal(minutes(400, "normal"), 5);
  assert.equal(minutes(10, "fast"), 1);
  assert.equal(minutes(400, "normal", 60), 6); // a minute on stairs and elevators on top
});

test("readRoute: saved Never comes back as Infinity, bad or missing values fall back to the defaults", () => {
  const saved = JSON.stringify({ prefs: { outdoor: toK(0.75), stairs: Infinity, rooms: 2 }, pace: "slow" }); // Infinity saves as null
  assert.deepEqual(readRoute(() => saved), { prefs: { ...BEST, outdoor: toK(0.75), stairs: Infinity, rooms: toK(0.5) }, pace: "slow" }); // saved before there were fine tunes
  const tuned: Prefs = { ...BEST, elevators: Infinity, unproven: toK(-0.5), roads: toK(0.5) };
  assert.deepEqual(readRoute(() => JSON.stringify({ prefs: tuned })).prefs, tuned);
  assert.deepEqual(readRoute(() => '{"prefs":{"stairs":2,"elevators":2}}').prefs, { ...BEST, stairs: toK(0.5) }); // from when each had its slider
  assert.deepEqual(readRoute(() => null), { prefs: BEST, pace: "normal" });
  assert.deepEqual(readRoute(() => "{bad"), { prefs: BEST, pace: "normal" });
  assert.deepEqual(readRoute(() => '{"prefs":{"outdoor":-1,"stairs":"x"},"pace":"toString"}'), { prefs: BEST, pace: "normal" });
  assert.deepEqual(readRoute(() => '{"prefs":{"outdoor":-0.3,"stairs":-0.3}}').prefs, { ...BEST, outdoor: toK(toSlider(-0.3)) }); // stairs never goes negative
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
  assert.equal(weatherSay({ feels: 15, falling: null, icy: false }), "");
  assert.equal(weatherSay({ feels: -31.4, falling: null, icy: false }), "Feels like -31°: stays inside up to 3.3× longer"); // 0.57 snapped to 0.55
  assert.equal(weatherSay({ feels: 2, falling: "snow", icy: true }), "Feels like 2°, snow falling: stays inside up to 1.4× longer · Avoids icy outdoor steps");
  assert.equal(weatherSay({ feels: -31.4, falling: null, icy: true }, "hand"), "Avoids icy outdoor steps");
  assert.equal(weatherSay({ feels: -31.4, falling: null, icy: true }, "fastest"), "Icy paths: walking outside counted 1.2× slower");
  assert.equal(weatherSay({ feels: -31.4, falling: null, icy: false }, "fastest"), ""); // Fastest ignores the cold
  assert.deepEqual([icy(null), icy({ icy: false }), icy({ icy: true })], [1, 1, ICY]);
  assert.deepEqual([fastestOutdoor(null), fastestOutdoor({ icy: true })], [0, SLIP]);
  assert.equal(ICY, 3);
});

test("savedMode: a saved outdoor pick is the user's, fastest: true is Fastest, else the weather", () => {
  assert.equal(savedMode(JSON.stringify({ prefs: { outdoor: 2, stairs: 0 }, pace: "fast" })), "hand");
  assert.equal(savedMode(JSON.stringify({ prefs: { stairs: 0 }, pace: "fast" })), "weather");
  assert.equal(savedMode(JSON.stringify({ prefs: { outdoor: Infinity } })), "hand"); // Never saves as null
  assert.equal(savedMode(JSON.stringify({ prefs: { stairs: 0 }, fastest: true })), "fastest"); // survives a reload, mild day or not
  assert.deepEqual([savedMode(null), savedMode("{bad"), savedMode("null")], ["weather", "weather", "weather"]);
});

test("presets and the outdoor mode: weather's outdoor not compared; Best gives it back to the weather, Fastest to time", () => {
  const cold = { ...BEST, outdoor: toK(0.25), stairs: Infinity }; // the weather's lean, Accessible picked
  assert.equal(presetOf(cold), "custom");
  assert.equal(presetOf(cold, "weather"), "stepfree");
  assert.deepEqual(presetPrefs("easy", cold, "weather"), { prefs: { ...BEST, stairs: toK(0.75), outdoor: toK(0.25) }, mode: "weather" });
  assert.deepEqual(presetPrefs("warm", cold, "weather"), { prefs: PRESETS[2].prefs, mode: "hand" });
  assert.equal(presetPrefs("easy", cold, "hand").mode, "hand");
  assert.equal(presetPrefs("best", cold, "hand").mode, "weather"); // a way back from the slider without clearing storage
  // Fastest on a mild day has Best's prefs; its mode keeps it Fastest, and Best after it brings the weather back
  const fast = presetPrefs("fast", BEST, "weather");
  assert.equal(fast.mode, "fastest");
  assert.deepEqual([presetOf(fast.prefs, fast.mode), presetOf(fast.prefs, "weather")], ["fast", "best"]);
  assert.equal(presetPrefs("best", fast.prefs, "fastest").mode, "weather");
  assert.equal(presetPrefs("stepfree", fast.prefs, "fastest").mode, "weather");
});
