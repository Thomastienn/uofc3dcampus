import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { NavGraph } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import { decorate } from "./decor.ts";
import { doorSigns } from "./roomSigns.ts";
import { slabPlan } from "./slabs.ts";

test("floor slabs follow disjoint wings and leave courtyards open", () => {
  const walls = new Float32Array([
    1, 0, 1, 5, // partition
    0, 0, 6, 0, 6, 0, 6, 6, 6, 6, 0, 6, 0, 6, 0, 0,
    2, 2, 4, 2, 4, 2, 4, 4, 4, 4, 2, 4, 2, 4, 2, 2,
    8, 0, 9, 0, 9, 0, 9, 1, 9, 1, 8, 1, 8, 1, 8, 0,
  ]);
  const plan = slabPlan(walls, 4);
  const area = plan.triangles.reduce((sum, [[x, y], [a, b], [c, d]]) =>
    sum + Math.abs((a - x) * (d - y) - (b - y) * (c - x)) / 2, 0);
  assert.equal(area, 36 - 4 + 1);
  assert.deepEqual(plan.surround, []);
});

test("scanned plans use traced bounds, leaving untraced floors untouched", () => {
  const trace = new Float32Array([-3, 4, 2, 4, 2, 4, 2, 7]);
  const { surround } = slabPlan(trace, trace.length);
  assert.deepEqual(surround, [[-3, 4], [2, 4], [2, 7], [-3, 7]]);
  const f = floor();
  const scan = new THREE.Mesh();
  f.group.add(scan);
  const decor = decorate(f, { nodes: [], edges: [] });
  decor.dispose();
  assert.equal(f.group.children[0], scan);
  assert.equal(scan.visible, true);
});

function floor(): BuiltFloor {
  return { id: "MS/F02", group: new THREE.Group(), level: "2", y: 4, order: 2,
    x: { mpp: 1, origin: [0, 0] }, region: [0, 0, 4, 4], rooms: [["203A", 2, 2, "room"]] };
}

test("only the current floor's drawn room-to-corridor doors have signs", () => {
  const f = floor();
  const graph: NavGraph = {
    nodes: ["drawn", "guessed", "other", "private"].map((id) => ({
      id, kind: "door", point: [4, 2], floorId: id === "other" ? "MS/F03" : f.id, rot: id === "guessed" ? undefined : Math.PI / 2,
    })),
    edges: ["drawn", "drawn", "guessed", "other", "private"].map((to) => ({
      from: "room", to, kind: "walk", accessible: true, meters: 1, room: to === "private" ? true : undefined,
    })),
  };
  const signs = doorSigns(f, graph);
  assert.equal(signs.length, 1);
  assert.equal(signs[0].text, "203A");
  assert.ok(signs[0].x > 4);
  assert.equal(signs[0].z, 2);
});

test("a tall space is cut from the ceiling but not the floor", () => {
  const walls = new Float32Array([0, 0, 10, 0, 10, 0, 10, 6, 10, 6, 0, 6, 0, 6, 0, 0]);
  const area = (tris: [number, number][][]) => tris.reduce((sum, [[x, y], [a, b], [c, d]]) =>
    sum + Math.abs((a - x) * (d - y) - (b - y) * (c - x)) / 2, 0);
  const plan = slabPlan(walls, 0, [[[0.02, 0.02], [4, 0.02], [4, 5.98], [0.02, 5.98]]]);
  assert.equal(area(plan.triangles), 60);
  assert.ok(Math.abs(area(plan.ceiling) - (60 - 3.98 * 5.96)) < 1e-9);
});
