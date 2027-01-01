import assert from "node:assert/strict";
import { test } from "node:test";
import { shifted } from "./around.ts";

const noon = [0.3, 0.8, 0.52, 3, 2.8, 2.5, 1, 1.1, 1.4];
const but = (i: number, v: number) => noon.map((n, j) => (j === i ? v : n));
test("the light round the walls is made anew when the sun or the sky has moved, not each minute", () => {
  assert.ok(shifted([], noon), "the first time");
  assert.ok(!shifted(noon, but(0, 0.304)), "a minute later");
  assert.ok(shifted(noon, but(0, 0.31)), "some minutes later");
  assert.ok(shifted(noon, but(3, 2)), "a cloud");
});
