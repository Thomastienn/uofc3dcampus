import assert from "node:assert/strict";
import { test } from "node:test";
import { nearestOnRoute, snapFix } from "./follow.ts";
import { track } from "./walk.ts";

// east 100 m on floor A/1, up a 4 m stair, then back west 100 m on A/2 right above the first leg
const t = track([[0, 0, 0], [100, 0, 0], [100, 4, 0], [0, 4, 0]]);
const floors = ["A/1", "A/1", "A/2", "A/2"];
const fix = (x: number, z: number, accuracy = 10) => ({ x, z, accuracy });

test("nearestOnRoute: projects onto segments, limited by distance along and by floor", () => {
  assert.deepEqual(nearestOnRoute(t, floors, 30, 5, -Infinity, Infinity, "A/1"), { s: 30, d: 5 });
  assert.deepEqual(nearestOnRoute(t, floors, 30, 5, -Infinity, Infinity, "A/2"), { s: 174, d: 5 });
  assert.equal(nearestOnRoute(t, floors, 30, 5, 0, 50, "A/2"), null);
});

test("snapFix: near the last spot first, whole route as fallback, off only for good fixes", () => {
  assert.equal(snapFix(t, floors, fix(30, 5), null, null), 30); // first fix: whole route, the first leg wins the tie
  assert.equal(snapFix(t, floors, fix(90, 5), 174, null), 114); // near s=174 the upper leg wins
  assert.equal(snapFix(t, floors, fix(30, 5), 30, "A/2"), 174); // tracked floor: the upper leg only
  assert.equal(snapFix(t, floors, fix(30, 40, 20), 30, null), "off");
  assert.equal(snapFix(t, floors, fix(30, 40, 30), 30, null), null); // 30 m off with a 30 m fix: cannot tell
  assert.equal(snapFix(t, floors, fix(30, 5, 80), 30, null), null);
});
