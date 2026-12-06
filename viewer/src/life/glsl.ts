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

/** lifeTex(t, uv): t without a visible repeat (Quilez, "texture repetition"): two copies at random offsets, chosen by a value
 *  noise over uv (about one change per tile) and blended, contrast kept. Offsets in v are whole quarters, so stripes on that
 *  period (membrane seams) stay aligned. lifeN(uv): lifeNoise read that way. Read either instead of texture2D. */
const NO_TILE = `
float lifeTileHash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
vec4 lifeTex(sampler2D t, vec2 uv) {
  vec2 c = floor(uv), f = smoothstep(0.0, 1.0, fract(uv));
  float k = 5.0 * mix(mix(lifeTileHash(c), lifeTileHash(c + vec2(1.0, 0.0)), f.x),
                      mix(lifeTileHash(c + vec2(0.0, 1.0)), lifeTileHash(c + 1.0), f.x), f.y);
  float i = floor(k), b = smoothstep(0.25, 0.75, fract(k));
  vec2 oa = fract(sin(vec2(3.0, 7.0) * i) * 43.7), ob = fract(sin(vec2(3.0, 7.0) * (i + 1.0)) * 43.7);
  oa.y = floor(oa.y * 4.0) / 4.0;
  ob.y = floor(ob.y * 4.0) / 4.0;
  vec2 dx = dFdx(uv), dy = dFdy(uv); // the offsets jump: explicit gradients, or the mip level spikes along each jump
  vec4 m = textureLod(t, uv, 16.0); // the whole texture's mean (its last mip): the blend keeps the contrast around it
  return (mix(textureGrad(t, uv + oa, dx, dy), textureGrad(t, uv + ob, dx, dy), b) - m) / sqrt(b * b + (1.0 - b) * (1.0 - b)) + m;
}
vec4 lifeN(vec2 uv) { return lifeTex(lifeNoise, uv); }`;

/** Give s the lifeNoise sampler, lifeTex and lifeN (NO_TILE), vLifeW (the fragment's world position, after any vertex motion) and
 *  lifeBase (its colour before look.ts grain and life/ edits, to tell surfaces apart); once per shader. */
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
    .replace("#include <common>", `#include <common>\nvarying vec3 vLifeW;\nuniform sampler2D lifeNoise;${NO_TILE}`)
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
