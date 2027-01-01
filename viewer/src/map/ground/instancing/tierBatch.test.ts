import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { ladder, tierAt, tierBatch } from "./tierBatch.ts";

test("a tree steps down its level's ladder with distance, never past the last tier", () => {
  assert.deepEqual(ladder("high"), ["high", "medium", "low"]);
  assert.deepEqual(ladder("low"), ["low"]);
  const high = ladder("high");
  assert.deepEqual([0, 150, 151, 600, 601, 1e6].map((d) => tierAt(d, high)), [0, 0, 1, 1, 2, 2]);
  assert.deepEqual([0, 601, 1e6].map((d) => tierAt(d, ladder("medium"))), [0, 1, 1]);
  assert.equal(tierAt(1e6, ladder("low")), 0);
});

test("a shrub far from the eye is not drawn, a tree as far is, and the shrub comes back", () => {
  const at = { kind: 0, x: 0, y: 0, z: 0, turn: 0, size: 1 }, mat = new THREE.MeshBasicMaterial();
  const b = tierBatch([[new THREE.BoxGeometry(), new THREE.BoxGeometry()]], mat, [at, { ...at, off: 4 }], ["medium", "low"]);
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 5000);
  const drawn = (z: number) => {
    camera.position.z = z;
    camera.updateMatrixWorld();
    b.onBeforeRender({} as THREE.WebGLRenderer, new THREE.Scene(), camera, b.geometry, mat, null as unknown as THREE.Group);
    return [b.getVisibleAt(0), b.getVisibleAt(1)];
  };
  assert.deepEqual([drawn(400), drawn(500), drawn(400)], [[true, true], [true, false], [true, true]]);
});

test("a copy with an end of its own is gone past it, and never asks for a tier its kind has not", () => {
  const at = { kind: 0, x: 0, y: 0, z: 0, turn: 0, size: 1 }, mat = new THREE.MeshBasicMaterial();
  const b = tierBatch([[new THREE.BoxGeometry()], [new THREE.BoxGeometry(), new THREE.BoxGeometry()]], mat, [{ ...at, until: 50 }, { ...at, kind: 1 }], ["medium", "low"], { high: 10, medium: 20, low: Infinity, verylow: Infinity });
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 5000);
  const drawn = (z: number) => {
    camera.position.z = z;
    camera.updateMatrixWorld();
    b.onBeforeRender({} as THREE.WebGLRenderer, new THREE.Scene(), camera, b.geometry, mat, null as unknown as THREE.Group);
    return [b.getVisibleAt(0), b.getVisibleAt(1)];
  };
  assert.deepEqual([drawn(40), drawn(60), drawn(40)], [[true, true], [false, true], [true, true]]);
});
