import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../schema/floorplan";
import { fronts } from "./front.ts";

const rect = (w: number, d: number): Point[] => [[0, 0], [w, 0], [w, d], [0, d]];
const indoors = () => false;
/** Unit vector toward the chosen front wall, rounded. */
const facing = (poly: Point[], doors: Point[], outdoors: (p: Point) => boolean = indoors) => {
  const { fx, fz } = fronts(poly, doors, outdoors)[0].frame;
  return [Math.round(fx) + 0, Math.round(fz) + 0];
};

test("a narrow room fronts on the short wall away from its door", () => {
  assert.deepEqual(facing(rect(12, 7), [[0, 3.5]]), [1, 0]);
  assert.deepEqual(facing(rect(7, 12), [[3.5, 12]]), [0, -1]);
});

test("a square room never fronts on the wall with a door in its middle", () => {
  assert.deepEqual(facing(rect(9, 8), [[4.5, 0]]), [0, 1]);
  // two doors in the left and bottom walls' middles: the front is the right or top wall
  const [fx, fz] = facing(rect(9, 8), [[0, 4], [4.5, 0]]);
  assert.ok(fx === 1 || fz === 1);
});

test("windows (an outside wall) end up at the side, not the front", () => {
  const [fx] = facing(rect(8, 8), [], ([x]) => x > 8);
  assert.equal(fx, 0);
});

test("a deep square room fronts on a long wall", () => {
  const { w, d } = fronts(rect(14, 13), [], indoors)[0].frame;
  assert.ok(d < 13.5 && w >= d);
});
