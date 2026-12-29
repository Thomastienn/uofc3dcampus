import assert from "node:assert/strict";
import { test } from "node:test";
import type { Step } from "../steps.ts";
import { saysOutside, stretches, type Stretch } from "./stretches.ts";

const step = (kind: Step["kind"], i: number, end = i, down?: boolean): Step => ({ kind, text: "", i, end, ...(down && { down }) });
const say = (xs: ReturnType<typeof stretches>) => xs.map((x) => ("meters" in x ? `${x.kind} ${Math.round(x.meters)}` : `${x.kind}${x.down ? " down" : ""}`));

test("out of one building and into the next, with the floors where they come", () => {
  const steps = [step("stair", 1, 2, true), step("leave", 3), step("walk", 3, 4), step("enter", 4), step("elevator", 5, 6), step("arrive", 7)];
  assert.deepEqual(say(stretches(steps, [0, 10, 14, 34, 134, 144, 154, 164], 150, 100)),
    ["inside 10", "stair down", "inside 20", "outside 100", "inside 10", "elevator", "inside 10"]);
});

test("from outside, through a building and on, the lengths scaled to the route's own", () => {
  const steps = [step("walk", 0, 1), step("through", 1, 2), step("walk", 2, 3), step("arrive", 3)];
  assert.deepEqual(say(stretches(steps, [0, 100, 120, 220], 110, 100)), ["outside 50", "inside 10", "outside 50"]);
});

test("a joined building crossed inside stays inside, and a few steps with no walk said are told by the metres", () => {
  assert.deepEqual(say(stretches([step("through", 1, 1), step("leave", 2), step("walk", 2, 3), step("arrive", 3)], [0, 10, 30, 80], 80, 50)), ["inside 30", "outside 50"]);
  assert.deepEqual(say(stretches([step("arrive", 1)], [0, 12], 12, 12)), ["outside 12"]);
  assert.deepEqual(say(stretches([step("arrive", 1)], [0, 12], 12, 0)), ["inside 12"]);
});

test("the strip says the metres outside only from one stretch with room for them", () => {
  const out = (meters: number): Stretch => ({ kind: "outside", meters }), inside = (meters: number): Stretch => ({ kind: "inside", meters });
  assert.equal(saysOutside([inside(200), out(100)]), true);
  assert.equal(saysOutside([inside(100), out(100), inside(20), out(100)]), false); // two to add up
  assert.equal(saysOutside([inside(570), out(30)]), false); // too short to write on
  assert.equal(saysOutside([inside(200), { kind: "stair", down: true }, out(70)]), true);
  assert.equal(saysOutside([inside(200), ...Array<Stretch>(3).fill({ kind: "stair", down: true }), out(70)]), false); // the floors take its room
  assert.equal(saysOutside([inside(200)]), false);
});
