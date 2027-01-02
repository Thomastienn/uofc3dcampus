import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { potted } from "./potted.ts";

const pot = () => {
  const colours = [[0.36, 0.48, 0.25], [0.6, 0.6, 0.6], [0.2, 0.14, 0.1]], g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(27), 3));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(colours.flatMap((c) => [...c, ...c, ...c])), 3));
  return g.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]);
};

test("on High a pot loses its modelled leaves and keeps its concrete and soil", () => {
  assert.deepEqual([...potted(pot(), true).index!.array], [3, 4, 5, 6, 7, 8]);
});

test("on the other levels only the leaves go darker", () => {
  const g = potted(pot(), false);
  assert.equal(g.index!.count, 9);
  assert.ok(g.attributes.color.getY(0) < 0.3);
  assert.ok(Math.abs(g.attributes.color.getY(3) - 0.6) < 1e-6);
});
