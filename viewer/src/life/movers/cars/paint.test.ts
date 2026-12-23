import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { paintOnly } from "./paint.ts";

test("paintOnly edits three's vertex colour chunk and keeps its own program", () => {
  const plain = new THREE.MeshStandardMaterial(), m = paintOnly(new THREE.MeshStandardMaterial());
  const s = { vertexShader: THREE.ShaderLib.standard.vertexShader } as THREE.WebGLProgramParametersWithUniforms;
  m.onBeforeCompile(s, null as unknown as THREE.WebGLRenderer);
  assert.match(s.vertexShader, /#include <color_vertex>\n#ifdef USE_COLOR\n[^#]*vColor\.rgb = color\.rgb;\n#endif/);
  assert.notEqual(m.customProgramCacheKey(), plain.customProgramCacheKey());
});
