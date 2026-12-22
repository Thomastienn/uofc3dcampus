import assert from "node:assert/strict";
import { test } from "node:test";
import type { Floor, Point } from "../../../schema/floorplan";
import { planWalls, wallRuns } from "./building.ts";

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

test("wallRuns opens the part of a slightly skewed neighbour edge that lies on the line", () => {
  // the neighbour's 27 m edge drifts 4.5 cm off: its far end is out of tolerance, the shared first 10 m are not
  const [a] = wallRuns([sq(0, 0, 10, 10), [[10, 0], [20, 0], [20, 27], [10.045, 27]]], 1);
  assert.equal(total(a), 30);
});

test("wallRuns keeps a wall that another edge only crosses", () => {
  const [a] = wallRuns([sq(0, 0, 10, 10), [[10.2, 0], [20, 0], [20, 10], [10.2, 10]], [[9, 4], [12, 4], [12, 6], [9, 6]]], 1);
  assert.equal(total(a), 40);
});

test("planWalls walls the block of rooms inside a ring corridor from both sides, and leaves its door open", () => {
  const path = (r: Point[]) => [["M", ...r[0]], ...r.slice(1).map((p) => ["L", ...p]), ["Z"]];
  const outer = sq(0, 0, 20, 12), hole = sq(3, 3, 17, 9), pillar = sq(1, 1, 1.5, 1.5);
  const room: Point[] = [[3.2, 3.2], [8, 3.2], [8, 3], [9, 3], [9, 3.2], [16.8, 3.2], [16.8, 8.8], [3.2, 8.8]];
  const floor = { features: [], primitives: [{ id: "p", kind: "path", commands: [outer, hole, pillar].flatMap(path) }], spaces: [
    { id: "c", kind: "corridor", polygon: outer, centroid: [10, 6], shapeIds: ["p"] },
    { id: "r", kind: "room", polygon: room, centroid: [10, 6], shapeIds: [] }] } as unknown as Floor;
  const walls = planWalls(floor, 1), of = (k: number) => total(walls.filter((w) => w.space === k).map((w) => w.run as [Point, Point]));
  assert.ok(Math.abs(of(0) - (64 + 40 - 1)) < 1e-6); // its outline and the hole's, less the door; the pillar is a prop
  assert.ok(Math.abs(of(1) - (38.4 + 0.4 - 1)) < 1e-6);
});

test("wallRuns walls every step of a curve, however short", () => {
  const curve: [number, number][] = [[0, 0], [5, 0], [5.02, 0.01], [5.03, 0.03], [5, 5], [0, 5]];
  assert.equal(wallRuns([curve], 1)[0].length, curve.length);
});
