import assert from "node:assert/strict";
import { test } from "node:test";
import { around, arrivals, facing, landmark } from "./outlook.ts";

const all = [landmark("MS", [0, 0], [40, 20]), landmark("ST", [100, 0], [40, 40]), landmark("SS", [140, 5], [20, 20]),
  landmark("TFDL", [0, 300], [60, 60]), landmark("FAR", [-900, 0], [40, 40])];

test("the map names what lies each way, the nearest one of a direction, and a famous one from farther off", () => {
  const seen = around(all, { x: 0, z: 0 }, "MS", 4);
  assert.deepEqual(seen.map((s) => s.tag), ["Library", "ST"]);
  assert.ok(seen[1].ux > 0.99 && seen[1].metres === 80 && seen[0].uz > 0.99);
});

test("one faces the first other building ahead, through the rest of one's own", () => {
  const cells = new Uint16Array(400 * 3).fill(1, 0, 30);
  for (let j = 0; j < 3; j++) cells.fill(1, j * 400, j * 400 + 30), cells.fill(2, j * 400 + 60, j * 400 + 90);
  const grid = { w: 400, h: 3, cells, x0: 0, z0: 0, step: 1, codes: ["", "MS", "ST"] } as unknown as Parameters<typeof facing>[0];
  assert.equal(facing(grid, "MS", { x: 5, z: 1 }, -Math.PI / 2), "ST");
  assert.equal(facing(grid, "MS", { x: 5, z: 1 }, Math.PI / 2), undefined);
});

test("a floor is announced once, not again when stepping back over its threshold", () => {
  const fresh = arrivals();
  assert.equal(fresh(null, 0), false);
  assert.equal(fresh("MS/F01", 1000), true);
  assert.equal(fresh("MS/F01", 2000), false);
  assert.equal(fresh("ES/F01", 3000), true);
  assert.equal(fresh("MS/F01", 4000), false);
  assert.equal(fresh("ES/F01", 5000), false);
  assert.equal(fresh("MS/F01", 60_000), true);
});
