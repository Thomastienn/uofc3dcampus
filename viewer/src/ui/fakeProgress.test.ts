import assert from "node:assert/strict";
import { test } from "node:test";
import { eased } from "./fakeProgress.ts";

test("eased starts at 0, creeps with time alone, ends at 1 only when done", () => {
  assert.equal(eased(0, 0), 0);
  assert.ok(eased(0, 5000) > 0.1 && eased(0, 1e9) < 0.31);
  assert.equal(eased(1, 0), 1);
  assert.ok(eased(0.99, 1e9) < 1);
});

test("eased never goes back as real progress and time grow", () => {
  let last = 0;
  for (let i = 0; i <= 100; i++) {
    const v = eased(i / 100, i * 200);
    assert.ok(v >= last);
    last = v;
  }
});
