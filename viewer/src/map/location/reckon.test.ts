import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import { nearestNode, reckoner, reckonGraph, STEP_M } from "./reckon.ts";

// Floor F1: a corridor east from the door x at (0, 0), a node every 2 m to c10 at (20, 0). A crossing at c5 (10, 0):
// north to n3 (10, -6) and on to a stair at (10, -8), south to s2 (10, 4). c10 is a T: north t2, south u1.
// c7 is drawn twice at one point (the real graphs have such pairs). The stair goes up to F2, where m1 and m2 lead back south.
function graph(): NavGraph {
  const nodes: NavNode[] = [], edges: NavEdge[] = [];
  const node = (id: string, x: number, z: number, kind: NavNode["kind"] = "corridor", floorId = "T/F1") => nodes.push({ id, floorId, point: [x, z], kind });
  const walk = (...ids: string[]) => ids.slice(1).forEach((to, i) => edges.push({ from: ids[i], to, kind: "walk", meters: 2, accessible: true }));
  node("x", 0, 0, "exit");
  for (let i = 1; i <= 10; i++) node(`c${i}`, 2 * i, 0);
  node("c7b", 14, 0);
  walk("x", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c7b", "c8", "c9", "c10");
  [1, 2, 3].forEach((i) => node(`n${i}`, 10, -2 * i));
  [1, 2].forEach((i) => (node(`s${i}`, 10, 2 * i), node(`t${i}`, 20, -2 * i)));
  node("u1", 20, 2);
  node("st1", 10, -8, "stair");
  walk("c5", "n1", "n2", "n3", "st1");
  walk("c5", "s1", "s2");
  walk("c10", "t1", "t2");
  walk("c10", "u1");
  node("st2", 10, -8, "stair", "T/F2");
  node("m1", 10, -6, "corridor", "T/F2");
  node("m2", 10, -4, "corridor", "T/F2");
  walk("st2", "m1", "m2");
  edges.push({ from: "st1", to: "st2", kind: "stair", meters: 1, accessible: false, rise: 4 });
  edges.push({ from: "c10", to: "OTHER/F1/a", kind: "walk", meters: 3, accessible: true }); // into the next building: not in this graph
  edges.push({ from: "s2", to: "u1", kind: "walk", meters: 10, accessible: true, cut: true }); // straight over open floor: no corridor to follow
  return { nodes, edges };
}
const g = reckonGraph(graph());
const near = (got: { x: number; z: number } | null, x: number, z: number) =>
  assert.ok(got && Math.hypot(got.x - x, got.z - z) < 0.01, `${got && [got.x.toFixed(2), got.z.toFixed(2)]} is not ${[x, z]}`);
/** n steps with the gyro yaw held at `yaw` (counter-clockwise from above: a left turn adds). */
function walk(r: ReturnType<typeof reckoner>, n: number, yaw = 0, compass: number | null = null) {
  let s = r.spot();
  for (let i = 0; i < n; i++) s = r.step(yaw, compass);
  return s;
}
function fromDoor() {
  const r = reckoner(g);
  near(r.start("x"), 0, 0);
  return r;
}

test("from the door, steps walk the corridor in, and the error radius grows with the walk", () => {
  const r = fromDoor(), s = walk(r, 10)!;
  near(s, 10 * STEP_M, 0);
  assert.equal(s.floorId, "T/F1");
  assert.ok(Math.abs(s.accuracy - (2 + 0.05 * 7)) < 1e-9);
  assert.equal(reckoner(g).start("nope"), null);
  assert.equal(reckoner(g).step(0, 0), null); // not started
});

test("a turn before the counted steps reach the crossing snaps the spot to it", () => {
  const r = fromDoor();
  near(walk(r, 12), 8.4, 0); // the walker is really at the crossing: steps were longer than 0.7 m
  near(walk(r, 1, 90), 10, -STEP_M); // left turn: north from c5
  near(walk(r, 4, 90), 10, -5 * STEP_M);
});

test("past the end of a corridor it waits at the T, then takes the turn; a doubled node is walked through", () => {
  const r = fromDoor();
  near(walk(r, 32), 20, 0); // 22.4 m of steps along a 20 m corridor
  near(walk(r, 4, -90), 20, 2); // right turn: south to u1, a dead end, where it waits again
  near(walk(r, 3, -270), 20, 2 - 3 * STEP_M); // about turn: back north through c10 towards t1
});

test("turning back walks the same edge the other way", () => {
  const r = fromDoor();
  near(walk(r, 5), 3.5, 0);
  near(walk(r, 1, 180), 2.8, 0);
});

test("with no edge the way the walker heads, the spot waits, then gives up", () => {
  const r = fromDoor();
  walk(r, 5);
  const s = walk(r, 3, 90)!; // north at 3.5 m: the crossing is 6.5 m on, out of reach
  near(s, 3.5, 0);
  assert.ok(Math.abs(s.accuracy - (2 + 0.05 * 8 * STEP_M + 3 * STEP_M)) < 1e-9); // the steps it could not place widen the radius
  near(walk(r, 2, 0), 4.9, 0); // facing along the corridor again: on it goes
  assert.equal(walk(r, 22, 90), null);
  assert.equal(r.spot(), null);
});

test("at a crossing with the bearing unknown, the compass picks the edge; without one the spot waits", () => {
  const r = reckoner(g);
  r.start("c5");
  near(walk(r, 2, 0, null), 10, 0);
  near(walk(r, 1, 0, 20), 10, -STEP_M); // compass 20 degrees: the north edge is nearest
  near(walk(r, 1, -90, 200), 10.7, 0); // the compass is not asked again: a right turn from north is east, back through c5
});

test("a stair moves the spot to its end on the new floor, and the first step walks out of it", () => {
  const r = reckoner(g);
  r.start("n2");
  const s = r.climb("T/F2", "stair")!;
  near(s, 10, -8);
  assert.deepEqual([s.floorId, s.accuracy], ["T/F2", 5]);
  near(walk(r, 1, 0), 10, -8 + STEP_M);
  assert.equal(r.climb("T/F1", "elevator"), null); // no elevator near: the spot stays
  assert.equal(r.climb("T/F1", "stair", 0.5), null); // the stair is 0.7 m off
  near(r.spot(), 10, -8 + STEP_M);
  assert.equal(r.start("m2", 9)!.accuracy, 9);
});

test("stair steps at the stair's node do not count as lost; a stair bout on the same floor re-anchors there", () => {
  const r = reckoner(g);
  r.start("c5");
  walk(r, 1, 0, 0);
  near(walk(r, 40, 0), 10, -8); // 12 steps reach the stair, the rest climb it
  near(r.climb("T/F1", "stair"), 10, -8);
});

test("nearestNode finds the node on that floor, within the limit", () => {
  assert.equal(nearestNode(g, "T/F1", 10.4, -7.5), "st1");
  assert.equal(nearestNode(g, "T/F2", 10.4, -7.5), "st2");
  assert.equal(nearestNode(g, "T/F1", 100, 100, 20), null);
});
