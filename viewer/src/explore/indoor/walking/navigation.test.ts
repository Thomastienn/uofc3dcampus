import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { NavGraph, NavNode } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import type { PassageArea } from "../../links/passage";
import { navigation } from "./navigation.ts";

/** A horizontal hallway at z=-2. The same-floor door to the room and another directly above it
 *  are deliberately in the middle of a continuous wall, just as in the plans. */
function floor(rot: number | undefined = Math.PI, w?: number) {
  const id = "MS/F01", group = new THREE.Group();
  const shell = new THREE.Mesh();
  shell.name = "shell";
  shell.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(4 * 6 * 3), 3));
  group.add(shell);
  const f: BuiltFloor = {
    id, group, level: "1", y: 0, order: 1, x: { mpp: 1, origin: [0, 0] }, region: [-8, -4, 8, 6],
    rooms: [["103", 0, 3, "room"]],
    walls: new Float32Array([
      -8, 0, 8, 0, // partition
      -8, -4, 8, -4, 8, -4, 8, 6, 8, 6, -8, 6, -8, 6, -8, -4, // shell
    ]),
  };
  const node = (key: string, kind: NavNode["kind"], x: number, z: number): NavNode =>
    ({ id: key, floorId: id, kind, point: [x, z] });
  const graph: NavGraph = {
    nodes: [
      node("hall", "corridor", 0, -2), node("end", "corridor", 6, -2), node("room", "space", 0, 3),
      { ...node("door", "door", 0, 0), rot, w }, { ...node("above", "door", 4, 0), floorId: "MS/F02" },
      node("facade", "door", 0, 6), node("link", "corridor", 0, 7),
    ],
    edges: [["hall", "end"], ["hall", "door"], ["door", "room"]].map(([from, to]) =>
      ({ from, to, kind: "walk", accessible: true, meters: 3 })),
  };
  return { f, graph, ...navigation(f, graph) };
}

test("landing faces the long walk and keeps valid room centres and free map taps", () => {
  const { land } = floor();
  const spawn = land();
  assert.equal(spawn.z, -2);
  assert.ok(Math.abs(Math.cos(spawn.bearing)) < 1e-6);
  for (const p of [{ x: 0, z: 3 }, { x: 1, z: 2 }]) {
    const { x, z } = land(p);
    assert.deepEqual({ x, z }, p);
  }
  const edge = land({ x: 4, z: 0 });
  assert.ok(Math.abs(edge.z) > 0.25 && Math.hypot(4 - edge.x, edge.z) < 0.75);
  assert.ok(land({ x: 0, z: 6.5 }).z < 6);
});

test("a room opens a step inside its own door, looking in, even when its number sits by the corridor", () => {
  const { land } = floor();
  for (const at of [land({ x: 4, z: -0.05 }, "103"), land(undefined, "103")]) {
    assert.ok(Math.abs(at.x) < 1e-6);
    assert.ok(at.z > 0.5 && at.z < 2);
    assert.ok(Math.cos(at.bearing) < 0, "south, away from the door");
  }
});

test("asked for a stair whose middle lies under its steps, one stands by its door and faces it", () => {
  const { f, graph } = floor();
  graph.nodes.find(n => n.id === "room")!.kind = "stair";
  graph.nodes.push({ id: "nearer", floorId: f.id, kind: "corridor", point: [4.5, 3] });
  const { x, z, bearing } = navigation(f, graph, [[[-2, 1.5], [2, 1.5], [2, 5], [-2, 5]]]).land(undefined, "103");
  assert.deepEqual([x, z, bearing], [0, -2, Math.PI]);
});

test("a floor opens in the corridor by its stairs, not in the longer one of an office suite", () => {
  const { f, graph } = floor();
  const node = (id: string, kind: NavNode["kind"], x: number, z: number) => graph.nodes.push({ id, floorId: f.id, kind, point: [x, z] });
  node("stair", "stair", 7, -2);
  for (const x of [-7, -2, 3, 7]) node(`suite${x}`, "corridor", x, 4.5);
  graph.edges.push(...[["end", "stair"], ["suite-7", "suite-2"], ["suite-2", "suite3"], ["suite3", "suite7"]].map(([from, to]) =>
    ({ from, to, kind: "walk" as const, accessible: true, meters: 5 })));
  assert.equal(navigation(f, graph).land().z, -2);
});

test("a floor opens inside, not out on a bridge past its outline, which one can still ask for", () => {
  const { f, graph } = floor();
  graph.nodes.push({ id: "bridge", floorId: f.id, kind: "corridor", point: [0, 30] });
  graph.edges.push({ from: "link", to: "bridge", kind: "walk", accessible: true, meters: 23 });
  const areas: PassageArea[] = [{ kind: "corridor", ring: [[-2, 6.2], [2, 6.2], [2, 40], [-2, 40]], passage: true }];
  const { land } = navigation({ ...f, areas }, graph);
  assert.equal(land().z, -2);
  assert.equal(land({ x: 0, z: 25 }).z, 25);
});

test("a picked bearing is kept",() => assert.equal(floor().land({ x: 0, z: 3 }, undefined, 1.2).bearing, 1.2));

test("wall collisions slide and shorten the line of sight, except through a door", () => {
  const { world } = floor();
  const p = world.move(3, -2, 2, 4);
  assert.ok(Math.abs(p.x - 5) < 1e-6 && p.z < -0.25);
  assert.ok(world.move(0, 1, 0, 12).z < 6);
  assert.ok(world.boom(4, -2, 0, 4) < 0.5);
  assert.equal(world.boom(0, -2, 0, 4), 1);
});

test("the clipping path and physical gap agree for a drawn door and a double one", () => {
  const { door, world } = floor();
  assert.deepEqual(door({ x: 0, z: -1 }).map(n => n.id), ["hall", "door", "room"]);
  assert.deepEqual(door({ x: 4, z: 0 }), []);
  assert.ok(world.move(0, -2, 0, 4).z > 1.9);
  assert.ok(world.move(0.6, -2, 0, 4).z < 0);
  assert.ok(floor(Math.PI, 1.9).world.move(0.6, -2, 0, 4).z > 1.9);
});

test("a door the plan does not draw leaves the wall standing", () => {
  const { f, graph } = floor();
  delete graph.nodes.find(n => n.id === "door")!.rot;
  const { door, world } = navigation(f, graph);
  assert.ok(world.move(0, -2, 0, 4).z < 0);
  assert.deepEqual(door({ x: 0, z: -1 }), []);
});

test("a floor with no cached graph can still open at a labelled room", () => {
  const { f } = floor();
  const { land, door } = navigation(f, { nodes: [], edges: [] });
  assert.equal(land().z, 3);
  assert.deepEqual(door({ x: 0, z: 0 }), []);
});

test("one walks through the walls inside a building, but not out over an opening in its floor", () => {
  const { f, graph } = floor(), open: [number, number][] = [[2, 2], [5, 2], [5, 5], [2, 5]];
  const through = navigation(f, graph).hull.move(0, 3, 3, 0), stopped = navigation(f, graph, [], [], [open]);
  assert.ok(through.x > 2.9);
  assert.ok(stopped.hull.move(0, 3, 3, 0).x < 2);
  assert.ok(!stopped.clear(3, 3), "nor does one land there");
});
