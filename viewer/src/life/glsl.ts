// Shader pieces the life/ effects share: one tiling noise texture and the world position of each fragment.
import * as THREE from "three";
import { fbm, quantile } from "./noise.ts";

type Shader = THREE.WebGLProgramParametersWithUniforms;

const N = 128;
const values = fbm(N, 11);
/** Tiling fractal noise (noise.ts) in the red channel; shaders read it as lifeNoise. */
const noise = new THREE.DataTexture(Uint8Array.from(values, (v) => v * 255), N, N, THREE.RedFormat);
noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
noise.magFilter = THREE.LinearFilter;
noise.minFilter = THREE.LinearMipmapLinearFilter;
noise.generateMipmaps = true;
noise.needsUpdate = true;
/** The noise value a share q of the texture lies under, for thresholds that cover a known share. */
export const noiseAt = (q: number) => cuts.get(q) ?? cuts.set(q, quantile(values, q).toFixed(3)).get(q)!;
const cuts = new Map<number, string>(); // quantile sorts the texture, and shaders ask on every compile

/** The model-to-world matrix of this copy, inside main() after batching_vertex: the instance's or batch entry's, else identity. */
export const INSTANCE = `
  #if defined( USE_BATCHING )
    mat4 lifeI = batchingMatrix;
  #elif defined( USE_INSTANCING )
    mat4 lifeI = instanceMatrix;
  #else
    mat4 lifeI = mat4( 1.0 );
  #endif`;

/** Give s the lifeNoise sampler, vLifeW (the fragment's world position, after any vertex motion) and lifeBase (its colour before
 *  look.ts grain and life/ edits, to tell surfaces apart); once per shader. */
export function world(s: Shader) {
  if (s.vertexShader.includes("vLifeW")) return;
  s.uniforms.lifeNoise = { value: noise };
  s.vertexShader = s.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vLifeW;")
    .replace("#include <project_vertex>", `#include <project_vertex>
      {${INSTANCE}
        vLifeW = ( modelMatrix * lifeI * vec4( transformed, 1.0 ) ).xyz;
      }`);
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vLifeW;\nuniform sampler2D lifeNoise;")
    .replace("#include <color_fragment>", "#include <color_fragment>\nvec3 lifeBase = diffuseColor.rgb;");
}

/** Add code to s's fragment main() right after the normal is known (view space `normal`), before lighting. */
export const afterNormal = (s: Shader, code: string) =>
  void (s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${code}`));
/** Add declarations to s's fragment shader after the light uniforms (DirectionalLight, directionalLights), each once. */
export function fragDecl(s: Shader, ...code: string[]) {
  for (const c of code)
    if (!s.fragmentShader.includes(c)) s.fragmentShader = s.fragmentShader.replace("#include <lights_pars_begin>", `#include <lights_pars_begin>\n${c}`);
}
