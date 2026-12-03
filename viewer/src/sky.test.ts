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
