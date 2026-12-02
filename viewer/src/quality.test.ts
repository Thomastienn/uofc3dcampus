import assert from "node:assert/strict";
import { test } from "node:test";
import { frameSampler, lower, readQuality, startLevel } from "./quality.ts";

test("the URL wins over the saved setting; junk falls back to auto", () => {
  assert.equal(readQuality("?dev&quality=low", "high"), "low");
  assert.equal(readQuality("?dev", "high"), "high");
  assert.equal(readQuality("?quality=ultra", "nope"), "auto");
  assert.equal(readQuality("", null), "auto");
});

test("auto starts phones at medium and the rest at high; steps stop at low", () => {
  assert.equal(startLevel("auto", true), "medium");
  assert.equal(startLevel("auto", false), "high");
  assert.equal(startLevel("low", false), "low");
  assert.equal(lower(lower(lower("high"))), "low");
});

test("the sampler gives the median of each 60 frames, then starts again", () => {
  const add = frameSampler();
  for (let i = 0; i < 59; i++) assert.equal(add(i < 50 ? 16 : 500), null); // a few load hitches do not move the median
  assert.equal(add(16), 16);
  for (let i = 0; i < 59; i++) add(40);
  assert.equal(add(40), 40);
});
