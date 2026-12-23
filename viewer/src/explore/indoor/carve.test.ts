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
  const { cfCarve, cfCarveRect, cfCarveY } = carveArea.uniforms;
  /** Red, green and blue of the map at world x, z. */
  function map(x: number, z: number) {
    const { x: x0, y: z0, z: w, w: d } = cfCarveRect.value, { data, width, height } = cfCarve.value!.image as { data: Uint8Array; width: number; height: number };
    const at = 4 * (Math.floor(((z - z0) / d) * height) * width + Math.floor(((x - x0) / w) * width));
    return [...data.slice(at, at + 3)];
  }
  const outline = Float32Array.of(0, 0, 9, 0, 9, 0, 9, 9, 9, 9, 0, 9, 0, 9, 0, 0);
  carve([{ id: "A/F01", outline, low: 1, high: 4, pit: [[[2, 2], [4, 2], [4, 4]]] }]);
  assert.deepEqual([map(1, 5), map(3.5, 2.5), map(9.04, 5), map(9.4, 5)], [[255, 0, 0], [255, 0, 255], [255, 0, 0], [0, 0, 0]]); // the wall too, not past it
  assert.deepEqual(cfCarveY.value.toArray(), [1, 4, 0, 0]);
  const at = (id: string, low: number, x = 0) => ({ id, outline: outline.map((v, i) => (i % 2 ? v : v + x)), low, high: low + 3, pit: [] });
  carve([at("A/F01", 1), at("B/F01", 1.5, 10), at("C/F01", 0.5, 20), at("A/F02", 5, 30)]); // the links' floors with the walked one, the one upstairs apart
  assert.deepEqual([5, 15, 25, 35].map((x) => map(x, 5)), [[255, 0, 0], [255, 0, 0], [255, 0, 0], [0, 255, 0]]);
  assert.deepEqual(cfCarveY.value.toArray(), [0.5, 4.5, 5, 8]);
  carve([]);
  assert.equal(cfCarve.value, null);
});
