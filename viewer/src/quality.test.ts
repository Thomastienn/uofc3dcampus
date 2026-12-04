import assert from "node:assert/strict";
import { test } from "node:test";
import { frameSampler, lower, readQuality, startLevel, tierUrl } from "./quality.ts";

test("the URL wins over the saved setting; junk falls back to auto", () => {
  assert.equal(readQuality("?dev&quality=low", "high"), "low");
  assert.equal(readQuality("?dev", "high"), "high");
  assert.equal(readQuality("", "medium"), "medium");
  assert.equal(readQuality("?quality=ultra", "nope"), "auto");
  assert.equal(readQuality("", null), "auto");
});

test("auto starts phones at medium and the rest at high; steps stop at low", () => {
  assert.equal(startLevel("auto", true), "medium");
  assert.equal(startLevel("auto", false), "high");
  assert.equal(startLevel("low", false), "low");
  assert.equal(startLevel("medium", false), "medium");
  assert.equal(lower(lower(lower("high"))), "low");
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
  assert.equal(tierUrl("/models/CH/CH.glb", "low", tiers), "/models/CH/CH.glb");
  assert.equal(tierUrl("/models/SS/SS.glb", "medium", tiers), "/models/SS/SS.glb");
});
