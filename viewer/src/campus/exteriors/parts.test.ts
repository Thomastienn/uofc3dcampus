import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { largestFirst, seen } from "./parts.ts";

test("a small part goes last and is left out from far off, the building never", () => {
  const rail = new THREE.BoxGeometry(0.1, 0.1, 1).translate(9, 0, 0), wall = new THREE.BoxGeometry(10, 10, 10); // 0.42 m2 and 600 m2 of surface
  const g = mergeGeometries([rail, wall]), n = g.index!.count, corners = () => [...g.index!.array].sort((a, b) => a - b), before = corners();
  const left = largestFirst(g);
  assert.deepEqual(corners(), before, "the same triangles");
  assert.ok([...g.index!.array].slice(0, 36).every((v) => v >= 24), "the wall's come first");
  const drawn = (px: number) => seen(left, n, px);
  assert.equal(drawn(0.02), n);
  assert.equal(drawn(0.5), n, "0.25 m2 a pixel: the rail still shows");
  assert.equal(drawn(0.8), 36);
  assert.equal(drawn(50), 36);
  assert.equal(drawn(-3), n, "from inside the building's bounds");
});
