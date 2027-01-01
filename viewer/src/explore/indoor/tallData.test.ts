import assert from "node:assert/strict";
import { test } from "node:test";
import { alongPieces, around, type Piece, type Tall } from "./tallData.ts";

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

test("a strip of a hall further up shows from every floor of the hall", () => {
  const floors = [0, 4, 8, 12].map((y, i) => ({ id: `X/F0${i + 1}`, y })), b = { floors } as unknown as Parameters<typeof around>[0];
  const strip: Tall = { floor: "X/F03", from: "X/F02", top: 16, rings: [], cut: [], edges: {} }, plain: Tall = { ...strip, from: undefined };
  const shown = (s: Tall) => b.floors.map((w) => { const { stand, beside } = around(b, w, [s]); return stand.length ? "stand" : beside.length ? "beside" : "-"; });
  assert.deepEqual(shown(strip), ["-", "beside", "stand", "beside"]);
  assert.deepEqual(shown(plain), ["-", "-", "stand", "beside"]);
});
