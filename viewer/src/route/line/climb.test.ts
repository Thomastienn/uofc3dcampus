import assert from "node:assert/strict";
import { test } from "node:test";
import type { BoxProp, NavNode } from "../../../../schema/floorplan";
import { climb, climbing, floorChanges } from "./climb.ts";
import { stairWalk } from "../../interior/stair.ts";

const node = (id: string, floorId: string, x: number, z: number, kind: NavNode["kind"] = "stair"): NavNode => ({ id, floorId, point: [x, z], kind });
const Y: Record<string, number> = { F1: 0, F2: 4, F3: 8 };
const y = (n: NavNode) => Y[n.floorId];
// straight 8 m wide flight, turned a quarter: its +z (up) runs along world +x
const box: BoxProp = { kind: "stair", x: 10, z: 0, rot: Math.PI / 2, w: 8, d: 8, runs: [{ x: 10, z: 0, rot: Math.PI / 2, w: 8, d: 6, n: 22 }] };
const stairs = (f: string) => (f === "F3" ? [] : [box]);
const near = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);

test("a stair hop runs up the lower floor's stair, foot to head", () => {
  const path = climb([node("d", "F1", 0, 0, "door"), node("a", "F1", 10, 0), node("b", "F2", 10, 0), node("e", "F2", 20, 0, "door")], stairs, y, 4);
  const walk = stairWalk(box, 4);
  assert.deepEqual(path.map((n) => n.id), ["d", "a", "a^0", "a^1", "b", "e"]);
  assert.ok(near(path[1].point, [walk[0][0], 0]) && path[1].point[0] < 10, "foot on the -x side");
  assert.ok(near(path[4].point, [walk[3][0], 0]) && path[4].point[0] > 10, "head on the +x side");
  assert.deepEqual(path.slice(2, 4).map((n) => n.lift), [{ floorId: "F2", t: 0 }, { floorId: "F2", t: 1 }]);
  assert.equal(path[2].floorId, "F1");
});

test("going down walks the same stair head to foot", () => {
  const path = climb([node("b", "F2", 10, 0), node("a", "F1", 10, 0)], stairs, y, 4);
  assert.deepEqual(path.map((n) => n.id), ["b", "a^0", "a^1", "a"]);
  assert.ok(path[0].point[0] > 10 && path[3].point[0] < 10);
  assert.deepEqual(path.slice(1, 3).map((n) => n.lift?.t), [1, 0]);
});

test("two storeys in a row: the middle node twice, head of one and foot of the next; no prop keeps the hop", () => {
  const path = climb([node("a", "F1", 10, 0), node("b", "F2", 10, 0), node("c", "F3", 10, 0)], (f) => (f === "F2" ? [] : [box]), y, 4);
  assert.deepEqual(path.map((n) => n.id), ["a", "a^0", "a^1", "b", "c"]);
  assert.ok(near(path[4].point, [10, 0]), "F2 -> F3 has no prop: straight");
  const both = climb([node("a", "F1", 10, 0), node("b", "F2", 10, 0), node("c", "F3", 10, 0)], (f) => (f === "F3" ? [] : [box]), y, 4);
  assert.deepEqual(both.map((n) => n.id), ["a", "a^0", "a^1", "b", "b^", "b^0", "b^1", "c"]);
});

test("floorChanges: one per run of stair or elevator hops, not the walk in from outdoors", () => {
  const nodes = [node("o", "outdoor", 0, 0, "outdoor"), node("d", "F1", 1, 0, "door"), node("a", "F1", 10, 0), node("b", "F2", 10, 0),
    node("c", "F3", 10, 0), node("e", "F3", 12, 0, "corridor"), node("l", "F3", 14, 0, "elevator"), node("m", "F1", 14, 0, "elevator")];
  assert.deepEqual(floorChanges(nodes), [{ at: 2, end: 4, by: "stair" }, { at: 6, end: 7, by: "elevator" }]);
  assert.deepEqual(floorChanges(nodes.slice(0, 3)), []);
});

test("climbing: the segments up a stair's flights, not the corridor before it", () => {
  const path = climb([node("d", "F1", 0, 0, "door"), node("a", "F1", 10, 0), node("b", "F2", 10, 0), node("e", "F2", 20, 0, "door")], stairs, y, 4);
  assert.deepEqual(climbing(path), [2, 3, 4]); // a, a^0, a^1, b
});
