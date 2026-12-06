import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import "../../unchanged.ts";
import { shelter } from "./shelter.ts";

test("a model added since the last frame keeps its parts where it was placed", () => {
  // as exterior.ts places a loaded .glb: the loader already worked out its world matrices, then it moves and is frozen
  const part = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10)), root = new THREE.Group().add(part);
  root.updateMatrixWorld();
  root.position.set(100, 0, 50);
  root.traverse((c) => (c.updateMatrix(), (c.matrixAutoUpdate = false)));
  const scene = new THREE.Scene();
  scene.updateMatrixWorld(); // a frame already drawn
  scene.add(root);
  shelter([root], 500);
  scene.updateMatrixWorld();
  assert.deepEqual(part.matrixWorld.elements.slice(12, 15), [100, 0, 50]);
});
