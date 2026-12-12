import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { NavGraph, NavNode } from "../../../../schema/floorplan";
import type { BuiltFloor } from "../../campus/scene";
import { navigation } from "./navigation.ts";

/** A horizontal hallway at z=-2. The same-floor door to the room and another directly above it
 *  are deliberately in the middle of a continuous wall, just as in the plans. */
function floor(rot?: number, w?: number) {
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

test("an offset room number belongs to its room even when a corridor node is closer", () => {
  const { land } = floor();
  const at = land({ x: 4, z: -0.05 }, "103");
  assert.equal(at.x, 0);
  assert.equal(at.z, 3);
  assert.equal(land(undefined, "103").z, 3);
});

test("wall collisions slide and retract the camera, including the facade at a door", () => {
  const { world, chase } = floor();
  const p = world.move(3, -2, 2, 4);
  assert.ok(Math.abs(p.x - 5) < 1e-6 && p.z < -0.25);
  assert.ok(world.move(0, 1, 0, 12).z < 6);
  assert.ok(world.boom(4, -2, 0, 4) < 0.5);
  assert.equal(world.boom(0, -2, 0, 4), 1);
  assert.ok(chase.boom(0, -2, 0, 4) < 0.5);
});

test("the clipping path and physical gap agree for an inferred door and a drawn double door", () => {
  const { door, world } = floor();
  assert.deepEqual(door({ x: 0, z: -1 }).map(n => n.id), ["hall", "door", "room"]);
  assert.deepEqual(door({ x: 4, z: 0 }), []);
  assert.ok(world.move(0, -2, 0, 4).z > 1.9);
  assert.ok(world.move(0.6, -2, 0, 4).z < 0);
  assert.ok(floor(Math.PI, 1.9).world.move(0.6, -2, 0, 4).z > 1.9);
});

test("an oblique graph link opens both faces of a partition without editing the graph", () => {
  const { f, graph } = floor();
  f.walls = new Float32Array([-8, 0.26, 8, 0.26, ...f.walls!]);
  graph.nodes.find(n => n.id === "room")!.point = [6, 3];
  const nav = navigation(f, graph);
  const cut = nav.door({ x: 0, z: 0 }).find(n => n.kind === "door")!;
  assert.ok(Math.abs(cut.point[1] - 0.13) < 1e-5);
  assert.ok(nav.world.move(0, -2, 0, 4).z > 1.9);
  assert.deepEqual(graph.nodes.find(n => n.id === "door")!.point, [0, 0]);
});

test("a floor with no cached graph can still open at a labelled room", () => {
  const { f } = floor();
  const { land, door } = navigation(f, { nodes: [], edges: [] });
  assert.equal(land().z, 3);
  assert.deepEqual(door({ x: 0, z: 0 }), []);
});
