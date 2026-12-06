import assert from "node:assert/strict";
import { test } from "node:test";
import { bsd, ducksOut, harvest, leafPiles } from "./clock.ts";

test("Bermuda Shorts Day: only the second Friday of April", () => {
  assert.ok(bsd(new Date(2026, 3, 10))); // Fri Apr 10 2026
  assert.ok(bsd(new Date(2027, 3, 9))); // Fri Apr 9 2027
  assert.ok(!bsd(new Date(2026, 3, 3))); // first Friday
  assert.ok(!bsd(new Date(2026, 3, 17))); // third Friday
  assert.ok(!bsd(new Date(2026, 3, 9))); // Thursday
  assert.ok(!bsd(new Date(2026, 4, 8))); // Friday May 8
});

test("snow ducks: out in deep winter, gone in summer and at the snow's thin ends", () => {
  assert.ok(ducksOut(new Date(2026, 0, 25)));
  assert.ok(ducksOut(new Date(2026, 11, 5)));
  assert.ok(!ducksOut(new Date(2026, 6, 15))); // what the Seasons switch off pins
  assert.ok(!ducksOut(new Date(2026, 3, 10)));
});

test("harvest decor: late September through October", () => {
  assert.ok(!harvest(new Date(2026, 8, 10)));
  assert.ok(harvest(new Date(2026, 8, 25)));
  assert.ok(harvest(new Date(2026, 9, 31)));
  assert.ok(!harvest(new Date(2026, 10, 1)));
});

test("leaf piles: after the leaves come down, before the snow; never in spring", () => {
  assert.ok(!leafPiles(new Date(2026, 8, 20)));
  assert.ok(leafPiles(new Date(2026, 9, 15)));
  assert.ok(leafPiles(new Date(2026, 10, 10)));
  assert.ok(!leafPiles(new Date(2026, 11, 5)));
  assert.ok(!leafPiles(new Date(2026, 4, 1)));
});
