import assert from "node:assert/strict";
import { test } from "node:test";
import { chain, within } from "./lines.ts";

const way = (osm: string, line: number[][]) => ({ osm, kind: "rail" as const, highway: null, line });

test("a track chains on end to end, straight through a switch, and not back on itself", () => {
  const seed = way("a", [[0, 0], [1, 0]]);
  const ahead = way("b", [[1, 0], [2, 0]]), siding = way("c", [[1, 0], [1.5, 1]]), back = way("d", [[1, 0], [0.5, 0.1]]);
  const before = way("e", [[-1, 0], [0, 0]]);
  assert.deepEqual(chain(seed, [seed, siding, back, ahead, before]), [[-1, 0], [0, 0], [1, 0], [2, 0]]);
});

test("lines cut to the radius in runs, short ones dropped", () => {
  const runs = within([[0, 0], [100, 0], [2000, 0], [0, 50], [0, 60]], 1500);
  assert.deepEqual(runs, [[[0, 0], [100, 0]]]);
});
