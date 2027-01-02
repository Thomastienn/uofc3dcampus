import assert from "node:assert/strict";
import { test } from "node:test";
import { shownAs } from "./shown.ts";

/** A linear colour of that luminance and those ratios to its green. */
const colour = (light: number, red: number, blue: number): [number, number, number] => {
  const g = light / (0.2126 * red + 0.7152 + 0.0722 * blue);
  return [red * g, g, blue * g];
};

test("what the aerial shows off the map is told apart by its colour", () => {
  // measured in data/images/satellite_hi.webp, south of campus
  assert.equal(shownAs(colour(0.099, 0.69, 0.22)), "lawn", "a sports field");
  assert.equal(shownAs(colour(0.184, 1.06, 0.49)), "lawn", "the same gone dry");
  assert.equal(shownAs(colour(0.16, 0.95, 0.42)), "lawn", "and worn");
  assert.equal(shownAs(colour(0.342, 1.06, 0.65)), "earth", "a back lane");
  assert.equal(shownAs(colour(0.269, 1.08, 0.69)), "earth", "a yard");
  assert.equal(shownAs(colour(0.341, 0.97, 0.78)), "asphalt", "a street");
  assert.equal(shownAs(colour(0.25, 0.94, 0.88)), "asphalt", "a junction");
  assert.equal(shownAs(colour(0.55, 0.98, 0.9)), "concrete", "a new driveway");
  assert.equal(shownAs(colour(0.05, 0.85, 0.9)), "lawn", "a dark spot, which is a tree's shade");
});
