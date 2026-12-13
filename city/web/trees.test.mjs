// Run: node --test city/web/
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { grid, sees } from "./src/trees.js";
import { rng } from "./src/treekit.js";

test("trees taken by the square are the trees a test of each one takes", () => {
  const r = rng(1), n = 20000, pos = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) pos.set([(r() - 0.5) * 8000, (r() - 0.5) * 8000, r() * 150, 1 + r() * 14], i * 4);
  const cells = grid(pos), seen = [0, 0, 0];
  assert.equal(cells.reduce((a, b) => a + b.trees.length, 0), n);
  for (let k = 0; k < 60; k++) {
    const cam = new THREE.PerspectiveCamera(10 + r() * 80, 1.6, 0.5, 200000);
    cam.position.set((r() - 0.5) * 6000, (r() - 0.5) * 6000, 2 + r() * 3000);
    cam.lookAt((r() - 0.5) * 6000, (r() - 0.5) * 6000, 0);
    cam.updateMatrixWorld();
    const { planes } = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const takes = (i) => planes.every((p) => p.normal.x * pos[i * 4] + p.normal.y * pos[i * 4 + 1] + p.normal.z * pos[i * 4 + 2] + p.constant > -pos[i * 4 + 3]);
    for (const b of cells) {
      const s = sees(planes, b);
      seen[s]++;
      if (s !== 1) assert(b.trees.every((i) => takes(i) === (s === 2)));
    }
  }
  assert(seen.every((c) => c > 100));
});
