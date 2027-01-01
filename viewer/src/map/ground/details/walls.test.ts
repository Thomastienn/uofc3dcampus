import assert from "node:assert/strict";
import { test } from "node:test";
import type { Shells } from "./space.ts";
import { fitter, runs, wallsOf } from "./walls.ts";

/** An upright face on the line z = `z`, looking north (-z), x0 to x1 and y0 to y1. */
const face = (x0: number, x1: number, y0: number, y1: number, z: number) => [[x0, y0, z, x0, y1, z, x1, y1, z], [x0, y0, z, x1, y1, z, x1, y0, z]].flat();
/** A plain wall 10 m long with a window (x 4 to 6, y 1 to 2) a centimetre before it, and a wall across a passage from its left end. */
const all: Shells = { tri: Float32Array.from([...face(0, 10, 0, 6, 0), ...face(4, 6, 1, 2, -0.01), ...face(0, 2, 0, 6, -2)]), tile: Uint8Array.from([3, 3, 0, 0, 3, 3]), glass: new Uint8Array(6) };
const flat = () => 0;

test("a thing fits on the plain wall, not over the window, past its end or in the passage", () => {
  const fits = fitter(all, flat), at = (x: number, y = 1.2) => fits([x, 0], [0, -1], 0.4, y, y + 0.4);
  assert.deepEqual([at(8), at(5), at(5, 2.5), at(9.9), at(1)], [true, false, true, false, false]);
});

test("the stretches of one wall join, each looking out", () => {
  const long = runs(wallsOf(all, flat)).filter((w) => w.tile).map((w) => Math.round(Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]))).sort((a, b) => b - a);
  assert.deepEqual(long, [10, 2]);
  assert.ok(wallsOf(all, flat).every((w) => w.n[1] < -0.99));
});
