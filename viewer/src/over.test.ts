import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { overlays } from "./over.ts";

test("only what is drawn over the scene and shows is left out, and it is back afterwards", () => {
  const scene = new THREE.Scene(), hidden = new THREE.Group(), mesh = (depthTest: boolean) => new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ depthTest }));
  const wall = mesh(true), route = mesh(false), off = mesh(false), later = mesh(false);
  hidden.visible = false;
  hidden.add(off);
  scene.add(wall, route, hidden);
  const over = overlays(scene), drawn: THREE.Object3D[][] = [];
  const renderer = { autoClear: true, render: (s: THREE.Scene) => drawn.push([...s.children]) } as unknown as THREE.WebGLRenderer;
  over.without(() => assert.deepEqual([wall, route, off].map((o) => o.visible), [true, false, true]));
  over.draw(renderer, null!);
  assert.deepEqual(drawn.pop(), [route]);
  assert.deepEqual([route.visible, route.parent, renderer.autoClear], [true, scene, true]);
  scene.add(later);
  route.visible = false;
  over.without(() => {});
  over.draw(renderer, null!);
  assert.deepEqual(drawn.pop(), [later]);
  assert.equal(route.visible, false);
  const line = Object.assign(mesh(true), { isLineSegments2: true }); // Explore's route, which goes behind walls, then the map's
  scene.add(line);
  over.without(() => assert.equal(line.visible, true));
  (line.material as THREE.Material).depthTest = false;
  over.without(() => assert.equal(line.visible, false));
});
