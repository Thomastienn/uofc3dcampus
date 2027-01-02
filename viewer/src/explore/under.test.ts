import { test } from "node:test";
import assert from "node:assert/strict";
import { behind, cellTop, low, under } from "./under.ts";

type V = [number, number, number];
const quad = (a: V, b: V, c: V, d: V) => [...a, ...b, ...c, ...a, ...c, ...d];
/** Level, seen from above or from below. */
const roof = (y: number, x0 = 0, z0 = 0, x1 = 10, z1 = 10) => quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]);
const ceiling = (y: number, x0 = 0, z0 = 0, x1 = 10, z1 = 10) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
const wall = (x0: number, z0: number, x1: number, z1: number, y0 = 0, y1 = 3) => quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]);
const flat = () => 0;

test("one walks under a slab in the air, between its supports", () => {
  const free = under([[...roof(4), ...ceiling(3), ...wall(0, 0, 0, 10), ...wall(10, 0, 10, 10)]], flat);
  assert.ok(free(5, 5) && free(5, 0.2) && !free(0, 5) && !free(20, 20));
});

test("a slab too low to walk under, a hollow model and a closed one stay shut", () => {
  assert.ok(!under([[...roof(2), ...ceiling(1.5)]], flat)(5, 5));
  assert.ok(!under([roof(4)], flat)(5, 5), "only the back of a roof over it");
  assert.ok(!under([[...roof(4), ...ceiling(3), ...wall(0, 0, 10, 0), ...wall(10, 0, 10, 10), ...wall(10, 10, 0, 10), ...wall(0, 10, 0, 0)]], flat)(5, 5));
});

test("heights count from the ground, and a neighbour's wall blocks as its own does", () => {
  const slab = [...roof(4), ...ceiling(3)];
  assert.ok(!under([slab], () => 1.5)(5, 5));
  const free = under([slab, wall(-2, 5, 12, 5)], flat);
  assert.ok(free(5, 2) && !free(5, 5) && free(5, 8));
});

test("a ledge in a court with no way in stays shut, and one with a passage to it opens", () => {
  const walls = [...wall(0, 0, 10, 0), ...wall(10, 0, 10, 10), ...wall(0, 10, 0, 0)], ledge = [...roof(4, 0, 0, 10, 3), ...ceiling(3, 0, 0, 10, 3)];
  assert.ok(!under([[...walls, ...wall(10, 10, 0, 10), ...ledge]], flat)(5, 2));
  assert.ok(under([[...walls, ...wall(10, 10, 6, 10), ...wall(4, 10, 0, 10), ...ledge]], flat)(5, 2));
});

test("a floor plan shuts open ground only behind an outside door, and only its first metres", () => {
  const plan = (x0: number) => (x: number, z: number) => x > x0 && x < x0 + 30 && z > 0 && z < 6; // two like it: a passage under a bridge, and a hollow model with a door
  const shut = behind([{ at: { x: 105, z: 0 }, out: { x: 0, z: -1 } }], (x, z) => plan(0)(x, z) || plan(100)(x, z));
  assert.ok(!shut(5, 3), "no door leads into the passage");
  assert.ok(shut(105, 1) && shut(103, 1) && !shut(105, -1));
  assert.ok(!shut(115, 3), "far from the door it is open ground");
});

test("a terrace is as high as it stands over the ground there, and a wall, a roof or what stands under one is none", () => {
  const top = low([[...roof(0.6), ...wall(0, 0, 0, 10, 0, 0.6)], [...roof(0.3, 20, 0, 30, 10), ...roof(4, 20, 0, 25, 10)]], (x) => (x > 5 ? 0.2 : 0));
  assert.ok(Math.abs(top(2, 5)! - 0.6) < 1e-6 && Math.abs(top(8, 5)! - 0.4) < 1e-6 && Math.abs(top(28, 5)! - 0.1) < 1e-6);
  assert.deepEqual([top(22, 5), top(50, 5)], [null, null]);
});

test("a thin low wall fills its cell of the map, and the edge of a step does not", () => {
  const strip = (h: number) => (x: number) => (x < 0.13 ? h : null);
  assert.deepEqual([0.9, 0.3].map((h) => cellTop(strip(h), 0, 0, 0.5)), [0.9, 0]);
  assert.deepEqual([cellTop(() => 0.3, 0, 0, 0.5), cellTop(() => null, 0, 0, 0.5)], [0.3, 0]);
});
