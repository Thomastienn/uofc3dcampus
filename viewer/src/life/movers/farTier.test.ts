import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { farTier } from "./farTier.ts";

/** The sphere round each model is its place alone. */
const model = () => Object.assign(new THREE.BufferGeometry(), { boundingSphere: new THREE.Sphere(new THREE.Vector3(), 1) });
const fleet = (...at: [number, number, number][]) => {
  const im = new THREE.InstancedMesh(model(), new THREE.MeshBasicMaterial(), at.length);
  at.forEach((p, i) => im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...p)));
  return im;
};
const x = (m: THREE.InstancedMesh) => m.instanceMatrix.array[12];

test("near copies draw the fleet's own model, far ones the plain one, each in its colour, and hidden ones not at all", () => {
  const im = fleet([500, 0, 0], [10, 0, 0], [0, 0, 0]), far = model(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 5000), group = new THREE.Group().add(im);
  im.setMatrixAt(2, new THREE.Matrix4().makeScale(0, 0, 0));
  im.setColorAt(0, new THREE.Color(1, 0, 0));
  im.setColorAt(1, new THREE.Color(0, 1, 0));
  im.setColorAt(2, new THREE.Color(0, 0, 1));
  farTier(im, far, 100, camera);
  const [near, rest, close] = im.children as THREE.InstancedMesh[];
  const sort = (from: number, to: number) => (camera.position.set(from, 0, 0), camera.lookAt(to, 0, 0), group.updateMatrixWorld());
  sort(-20, 0);
  assert.deepEqual([near.count, rest.count, x(near), x(rest), rest.geometry === far], [1, 1, 10, 500, true]);
  assert.deepEqual([...near.instanceColor!.array.slice(0, 3)], [0, 1, 0]);
  sort(520, 0); // the camera moved over: they swap
  assert.deepEqual([x(near), x(rest)], [500, 10]);
  const better = (im.geometry = model());
  sort(-20, 0);
  assert.equal(near.geometry, better);
  const fine = (im.userData.fine = model());
  sort(-20, 0);
  assert.deepEqual([near.visible, rest.count, close.count, x(close), close.geometry === fine], [false, 1, 1, 10, true]);
});

test("copies out of the camera's view are left out, but not one whose far end reaches in", () => {
  const im = fleet([0, 0, -50], [0, 0, 50], [60, 0, -50]), camera = new THREE.PerspectiveCamera(90, 1, 0.1, 5000), group = new THREE.Group().add(im);
  im.geometry.boundingSphere!.center.x = -10; // 8 m short of its place to 12 m: the view ends at x 50
  farTier(im, model(), 100, camera);
  group.updateMatrixWorld();
  const [near] = im.children as THREE.InstancedMesh[];
  assert.deepEqual([near.count, x(near), near.instanceMatrix.array[28]], [2, 0, 60]);
  camera.rotation.y = Math.PI;
  group.updateMatrixWorld();
  assert.deepEqual([near.count, near.instanceMatrix.array[14]], [1, 50]);
});
