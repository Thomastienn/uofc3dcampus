import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { waterIn, waterNear } from "./water.ts";

const POND = [170, 211, 223], LAWN = [176, 208, 150], ACCESSIBLE = [70, 110, 190]; // 0..255; the last a parking space's paint
const pos = new Int16Array([-32767, 0, 0, 0, 0, 32767, 32767, 0, 0]);

test("the box holds the water corners alone", () => {
  const box = waterIn(pos, new Uint8Array([...LAWN, ...POND, ...POND]))!;
  assert.deepEqual([box.min.toArray(), box.max.toArray()], [[0, 0, 0], [1, 0, 1]]);
  assert.equal(waterIn(pos, new Uint8Array([...LAWN, ...LAWN, ...ACCESSIBLE])), null);
});

test("water counts while it may show: ahead, a little past the edge of the view, not behind, hidden or far off", () => {
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 1, 20000), group = new THREE.Group(), pool = new THREE.Object3D();
  pool.userData.water = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 0, 1));
  pool.scale.setScalar(20);
  group.add(pool);
  camera.position.set(0, 10, 300);
  const near = (turn = 0) => (camera.rotation.set(0, turn, 0), camera.updateMatrixWorld(), group.updateMatrixWorld(), waterNear([pool], camera));
  assert.equal(near(), true);
  assert.equal(near(0.75), true); // 43 degrees aside: the view ends at 36
  assert.equal(near(Math.PI), false);
  group.visible = false;
  assert.equal(near(), false);
  group.visible = true;
  group.position.z = -6000;
  assert.equal(near(), false);
});
