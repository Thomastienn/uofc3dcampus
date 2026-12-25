import assert from "node:assert/strict";
import { test } from "node:test";
import { CELL, earth, frame, heading, shape, STOREY } from "./site.ts";

/** A box's roof and one wall, 40 by 20 m and 13 m tall, turned by `a`, with a porch step beside it. */
function box(a: number) {
  const c = Math.cos(a), s = Math.sin(a), at = (x: number, z: number) => [c * x - s * z, s * x + c * z];
  const tri = (p: number[][], y: number[]) => [...p.flatMap(([x, z]) => at(x, z)), ...y];
  return [...tri([[0, 0], [40, 0], [40, 20]], [13, 13, 13]), ...tri([[0, 0], [40, 20], [0, 20]], [13, 13, 13]), ...tri([[0, 0], [40, 0], [40, 0]], [0, 0, 13]), ...tri([[40, 0], [60, 0], [60, 20]], [0.5, 0.5, 0.5])];
}
const near = (a: number, b: number, by: number) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test("a building's shape is its roof seen from above, turned to its walls; a step beside it is none of it", () => {
  for (const a of [0, 0.5]) {
    near(heading(box(a)), a, 0.02);
    const s = shape(box(a), 0)!;
    near([...s.top].filter((y) => y > 0).length * CELL * CELL, 800, 130);
    assert.deepEqual([s.low, s.high], [0, 13]);
  }
  assert.equal(shape([0, 0, 5, 0, 5, 5, 0.2, 0.2, 0.2], 0), null, "nothing stands there");
});

test("the frame has a floor each storey, inside the walls and under the roof", () => {
  const f = frame(shape(box(0), 0)!);
  assert.equal(f.steps.length, 2);
  assert.ok(f.steps[0] < f.steps[1] && f.steps[1] === f.index.length);
  for (let i = 0; i < f.pos.length; i += 3) assert.ok(f.pos[i] > 0 && f.pos[i] < 40 && f.pos[i + 1] <= 2 * STOREY && f.pos[i + 2] > 0 && f.pos[i + 2] < 20);
  assert.equal(frame({ ...shape(box(0), 9.5)! }).steps.length, 1, "a low building has one too");
});

test("the earth reaches round the walls, dug from the gate on", () => {
  const e = earth(shape(box(0), 0)!, () => 7, [40, 20]), xs = e.pos.filter((_, i) => i % 3 === 0);
  assert.ok(Math.min(...xs) < -5 && Math.max(...xs) > 45);
  near(e.pos[0], 40, 2 * CELL);
  assert.equal(e.steps.at(-1), e.index.length);
  assert.equal(Math.min(...e.pos.filter((_, i) => i % 3 === 1)), 7);
});
