// Lit ground on the high level: map fills and the land take sun, sky light and shadows like the buildings, with a faint
// world-space grain so lawns and paving are not flat colour. Other levels draw them unlit, exactly as MeshBasicMaterial did.
import * as THREE from "three";
import { surface } from "./life/hooks";

const lit: THREE.Material[] = [];
let on = false;

// tiling value noise, sampled at two scales below (blobs ~6 m and ~0.6 m) so its repeat does not show
const N = 64;
const grain = new THREE.DataTexture(Uint8Array.from({ length: N * N }, () => Math.random() * 255), N, N, THREE.RedFormat);
grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
grain.magFilter = THREE.LinearFilter;
grain.minFilter = THREE.LinearMipmapLinearFilter;
grain.generateMipmaps = true;
grain.needsUpdate = true;

/** A Lambert material that is lit (and grained) only while lightGround(true). */
export function litGround(params: THREE.MeshLambertMaterialParameters) {
  const m = new THREE.MeshLambertMaterial(params);
  m.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: grain };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vXZ;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvXZ = (modelMatrix * vec4(transformed, 1.0)).xz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vXZ;\nuniform sampler2D grain;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        #ifdef LIT
          diffuseColor.rgb *= 0.93 + 0.14 * (0.6 * texture2D(grain, vXZ / 400.0).r + 0.4 * texture2D(grain, vXZ / 40.0).r);
        #endif`)
      .replace("#include <opaque_fragment>", "#ifndef LIT\noutgoingLight = diffuseColor.rgb;\n#endif\n#include <opaque_fragment>");
  };
  if (on) m.defines = { LIT: "" };
  lit.push(m);
  return surface(m);
}

/** Light the ground (high) or draw it flat. */
export function lightGround(high: boolean) {
  on = high;
  for (const m of lit) {
    if (on) m.defines = { LIT: "" };
    else delete m.defines?.LIT;
    m.needsUpdate = true;
  }
}
