import assert from "node:assert/strict";
import { test } from "node:test";
import { alongPieces, unrailed, voids, type Piece, type Tall } from "./tallData.ts";

const pieces: Piece[] = [[0, 0, 10, 0, 1, 0]];

test("a shell wall along a void piece has no facade", () => {
  const open = alongPieces(new Float32Array([2, 0.1, 8, 0.1, 0, 5, 6, 5]), pieces);
  assert.equal(open(0), true);
  assert.equal(open(4), false);
});

test("a wall across the piece, or mostly beyond its end, keeps its facade", () => {
  const open = alongPieces(new Float32Array([5, -3, 5, 3, 8, 0, 20, 0]), pieces);
  assert.equal(open(0), false);
  assert.equal(open(4), false);
});

test("an opening drawn by hand is cut out of the floors it runs through, with the railings their plan draws round it", () => {
  const ring: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
  const all: Tall[] = [{ floor: "A/F01", top: 8, rings: [ring], cut: [ring], through: ["A/F02"], edges: { "A/F02": [[0, 0, 10, 0, 1, 0], [10, 0, 10, 10, 0, 0]] } }];
  assert.equal(voids(all, "A/F02").reduce((s, [a, b, c]) => s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, 0), 100);
  assert.deepEqual(voids(all, "A/F01"), [], "the floor it stands on is whole");
  const railing = [0, 0.1, 10, 0.1], across = [2, 5, 8, 5], room = [10.1, 0, 10.1, 10], outer = [-9, 0.1, 9, 0.1];
  const left = unrailed(Float32Array.from([...railing, ...across, ...room, ...outer]), 12, all, "A/F02");
  assert.deepEqual([...left.walls], [...Float32Array.from([...room, ...outer])]);
  assert.equal(left.shell, 4);
});
