import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { cullOnChange } from "./unchanged.ts";

test("world matrices follow moves and reparenting though unchanged objects are not recomposed", () => {
  const scene = new THREE.Scene(), a = new THREE.Group(), b = new THREE.Group(), child = new THREE.Object3D();
  const x = () => child.matrixWorld.elements[12];
  a.position.x = 10;
  b.position.x = 50;
  scene.add(a, b);
  a.add(child);
  scene.updateMatrixWorld();
  assert.equal(x(), 10);
  a.position.x = 20; // the parent moves
  scene.updateMatrixWorld();
  assert.equal(x(), 20);
  b.add(child); // neither moved: only the parent changed
  scene.updateMatrixWorld();
  assert.equal(x(), 50);
  const fixed = Object.assign(new THREE.Object3D(), { matrixAutoUpdate: false }); // added after its parent last moved
  b.add(fixed);
  scene.updateMatrixWorld();
  assert.equal(fixed.matrixWorld.elements[12], 50);
});

test("a batch culls again only when the view, an instance or the sort order changed", () => {
  const b = new THREE.BatchedMesh(2, 8, 12, new THREE.MeshBasicMaterial());
  const id = b.addInstance(b.addGeometry(new THREE.PlaneGeometry()));
  let n = 0;
  b.onBeforeRender = () => void n++;
  b.onBeforeShadow = () => {};
  cullOnChange(b);
  const camera = new THREE.PerspectiveCamera(), clear = new THREE.MeshBasicMaterial({ transparent: true });
  const render = (m = b.material as THREE.Material) => (b.onBeforeRender(null!, null!, camera, null!, m, null!), ((b as any)._visibilityChanged = false), n);
  assert.equal(render(), 1);
  assert.equal(render(), 1); // same view
  camera.position.x = 1;
  camera.updateMatrixWorld();
  assert.equal(render(), 2);
  b.setMatrixAt(id, new THREE.Matrix4());
  assert.equal(render(), 3);
  b.setVisibleAt(id, false);
  assert.equal(render(), 4);
  assert.equal(render(clear), 5);
  assert.equal(render(clear), 5);
  // a shadow pass overwrites BatchedMesh draw lists with shadowCamera's frustum, so the next main render must recull
  b.onBeforeShadow(null!, null!, camera, new THREE.OrthographicCamera(), null!, null!, null!);
  assert.equal(render(clear), 6);
});
