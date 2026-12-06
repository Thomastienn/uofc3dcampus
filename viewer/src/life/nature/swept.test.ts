import assert from "node:assert/strict";
import { test } from "node:test";
import { swept } from "./swept.ts";

test("swept paths: clear on the path, a windrow crest just off each edge, parted where a path crosses", () => {
  // a 2 m path east along z 0, another north along x 20
  const g = swept([{ w: 2, pts: [0, 0, 40, 0] }, { w: 2, pts: [20, -20, 20, 20] }])!;
  const at = (x: number, z: number) => g.data[Math.floor((z - g.z0) / g.cell) * g.w + Math.floor((x - g.x0) / g.cell)];
  assert.equal(at(10, 0.2), 0); // on the path
  assert.ok(at(10, 1.7) > 100 && at(10, -1.7) > 100, `${at(10, 1.7)} ${at(10, -1.7)}`); // crest 0.7 m off the edge, both sides (1 m cells)
  assert.equal(at(10, 4.5), 0); // past the windrow
  assert.equal(at(20, 1.7), 0); // on the crossing path: no windrow across it
});

test("swept: nothing without paths", () => assert.equal(swept([]), undefined));
