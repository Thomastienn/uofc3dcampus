import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { reflectSky } from "./sky.ts";

test("reflections sample the sky, diffuse light the scene environment", () => {
  const s = { fragmentShader: "#include <envmap_physical_pars_fragment>", uniforms: {} } as unknown as THREE.WebGLProgramParametersWithUniforms;
  reflectSky(new THREE.MeshStandardMaterial()).onBeforeCompile(s, null as unknown as THREE.WebGLRenderer);
  assert.match(s.fragmentShader, /textureLod\( skyMap, envMapRotation \* reflectVec/); // fails if three rewrites getIBLRadiance
  assert.match(s.fragmentShader, /textureLod\( envMap, envMapRotation \* worldNormal/);
  assert.ok("skyMap" in s.uniforms);
});

test("reflectSky separates its program cache key from non-sky materials even after wrapping onBeforeCompile", () => {
  const withSky = reflectSky(new THREE.MeshStandardMaterial());
  const plain = new THREE.MeshStandardMaterial();
  // mirrors life/hooks.ts patch(): wrapping onBeforeCompile hides the original function's source unless customProgramCacheKey differs
  const wrap = (m: THREE.Material) => {
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
    m.onBeforeCompile = function (s, r) { prev.call(this, s, r); };
    m.customProgramCacheKey = () => prevKey.call(m) + "surf";
  };
  wrap(withSky);
  wrap(plain);
  assert.notEqual(withSky.customProgramCacheKey(), plain.customProgramCacheKey());
});
