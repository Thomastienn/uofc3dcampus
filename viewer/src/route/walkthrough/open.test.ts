import assert from "node:assert/strict";
import { test } from "node:test";
import { routeFloors } from "./open.ts";

const way = ["SB/1", "SB/1", "SB/2", "outdoor", "MS/G", "MS/1", "MS/1"];
const at = (i: number) => Object.fromEntries(routeFloors(way, i, (f) => (f === "outdoor" ? undefined : f.split("/")[0])));

test("each building of a route shows the floor the walker comes to next, and the last one walked once behind them", () => {
  assert.deepEqual(at(0), { SB: "SB/1", MS: "MS/G" });
  assert.deepEqual(at(2), { SB: "SB/2", MS: "MS/G" }); // up the stairs: the floor goes with them
  assert.deepEqual(at(3), { SB: "SB/2", MS: "MS/G" });
  assert.deepEqual(at(6), { SB: "SB/2", MS: "MS/1" });
});
