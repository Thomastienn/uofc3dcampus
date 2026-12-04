// Lit ground on the high level: map fills and the land take sun, sky light and shadows like the buildings, with a faint
// world-space grain so lawns and paving are not flat colour, plus patchy tint and fine grain on green fills. Other levels draw them unlit, exactly as MeshBasicMaterial did.
import * as THREE from "three";
import { PAVING_GLSL, PAVING_UNIFORM } from "./map/ground/paving";
import { surface } from "./life/hooks";

const lit: THREE.Material[] = [];
let on = false;
/** Unlit ground's light colour: white by day; life/light/daylight.ts dims and tints it with the time of day, as lights do the lit ground. */
export const groundTint = { value: new THREE.Color(1, 1, 1) };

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
    s.uniforms.pav = { value: PAVING_UNIFORM };
    s.uniforms.cfGroundTint = groundTint;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vXZ;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvXZ = (modelMatrix * vec4(transformed, 1.0)).xz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vXZ;\nuniform sampler2D grain;\nuniform vec3 cfGroundTint;\n${PAVING_GLSL.decl}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        ${PAVING_GLSL.body}
        #ifdef LIT
          diffuseColor.rgb *= 0.93 + 0.14 * (0.6 * texture2D(grain, vXZ / 400.0).r + 0.4 * texture2D(grain, vXZ / 40.0).r);
          // lawns: fills share one vertex-coloured material, so pick grass by greenness (linear: grass .12, pitch .24, land .04, paving ~0)
          float lawn = smoothstep(0.03, 0.10, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
          float tint = texture2D(grain, vXZ / 1000.0 + 0.37).r; // ~15 m patches, dry yellow to lush blue-green
          float blade = texture2D(grain, mat2(0.8, 0.6, -0.6, 0.8) * vXZ / 12.0).r; // ~0.2 m, turned so it does not line up with the grain
          vec3 hue = mix(vec3(1.06, 1.03, 0.86), vec3(0.93, 1.0, 1.03), tint) * (0.93 + 0.14 * blade);
          diffuseColor.rgb *= mix(vec3(1.0), hue, lawn);
        #endif`)
      .replace("#include <opaque_fragment>", "#ifndef LIT\noutgoingLight = diffuseColor.rgb;\noutgoingLight *= cfGroundTint;\n#endif\n#include <opaque_fragment>");
  };
  m.defines = { GROUND: "" }; // GROUND on every level (snow.ts plows by it), LIT on high only
  if (on) m.defines.LIT = "";
  lit.push(m);
  return surface(m);
}

/** Light the ground (high) or draw it flat. */
export function lightGround(high: boolean) {
  on = high;
  for (const m of lit) {
    if (on) m.defines!.LIT = "";
    else delete m.defines!.LIT;
    m.needsUpdate = true;
  }
}
