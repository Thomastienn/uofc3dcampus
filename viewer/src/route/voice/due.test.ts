import assert from "node:assert/strict";
import { test } from "node:test";
import type { Step } from "../steps.ts";
import { teller, type Spot } from "./due.ts";

const names = new Map([["ES", "Earth Sciences"], ["MS", "Mathematical Sciences"]]);
const step = (kind: Step["kind"], text: string, i: number, end = i): Step => ({ kind, text, i, end });
/** Stairs at 40 m, out at 100 m, a walk to the next door at 200 m, a room at 250 m. */
const cum = [0, 40, 46, 100, 101, 200, 250];
const way = () => [step("stair", "Take the stairs down 1 floor to floor 01", 1, 2), step("leave", "Leave MS", 3), step("walk", "Walk about 100 m outside", 4, 5), step("enter", "Enter ES on the west side", 5), step("arrive", "Arrive at ES 118", 6)];
const at = (s: number, live = false): Spot => ({ s, cum, b: s < 100 ? "MS" : s < 200 ? "" : "ES", live });
/** What is read as the walker goes through these metres. */
const heard = (t: ReturnType<typeof teller>, steps: Step[], spots: number[], live = false) => spots.map((s) => t.due(steps, at(s, live), names)).filter((x) => x !== null);
const metres = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, k) => from + k);

const STAIRS = "Ahead, take the stairs down to floor 1", LEAVE = "Ahead, leave Mathematical Sciences, then walk about 100 metres outside",
  ENTER = "In 20 metres, enter Earth Sciences on the west side", THERE = "You have arrived at E S 118";

test("each step is read once, just before it is due, in order: metres outside, none inside", () => {
  const t = teller(), steps = way();
  assert.deepEqual(heard(t, steps, metres(0, 19)), []);
  assert.deepEqual(heard(t, steps, metres(20, 250)), [STAIRS, LEAVE, ENTER, THERE]);
  assert.deepEqual(heard(t, steps, [250, 250]), []);
});

test("a jump ahead reads the step it lands before, or on, and never those passed", () => {
  assert.deepEqual(heard(teller(), way(), [0, 185]), ["In 20 metres, enter Earth Sciences on the west side"]);
  assert.deepEqual(heard(teller(), way(), [0, 40]), ["Take the stairs down to floor 1"]);
  assert.deepEqual(heard(teller(), way(), [0, 150]), []);
  assert.deepEqual(heard(teller(), way(), [0, 25, 250]), [STAIRS, THERE]);
});

test("a preview moved back reads its steps again; GPS wavering along the route does not", () => {
  assert.deepEqual(heard(teller(), way(), [25, 85, 24, 26, 84]), [STAIRS, LEAVE, STAIRS, LEAVE]);
  assert.deepEqual(heard(teller(), way(), [25, 85, 60, 84, 99], true), [STAIRS, LEAVE]);
  assert.deepEqual(heard(teller(), way(), [25, 85, 24], true), [STAIRS, LEAVE, STAIRS]);
});

test("a route found again under way does not repeat the step just read; after a reset it is read", () => {
  const t = teller();
  assert.deepEqual(heard(t, way(), [25], true), [STAIRS]);
  assert.deepEqual(heard(t, way(), [26, 85], true), [LEAVE]);
  t.reset();
  assert.deepEqual(heard(t, way(), [25], true), [STAIRS]);
});
