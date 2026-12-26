import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { farTier } from "./farTier.ts";

test("near copies draw the fleet's own model, far ones the plain one, each in its colour, and hidden ones not at all", () => {
  const im = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 3), far = new THREE.BufferGeometry();
  im.setMatrixAt(0, new THREE.Matrix4().makeTranslation(500, 0, 0));
  im.setMatrixAt(1, new THREE.Matrix4().makeTranslation(10, 0, 0));
  im.setMatrixAt(2, new THREE.Matrix4().makeScale(0, 0, 0));
  im.setColorAt(0, new THREE.Color(1, 0, 0));
  im.setColorAt(1, new THREE.Color(0, 1, 0));
  im.setColorAt(2, new THREE.Color(0, 0, 1));
  farTier(im, far, 100);
  const [near, rest] = im.children as THREE.InstancedMesh[], x = (m: THREE.InstancedMesh) => m.instanceMatrix.array[12];
  im.userData.sort(new THREE.Vector3());
  assert.deepEqual([near.count, rest.count, x(near), x(rest), rest.geometry === far], [1, 1, 10, 500, true]);
  assert.deepEqual([...near.instanceColor!.array.slice(0, 3)], [0, 1, 0]);
  im.userData.sort(new THREE.Vector3(500, 0, 0)); // the camera moved over: they swap
  assert.deepEqual([x(near), x(rest)], [500, 10]);
  const better = new THREE.BufferGeometry();
  im.geometry = better;
  im.userData.sort(new THREE.Vector3());
  assert.equal(near.geometry, better);
  const fine = (im.userData.fine = new THREE.BufferGeometry());
  im.userData.sort(new THREE.Vector3());
  const close = im.children[2] as THREE.InstancedMesh;
  assert.deepEqual([near.count, rest.count, close.count, x(close), close.geometry === fine], [0, 1, 1, 10, true]);
});
