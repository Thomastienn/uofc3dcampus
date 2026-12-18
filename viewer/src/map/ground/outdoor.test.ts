import assert from "node:assert/strict";
import { test } from "node:test";
import { Batch } from "../../geometry.ts";
import { bleachers, treads } from "./outdoor.ts";
import { terrain } from "./terrain.ts";

test("treads step evenly along a stair, carrying on round a corner", () => {
  const t = treads([[0, 0], [1.5, 0], [1.5, 1.5]], 2);
  assert.equal(t.length, 5); // 3 m of stair at 0.6 m
  assert.ok(t[0].every(([x, z]) => x > 0 && x < 0.6 && Math.abs(Math.abs(z) - 1) < 1e-9));
});

test("bleachers rise away from the field they look at", () => {
  for (const field of [40, -40]) {
    const b = new Batch({ mpp: 1, origin: [0, 0] });
    bleachers(b, [[0, 0], [20, 0], [20, 4], [0, 4], [0, 0]], [10, field], terrain());
    const top = (z: number) => Math.max(...b.fillPos.flatMap((v, i) => (i % 3 === 1 && Math.abs(b.fillPos[i + 1] - z) < 0.01 ? [v] : [])));
    assert.ok(field > 0 ? top(0) > top(4) : top(4) > top(0));
  }
});
