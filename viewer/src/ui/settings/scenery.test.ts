import assert from "node:assert/strict";
import { test } from "node:test";
import { PRESETS } from "../../quality.ts";
import { amountOf, withScenery } from "./scenery.ts";

test("every preset's trees and cars are an amount the tab offers", () => {
  const amounts = Object.values(PRESETS).map((g) => [amountOf("trees", g.trees), amountOf("cars", g.cars)]);
  assert.deepEqual(amounts, [["all", "all"], ["some", "some"], ["few", "few"], ["none", "none"]]);
});

test("Scenery on brings some trees and cars where there were none, and keeps a choice already made", () => {
  const on = withScenery(PRESETS.verylow, true);
  assert.deepEqual([on.scenery, on.trees, on.cars], [true, 0.35, 0.25]);
  const cars = { ...PRESETS.verylow, cars: 1 };
  assert.deepEqual(withScenery(cars, true), { ...cars, scenery: true });
  assert.deepEqual(withScenery(PRESETS.high, false), { ...PRESETS.high, scenery: false });
});
