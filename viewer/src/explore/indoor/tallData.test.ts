import assert from "node:assert/strict";
import { test } from "node:test";
import { alongPieces, type Piece } from "./tallData.ts";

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

test("a short wall goes with a curve drawn in steps as short, and is the end of another wall by a long piece", () => {
  const short = new Float32Array([5, 0, 5.15, 0]);
  assert.equal(alongPieces(short, pieces)(0), false);
  assert.equal(alongPieces(short, [[4.95, 0, 5.15, 0, 1, 0]])(0), true);
});
