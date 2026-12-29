import assert from "node:assert/strict";
import { test } from "node:test";
import { autoPilot, bareMap, frameSampler, graphicsOf, lower, plainCity, presetOf, PRESETS, readAuto, readGraphics, readPhone, readQuality, startLevel, tierUrl } from "./quality.ts";

test("the URL wins over the saved setting; junk falls back to very low", () => {
  assert.equal(readQuality("?dev&quality=low", "high"), "low");
  assert.equal(readQuality("?dev", "high"), "high");
  assert.equal(readQuality("", "medium"), "medium");
  assert.equal(readQuality("?quality=best", "nope"), "verylow");
  assert.equal(readQuality("", null), "verylow");
  assert.equal(readQuality("?quality=high", null), "high");
});

test("auto starts phones at very low, the rest where it settled, else at high; steps stop at the ends", () => {
  assert.equal(startLevel("auto", true), "verylow");
  assert.equal(startLevel("auto", false), "high");
  assert.equal(startLevel("low", false), "low");
  assert.equal(startLevel("medium", false), "medium");
  assert.equal(startLevel("auto", true, "low"), "verylow"); // settled there when phones started at medium
  assert.equal(startLevel("auto", false, "low"), "low");
  assert.equal(startLevel("high", true, "low"), "high");
  assert.equal(lower(lower(lower(lower("high")))), "verylow");
});

test("the saved auto level reads back, older saves too; junk gives none", () => {
  assert.equal(readAuto("low"), "low");
  assert.equal(readAuto("low,medium"), "low");
  assert.equal(readAuto(null), undefined);
  assert.equal(readAuto("best,x"), undefined);
});

test("auto steps down after slow medians in a row and never up", () => {
  const p = autoPilot();
  assert.equal(p(30, "high"), null); // one slow stretch (a route, a load) is not enough
  assert.equal(p(16, "high"), null);
  assert.equal(p(30, "high"), null);
  assert.equal(p(30, "high"), "medium");
  for (let i = 0; i < 10; i++) assert.equal(p(10, "medium"), null); // fast does not step up
  assert.equal(p(30, "low"), null);
  assert.equal(p(30, "low"), "verylow");
  assert.equal(p(30, "verylow"), null);
  assert.equal(p(30, "verylow"), null); // the bottom
});

test("the sampler gives the median of each 60 frames, then starts again", () => {
  const add = frameSampler();
  for (let i = 0; i < 59; i++) assert.equal(add(i < 50 ? 16 : 500), null); // a few load hitches do not move the median
  assert.equal(add(16), 16);
  for (let i = 0; i < 59; i++) add(40);
  assert.equal(add(40), 40);
});

test("each level loads its tier; a tier the model lacks falls back to the high one", () => {
  const tiers = new Set(["/models/AB/AB_md.glb", "/models/AB/AB_lo.glb", "/models/CH/CH_md.glb"]);
  assert.equal(tierUrl("/models/AB/AB.glb", "high", tiers), "/models/AB/AB.glb");
  assert.equal(tierUrl("/models/AB/AB.glb", "medium", tiers), "/models/AB/AB_md.glb");
  assert.equal(tierUrl("/models/AB/AB.glb", "low", tiers), "/models/AB/AB_lo.glb");
  assert.equal(tierUrl("/models/AB/AB.glb", "verylow", tiers), "/models/AB/AB_lo.glb");
  assert.equal(tierUrl("/models/CH/CH.glb", "low", tiers), "/models/CH/CH.glb");
  assert.equal(tierUrl("/models/SS/SS.glb", "medium", tiers), "/models/SS/SS.glb");
});

test("?phone=1 and ?phone=0 force the phone path; else none", () => {
  assert.equal(readPhone("?quality=low&phone=1"), true);
  assert.equal(readPhone("?phone=0"), false);
  assert.equal(readPhone("?phone"), null);
  assert.equal(readPhone(""), null);
});

test("settings matching a preset are that preset, any change makes them custom; custom has no start preset", () => {
  assert.equal(presetOf({ ...PRESETS.medium }), "medium");
  assert.equal(presetOf({ ...PRESETS.medium, trees: 1 }), null);
  assert.equal(presetOf({ ...PRESETS.high, smooth: false, satellite: "standard" }), null);
  assert.equal(startLevel("custom", false), null);
  assert.equal(readQuality("", "custom"), "custom");
});

test("ultra is high plus the photo city; auto cannot start there", () => {
  assert.equal(readQuality("?quality=ultra", "low"), "ultra");
  assert.equal(startLevel("ultra", false, "low"), "high");
  const g = graphicsOf("ultra", "high", null);
  assert.deepEqual(g, { ...PRESETS.high, ultra: true });
  assert.equal(presetOf(g), "ultra");
  assert.equal(presetOf({ ...g, ultra: false }), "high");
  assert.equal(presetOf({ ...g, trees: 0 }), null);
  assert.equal(readAuto("ultra"), undefined);
  assert.equal(graphicsOf("low", "low", null), PRESETS.low);
  assert.deepEqual(graphicsOf("custom", null, '{"trees":0}'), { ...PRESETS.high, trees: 0 });
  assert.deepEqual(graphicsOf("custom", null, JSON.stringify({ ...g, trees: 0 })), { ...g, trees: 0 }, "Ultra with a setting changed stays Ultra after a reload");
});

test("saved custom settings read back over high's; junk and wrong types fall back to high's", () => {
  assert.deepEqual(readGraphics(JSON.stringify({ ...PRESETS.low, trees: 1 })), { ...PRESETS.low, trees: 1 });
  assert.deepEqual(readGraphics(JSON.stringify({ trees: "all", motion: false })), { ...PRESETS.high, motion: false });
  assert.deepEqual(readGraphics("{nope"), PRESETS.high);
  assert.deepEqual(readGraphics(null), PRESETS.high);
});

test("custom settings saved when Scenery stood for the sky and textures too keep the look they had", () => {
  const { sky, textures, shadows, ...old } = PRESETS.verylow;
  assert.deepEqual(readGraphics(JSON.stringify(old)), PRESETS.verylow);
  assert.deepEqual(readGraphics(JSON.stringify({ ...old, scenery: true })), { ...PRESETS.verylow, scenery: true, sky: true, textures: true });
  assert.deepEqual(readGraphics(JSON.stringify({ ...PRESETS.verylow, scenery: true })), { ...PRESETS.verylow, scenery: true });
});

test("the plain city stands while no building needs its model; the bare map has no sky or scenery either", () => {
  const on = (o: Partial<typeof PRESETS.low>) => [plainCity({ ...PRESETS.verylow, ...o }), bareMap({ ...PRESETS.verylow, ...o })];
  assert.deepEqual(on({}), [true, true]);
  assert.deepEqual(on({ sky: true }), [true, false]);
  assert.deepEqual(on({ scenery: true }), [true, false]);
  assert.deepEqual(on({ textures: true }), [false, false]);
});
