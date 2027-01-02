import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../../schema/floorplan";
import { bands } from "./paving.ts";

test("bands lie on paving only, and end where it ends", () => {
  const west = ([x]: Point) => x < -130.2;
  const cut = bands(west);
  assert.ok(bands(() => true).length > cut.length && cut.length);
  assert.ok(cut.flat().every(west));
  assert.deepEqual(bands(() => false), []);
});
