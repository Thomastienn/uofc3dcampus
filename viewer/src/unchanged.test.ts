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

test("the draw lists are three's own, as the camera, an instance's place and its geometry change", () => {
  const make = () => {
    const b = new THREE.BatchedMesh(300, 200, 200, new THREE.MeshBasicMaterial());
    const geos = [new THREE.PlaneGeometry(1, 1), new THREE.BoxGeometry(4, 9, 2)].map((g) => b.addGeometry(g)), m = new THREE.Matrix4();
    for (let i = 0; i < 300; i++) b.setMatrixAt(b.addInstance(geos[i % 2]), m.makeRotationY(i).scale(new THREE.Vector3(1, 1 + (i % 3), 1)).setPosition((i * 37) % 211 - 100, 0, (i * 53) % 197 - 100));
    b.position.set(5, 0, -3);
    b.updateMatrixWorld();
    return { b, geos };
  };
  const { b: ours, geos } = make(), { b: threes } = make(), camera = new THREE.PerspectiveCamera(45, 1.5, 1, 500), m = new THREE.Matrix4();
  cullOnChange(ours);
  const draw = (b: any) => (b.onBeforeRender({}, null, camera, b.geometry, b.material, null), [...Array(b._multiDrawCount).keys()].map((k) => [b._indirectTexture.image.data[k], b._multiDrawStarts[k], b._multiDrawCounts[k]]));
  let drawn = 0;
  const one = new THREE.BatchedMesh(1, 8, 12, new THREE.MeshBasicMaterial());
  one.addInstance(one.addGeometry(new THREE.PlaneGeometry()));
  cullOnChange(one);
  camera.position.z = 5;
  camera.updateMatrixWorld();
  assert.equal(draw(one).length, 1);
  assert.equal((one as any)._indirectTexture.version, 1, "a lone instance's list reaches the GPU, though it is the zeros the texture starts with");
  for (let k = 0; k < 40; k++) {
    for (const b of [ours, threes]) {
      if (k % 4 === 1) b.setMatrixAt(k, m.makeTranslation(k, 0, 0));
      if (k % 4 === 2) b.setGeometryIdAt(k, geos[(k >> 2) % 2]);
      if (k % 4 === 3) b.setVisibleAt(k, false);
      b.sortObjects = k % 5 > 1;
      (b.material as THREE.Material).transparent = k % 5 === 4;
    }
    camera.position.set(90 * Math.sin(k), 30, 90 * Math.cos(k));
    camera.lookAt(k, 0, 0);
    camera.updateMatrixWorld();
    const list = draw(ours);
    assert.deepEqual(list, draw(threes), `view ${k}`);
    drawn += list.length;
  }
  assert.ok(drawn > 1000 && drawn < 40 * 290, "the views cull some and keep some");
});
