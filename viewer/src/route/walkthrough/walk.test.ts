import assert from "node:assert/strict";
import { test } from "node:test";
import type { RouteNode } from "../line/climb.ts";
import { chase, heading, nextStage, storey, track, turnToward } from "./walk.ts";

test("nextStage is the next other floor or building, null on the last one", () => {
  const [es1, es2, out, ms1] = [{ b: "ES", level: "01" }, { b: "ES", level: "02" }, { b: "", level: "" }, { b: "MS", level: "01" }];
  const route = [es1, { ...es1 }, es2, out, { ...out }, ms1, { ...ms1 }];
  assert.deepEqual(route.map((_, i) => nextStage(route, i)), [es2, es2, out, ms1, ms1, null, null]);
});

test("track interpolates by distance, clamps at the ends, reports the segment", () => {
  const t = track([[0, 0, 0], [10, 0, 0], [10, 4, 0], [10, 4, -6]]);
  assert.equal(t.length, 20);
  assert.deepEqual(t.at(5), { p: [5, 0, 0], i: 0 });
  assert.deepEqual(t.at(12), { p: [10, 2, 0], i: 1 });
  assert.deepEqual(t.at(17), { p: [10, 4, -3], i: 2 });
  assert.deepEqual(t.at(-1).p, [0, 0, 0]);
  assert.deepEqual(t.at(99).p, [10, 4, -6]);
  assert.deepEqual(track([[1, 2, 3]]).at(0), { p: [1, 2, 3], i: 0 });
});

test("heading faces along the route, null on a vertical stretch", () => {
  const t = track([[0, 0, 0], [0, 0, -10], [0, 8, -10], [10, 8, -10]]);
  assert.equal(heading(t, 5)! + 0, 0); // -z: three.js camera default (+ 0 turns -0 into 0)
  assert.equal(heading(t, 14), null); // mid-stair
  assert.ok(Math.abs(heading(t, 25)! + Math.PI / 2) < 1e-9); // +x
});

test("chase sits behind and above the walker, looking ahead of them", () => {
  const close = (a: number[], b: number[]) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} != ${b}`));
  const c = chase([10, 5, 0], 0, 20, 30, 4); // yaw 0 faces -z
  close(c.at, [10, 5, -4]);
  close(c.eye, [10, 35, 16]);
  close(chase([0, 0, 0], Math.PI / 2, 20, 30, 0).eye, [20, 30, 0]); // facing -x: camera on +x
});

test("turnToward takes the short way round", () => {
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
  near(turnToward(0, 1, 0.5), 0.5);
  near(turnToward(3, -3, 1), 2 * Math.PI - 3); // past pi, not back through 0
  near(turnToward(-3, 3, 0.5), -3 - (2 * Math.PI - 6) / 2);
  near(turnToward(1, 1 + 4 * Math.PI, 1), 1);
});

test("storey changes halfway up a stair, once in an elevator, and at an exit's door", () => {
  const heights: Record<string, number> = { "A/1": 0, "A/2": 4, "A/3": 8 };
  const node = (kind: RouteNode["kind"], floorId: string, t?: number): RouteNode =>
    ({ id: "", kind, floorId, point: [0, 0], ...(t != null && { lift: { floorId: "A/2", t } }) });
  const at = (path: RouteNode[], i: number, y: number) => storey(path, i, y, (id) => heights[id]);
  const stair = [node("stair", "A/1"), node("stair", "A/1", 0.5), node("stair", "A/2"), node("corridor", "A/2")];
  assert.deepEqual([at(stair, 0, 0), at(stair, 0, 1.9), at(stair, 1, 2.1), at(stair, 2, 4)], ["A/1", "A/1", "A/2", "A/2"]);
  const ride = [node("elevator", "A/1"), node("elevator", "A/2"), node("elevator", "A/3")];
  assert.deepEqual([at(ride, 0, 3), at(ride, 1, 5)], ["A/1", "A/3"]); // never A/2
  const out = [node("corridor", "A/1"), node("exit", "A/1"), node("outdoor", "")];
  assert.deepEqual([at(out, 0, 0), at(out, 1, 0), at(out, 2, 0)], ["A/1", "", ""]);
});
