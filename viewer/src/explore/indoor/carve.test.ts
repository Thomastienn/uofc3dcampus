import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { surface } from "../../life/hooks.ts";
import { carve, carveArea, carved, cutOut, indoorModel } from "./carve.ts";

/** The fragment shader of m, from three's own `lib`, after its edits. */
function shader(m: THREE.Material, lib: "lambert" | "shadow") {
  const s = { ...THREE.ShaderLib[lib], uniforms: {} } as unknown as THREE.WebGLProgramParametersWithUniforms;
  m.onBeforeCompile(s, null as unknown as THREE.WebGLRenderer);
  return s.fragmentShader;
}
const CUT = "if (cfCarved(vLifeW.xz)) discard;";

test("what stands outdoors is cut out of the floors walked; buildings and room models are not", () => {
  const tree = surface(new THREE.MeshLambertMaterial()), building = surface(new THREE.MeshLambertMaterial()), chair = surface(new THREE.MeshLambertMaterial());
  carved(building);
  indoorModel(chair);
  assert.ok(shader(tree, "lambert").includes(CUT));
  assert.ok(!shader(building, "lambert").includes(CUT));
  assert.ok(!shader(chair, "lambert").includes(CUT));
  assert.equal(new Set([tree, building, chair].map((m) => m.customProgramCacheKey())).size, 3); // else three hands one the other's program
  const shadow = new THREE.ShadowMaterial();
  cutOut(shadow);
  assert.ok(shader(shadow, "shadow").includes(CUT));
});

test("a pit is cut out of the ground alone, a storey out of the buildings too", () => {
  const fills: string[] = [];
  const c = { fillStyle: "", setTransform() {}, stroke() {}, beginPath() {}, lineTo() {}, fill() { fills.push(this.fillStyle); } };
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => c }) }, Path2D: class { moveTo() {} lineTo() {} } });
  const outline = Float32Array.of(0, 0, 9, 0, 9, 0, 9, 9, 9, 9, 0, 9, 0, 9, 0, 0);
  carve([{ id: "A/F01", outline, low: 1, high: 4, pit: [[[2, 2], [4, 2], [4, 4]]] }]);
  assert.deepEqual(fills, ["#ff0000", "#0000ff"]);
  assert.deepEqual(carveArea.uniforms.cfCarveY.value.toArray(), [1, 4, 0, 0]);
  carve([]);
  assert.equal(carveArea.uniforms.cfCarve.value, null);
});
