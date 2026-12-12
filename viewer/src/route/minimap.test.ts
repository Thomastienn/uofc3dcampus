import assert from "node:assert/strict";
import { test } from "node:test";
import { aheadHere, pullIn } from "./minimap.ts";

test("pullIn keeps a point on the card and pulls one off it to the edge along its direction", () => {
  assert.deepEqual(pullIn(30, -40, 80), [30, -40]);
  assert.deepEqual(pullIn(200, -100, 80), [80, -40]);
  assert.deepEqual(pullIn(0, 0, 80), [0, 0]);
});

test("aheadHere: the route ahead is solid, except on another floor of the walker's building", () => {
  const building = (f: string) => (f === "outdoor" ? undefined : f.split("/")[0]);
  const floors = ["MS/2", "MS/2", "MS/1", "MS/1", "outdoor", "ST/1"];
  assert.deepEqual(aheadHere(floors, 0, building), [true, false, false, false, true]);
  assert.deepEqual(aheadHere(floors, 3, building), [false, false, false, true, true]);
  assert.deepEqual(aheadHere(floors, 4, building), [false, false, false, false, true]);
});
