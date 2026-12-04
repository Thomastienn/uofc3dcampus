import assert from "node:assert/strict";
import { test } from "node:test";
import { ladder, tierAt } from "./treeBatch.ts";

test("a tree steps down its level's ladder with distance, never past the last tier", () => {
  assert.deepEqual(ladder("high"), ["high", "medium", "low"]);
  assert.deepEqual(ladder("low"), ["low"]);
  const high = ladder("high");
  assert.deepEqual([0, 150, 151, 600, 601, 1e6].map((d) => tierAt(d, high)), [0, 0, 1, 1, 2, 2]);
  assert.deepEqual([0, 601, 1e6].map((d) => tierAt(d, ladder("medium"))), [0, 1, 1]);
  assert.equal(tierAt(1e6, ladder("low")), 0);
});
