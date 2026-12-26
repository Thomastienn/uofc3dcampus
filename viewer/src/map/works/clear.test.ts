import assert from "node:assert/strict";
import { test } from "node:test";
import { around, left, keepOff } from "./clear.ts";

const ring: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], site = [{ ring }];

test("what stands on an area goes, with its height; the rest keeps its order", () => {
  const at = [-5, 5, 1, 5, 5, 2, 20, 5, 3];
  assert.deepEqual(left(at, site), [-5, 5, 1, 20, 5, 3]);
  assert.deepEqual(left([0.1, 0.2, 0.3], site, 1, at), [0.1, 0.3]);
  assert.deepEqual(left(at, []), at);
});

test("a road is cut where it runs through an area: the parts outside stay, in their own direction", () => {
  const road = { hw: "service", pts: [-20, 5, -10, 5, 5, 5, 20, 5, 30, 5] };
  assert.deepEqual(around([road], site), [{ hw: "service", pts: [-20, 5, -10, 5] }, { hw: "service", pts: [20, 5, 30, 5] }]);
  assert.deepEqual(around([road], []), [road]);
  assert.deepEqual(around([{ pts: [2, 2, 8, 8] }], site), []);
});

test("a bus route through an area is not driven, even where no point of it lies inside", () => {
  const off = { ref: "8", pts: [-20, 20, 30, 20] };
  assert.deepEqual(keepOff([off, { ref: "9", pts: [-20, 5, 30, 5] }], site), [off]);
});
