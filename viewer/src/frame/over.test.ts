import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { moves, overlays } from "./over.ts";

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

test("rain and headlight mark the picture's alpha, in their own colours, and only for that picture", () => {
  const scene = new THREE.Scene(), of = (o: THREE.MaterialParameters, layer: number) => {
    const m = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ transparent: true, ...o }));
    m.layers.set(layer);
    scene.add(m);
    return m.material as THREE.Material;
  };
  const rain = of({ depthWrite: false }, 1), light = of({ depthWrite: false, blending: THREE.AdditiveBlending }, 1), pane = of({ depthWrite: false }, 0);
  const over = overlays(scene), dst = (m: THREE.Material) => (m.blending === THREE.CustomBlending ? m.blendDst : null);
  over.without(() => assert.deepEqual([rain, light, pane].map(dst), [THREE.OneMinusSrcAlphaFactor, THREE.OneFactor, null]));
  assert.deepEqual([rain, light].map((m) => m.blending), [THREE.NormalBlending, THREE.AdditiveBlending]);
});

test("cars and birds move about, what else keeps out of the contact shading may stand still", () => {
  const fleet = new THREE.InstancedMesh(undefined, undefined, 1), snowbank = new THREE.Mesh();
  fleet.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (const o of [fleet, snowbank]) o.layers.set(1);
  assert.deepEqual([fleet, snowbank].map(moves), [true, false]);
});
