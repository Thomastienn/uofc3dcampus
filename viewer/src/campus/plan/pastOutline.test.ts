import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../schema/floorplan";
import { atOutline } from "./pastOutline.ts";

const box = (x0: number, y0: number, x1: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const span = (r: Point[]) => [Math.min(...r.map((p) => p[0])), Math.max(...r.map((p) => p[0]))];

test("a hall that runs on past the outline is two halls, one either side of it", () => {
  const parts = atOutline([box(0, 0, 20, 20)], 1);
  assert.deepEqual(parts(box(2, 8, 30, 12)).map(span), [[2, 20], [20, 30]]);
  const m = 0.5; // the same plan at two units to the metre
  assert.equal(atOutline([box(0, 0, 40, 40)], m)(box(4, 16, 60, 24)).length, 2);
});

test("a hall on the plate, round an opening in it, past it by a hair or all outside it stays as it is", () => {
  const parts = atOutline([box(0, 0, 20, 20), box(6, 6, 14, 14).reverse(), box(15, 1, 19, 5)], 1);
  for (const hall of [box(2, 8, 18, 12), box(2, 2, 18, 18), box(2, 8, 20.3, 12), box(20.5, 8, 30, 12)]) assert.deepEqual(parts(hall), [hall]);
  assert.deepEqual(atOutline([], 1)(box(0, 0, 9, 9)), [box(0, 0, 9, 9)]);
});
