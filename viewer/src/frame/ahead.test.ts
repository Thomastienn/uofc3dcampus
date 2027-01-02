import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { throwers } from "./ahead.ts";

const mesh = (m: THREE.Material, more: object = {}) => Object.assign(new THREE.Mesh(new THREE.BoxGeometry(), m), { castShadow: true }, more);

test("one of each kind that throws shadows, its faces turned as three turns them", () => {
  const wall = new THREE.MeshStandardMaterial(), pane = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), own = new THREE.MeshDepthMaterial();
  const leaf = new THREE.MeshStandardMaterial({ map: new THREE.Texture(), alphaTest: 0.5, shadowSide: THREE.DoubleSide });
  const all = [mesh(wall), mesh(wall), mesh(pane), mesh(wall, { castShadow: false, name: "flat" }), mesh(leaf), mesh(wall, { customDepthMaterial: own })];
  const looks = throwers(new THREE.Scene().add(...all)) as [THREE.Object3D, THREE.MeshDepthMaterial][];
  assert.deepEqual(looks.map(([o]) => all.findIndex((a) => a === o)), [0, 2, 4, 5]);
  assert.deepEqual(looks.map(([, m]) => m.side), [THREE.BackSide, THREE.DoubleSide, THREE.DoubleSide, THREE.BackSide]);
  assert.deepEqual([looks[2][1].map, looks[2][1].alphaTest], [leaf.map, 0.5]);
  assert.equal(Object.getPrototypeOf(looks[3][1]), own);
  assert.equal(own.side, THREE.FrontSide, "the material itself is left as it is");
});
