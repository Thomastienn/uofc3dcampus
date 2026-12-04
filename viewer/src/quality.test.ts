import assert from "node:assert/strict";
import { test } from "node:test";
import { autoPilot, frameSampler, higher, lower, readAuto, readQuality, startLevel, tierUrl } from "./quality.ts";

test("the URL wins over the saved setting; junk falls back to auto", () => {
  assert.equal(readQuality("?dev&quality=low", "high"), "low");
  assert.equal(readQuality("?dev", "high"), "high");
  assert.equal(readQuality("", "medium"), "medium");
  assert.equal(readQuality("?quality=ultra", "nope"), "auto");
  assert.equal(readQuality("", null), "auto");
  assert.equal(readQuality("?quality=verylow", null), "verylow");
});

test("auto starts where it settled, else phones at medium and the rest at high; steps stop at the ends", () => {
  assert.equal(startLevel("auto", true), "medium");
  assert.equal(startLevel("auto", false), "high");
  assert.equal(startLevel("low", false), "low");
  assert.equal(startLevel("medium", false), "medium");
  assert.equal(startLevel("auto", true, "low"), "low");
  assert.equal(startLevel("high", true, "low"), "high");
  assert.equal(lower(lower(lower(lower("high")))), "verylow");
  assert.equal(higher(higher(higher(higher("verylow")))), "high");
});

test("the saved auto state reads back; junk gives no level and no cap", () => {
  assert.deepEqual(readAuto("low,medium"), { level: "low", cap: "medium" });
  assert.deepEqual(readAuto(null), { level: undefined, cap: "high" });
  assert.deepEqual(readAuto("ultra,x"), { level: undefined, cap: "high" });
});

test("auto steps down after slow medians in a row, up after more fast ones, never back to a level it left", () => {
  const p = autoPilot("high");
  assert.equal(p.next(30, "high"), null); // one slow stretch (a route, a load) is not enough
  assert.equal(p.next(16, "high"), null);
  assert.equal(p.next(30, "high"), null);
  assert.equal(p.next(30, "high"), "medium");
  assert.equal(p.cap(), "medium");
  for (let i = 0; i < 10; i++) assert.equal(p.next(10, "medium"), null); // fast, but high was too slow
  assert.equal(p.next(30, "low"), null);
  assert.equal(p.next(30, "low"), "verylow");
  for (let i = 0; i < 10; i++) assert.equal(p.next(10, "verylow"), null); // low was too slow too
  assert.equal(p.next(30, "verylow"), null);
  assert.equal(p.next(30, "verylow"), null); // the bottom
  const q = autoPilot("high");
  for (let i = 0; i < 4; i++) assert.equal(q.next(16, "medium"), null);
  assert.equal(q.next(16, "medium"), "high");
  assert.equal(q.next(16, "high"), null); // the top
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
