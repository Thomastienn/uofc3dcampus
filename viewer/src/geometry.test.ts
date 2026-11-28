import assert from "node:assert/strict";
import { test } from "node:test";
import { rings, triangulate } from "./geometry.ts";

const area = (tris: [number, number][][]) =>
  tris.reduce((s, [a, b, c]) => s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, 0);

test("rings splits subpaths and closes on Z", () => {
  const r = rings([["M", 0, 0], ["L", 10, 0], ["L", 10, 10], ["Z"], ["M", 20, 20], ["L", 30, 20]]);
  assert.deepEqual(r, [[[0, 0], [10, 0], [10, 10], [0, 0]], [[20, 20], [30, 20]]]);
});

test("rings samples curves ending at the control end point", () => {
  const [r] = rings([["M", 0, 0], ["C", 0, 10, 10, 10, 10, 0]]);
  assert.deepEqual(r.at(-1), [10, 0]);
  assert.ok(r.length > 3);
});

test("triangulate cuts nested ring as hole, keeps island inside hole", () => {
  const sq = (s: number, o = 0): [number, number][] => [[o, o], [o + s, o], [o + s, o + s], [o, o + s], [o, o]];
  assert.equal(area(triangulate([sq(10)])), 100);
  assert.equal(area(triangulate([sq(10), sq(4, 3)])), 84);
  assert.equal(area(triangulate([sq(10), sq(4, 3), sq(2, 4)])), 88);
});
