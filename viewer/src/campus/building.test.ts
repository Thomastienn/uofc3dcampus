import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../schema/floorplan";
import { wallRuns } from "./building.ts";

const sq = (x0: number, y0: number, x1: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const total = (rs: [Point, Point][]) => rs.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0);

test("wallRuns leaves an edge drawn against a neighbour open", () => {
  const [a, b] = wallRuns([sq(0, 0, 10, 10), sq(10, 0, 20, 10)], 1);
  assert.equal(total(a), 30);
  assert.equal(total(b), 30);
});

test("wallRuns walls a gap a wall thick", () => {
  const [a] = wallRuns([sq(0, 0, 10, 10), sq(10.2, 0, 20, 10)], 1);
  assert.equal(total(a), 40);
});

test("wallRuns opens only the shared part of an edge", () => {
  // neighbour touches y 2..5 of the right edge: a doorway-sized opening
  const [a] = wallRuns([sq(0, 0, 10, 10), sq(10, 2, 20, 5)], 1);
  assert.equal(total(a), 37);
  assert.equal(a.filter(([p, q]) => p[0] === 10 && q[0] === 10).length, 2);
});
