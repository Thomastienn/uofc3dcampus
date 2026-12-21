import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import type { BuiltFloor } from "../../campus/scene";
import { whereabouts } from "./where.ts";

const box = (x: number, z: number, X: number, Z: number): [number, number][] => [[x, z], [X, z], [X, Z], [x, Z]];
const node = (id: string, kind: NavNode["kind"], x: number, z: number, more: Partial<NavNode> = {}): NavNode =>
  ({ id, floorId: "MS/F02", kind, point: [x, z], ...more });
const edge = (from: string, to: string, meters: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", accessible: true, meters, ...more });

/** A corridor along z = 0 with rooms 211 and 212 on its two sides, a shaft, and two stairs: 1Y close by behind the wall, 2Y at the end. */
function floor() {
  const f = {
    id: "MS/F02",
    rooms: [["211", 2, -4, "r211"], ["212", 2, 4, "r212"], ["213", 18, 4, "r213"], ["210V", 0, 4, "shaft"], ["1Y", 0, -9, "s1"], ["2Y", 20, 0, "s2"], ["5W", 10, 4, "wc", 1]],
    areas: [{ id: "r211", label: "211", kind: "room", ring: box(0, -8, 6, -1.2) }, { id: "r212", label: "212", kind: "room", ring: box(1, 1.2, 6, 8) },
      { label: "210Z", kind: "corridor", ring: box(-2, -1, 18, 1) }, { kind: "washroom", ring: box(8, 1.2, 12, 6) }, { ring: box(-3, -12, 24, 12) }],
  } as unknown as BuiltFloor;
  const graph: NavGraph = {
    nodes: [node("c0", "corridor", 0, 0), node("c1", "corridor", 8, 0), node("c2", "corridor", 16, 0),
      node("d211", "door", 2, -1.1), node("d212", "door", 3, 1.1), node("d213", "door", 16, 1.1), node("dv", "door", 0, 1.1), node("dw", "door", 10, 1.1),
      node("r211", "space", 2, -4), node("r212", "space", 2, 4), node("r213", "space", 18, 4), node("shaft", "space", 0, 4), node("wc", "space", 10, 4),
      node("s1", "stair", 0, -9), node("s2", "stair", 20, 0),
      node("down", "stair", 20, 0, { floorId: "MS/F01" }), node("out", "exit", 26, 0, { floorId: "MS/F01" }), node("alarm", "exit", 1, 0, { out: "emergency" })],
    edges: [edge("c0", "c1", 8), edge("c1", "c2", 8), edge("c0", "d211", 2.3), edge("d211", "r211", 3), edge("c0", "d212", 3.2), edge("d212", "r212", 3),
      edge("c2", "d213", 1.1), edge("d213", "r213", 3), edge("c0", "dv", 1.1), edge("dv", "shaft", 3), edge("c1", "dw", 2.3), edge("dw", "wc", 3),
      edge("r211", "s1", 6, { locked: true }), edge("c2", "s2", 4), edge("s2", "down", 0, { kind: "stair", rise: -4 }), edge("down", "out", 6), edge("c0", "alarm", 1)],
  };
  return whereabouts(f, graph, { move: (x, z) => ({ x, z }), boom: (_x, z, _dx, dz) => (Math.abs(z + dz) < 1.05 && Math.abs(z) < 1 ? 1 : 0.2) });
}

test("the space at a point: a corridor by its next two rooms, a room, a nameless washroom, and nothing in a wall", () => {
  const { at } = floor();
  assert.deepEqual(at({ x: 0, z: 0 }), { name: "Corridor 210Z", by: "by 211 and 212" }); // not the shaft
  assert.deepEqual(at({ x: 17, z: 0 }), { name: "Corridor 210Z", by: "by 213" });
  assert.deepEqual(at({ x: 3, z: 4 }), { name: "Room 212", room: "212" });
  assert.deepEqual(at({ x: 9, z: 3 }), { name: "Washroom" });
  assert.equal(at({ x: 7, z: -5 }), null);
});

test("the nearest is by the walk: not the stairs behind a card door, and out by the floor below", () => {
  const near = Object.fromEntries(floor().nearest({ x: 0, z: 0 }).map((n) => [n.kind, n]));
  assert.deepEqual([near.stair.name, near.stair.metres, near.stair.by], ["Stairs 2Y", 20, undefined]);
  assert.deepEqual([near.washroom.name, near.washroom.metres], ["Washroom 5W", 13]);
  assert.deepEqual([near.exit.name, near.exit.metres, near.exit.floor, near.exit.by], ["Exit", 26, "MS/F01", "Stairs 2Y"]);
  assert.equal(near.elevator, undefined);
  const { x, z, bearing } = near.stair.stand;
  assert.deepEqual({ x, z }, { x: 16, z: 0 });
  assert.ok(Math.abs(bearing - Math.PI / 2) < 1e-9, "in the corridor, facing east to the stairs");
});

test("a large space without a number is the hall between the rooms, and a way out only counts as an exit", () => {
  const ring = box(0, 0, 40, 40), f = { id: "MS/F02", rooms: [], areas: [{ kind: "room", ring }] } as unknown as BuiltFloor;
  const graph: NavGraph = { nodes: [node("c", "corridor", 5, 5), node("out", "exit", 5, 0, { out: "exit" })], edges: [edge("c", "out", 5)] };
  const { at, nearest } = whereabouts(f, graph, { move: (x, z) => ({ x, z }), boom: () => 1 });
  assert.equal(at({ x: 5, z: 5 })?.name, "Corridor");
  assert.deepEqual(nearest({ x: 5, z: 5 }).map((n) => n.kind), ["exit"]);
});
