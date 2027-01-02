// Shader pieces the life/ effects share: one tiling noise texture and the world position of each fragment.
import * as THREE from "three";
import { bandTexels } from "./nature/ground/bands.ts";
import { fbm, quantile } from "./noise.ts";

type Shader = THREE.WebGLProgramParametersWithUniforms;

const N = 256;
let red: Float32Array | undefined;
const values = () => (red ??= fbm(N, 11));
/** Tiling 2-channel fractal noise (noise.ts) in R and G; shaders read it as lifeNoise via lifeN(). One uniform for all of them. B and A hold
 *  the paving's bands (nature/ground/bands.ts), a texel a slab row. */
export const noiseU = { value: null as THREE.DataTexture | null };
/** Make the noise: called by whatever draws with lifeN() or lifeTex(), as it takes a phone 0.1 s and the bare map reads none. */
export function needNoise() {
  if (noiseU.value) return;
  const r = values(), g = fbm(N, 37), data = new Uint8Array(N * N * 4), rows = bandTexels();
  for (let i = 0; i < N * N; i++) (data[i * 4] = r[i] * 255), (data[i * 4 + 1] = g[i] * 255);
  for (let i = 0; i < rows.length; i++) data[(i >> 1) * 4 + 2 + (i & 1)] = rows[i];
  const noise = (noiseU.value = new THREE.DataTexture(data, N, N));
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
}
/** The noise value a share q of the texture lies under, for thresholds that cover a known share. */
export const noiseAt = (q: number) => cuts.get(q) ?? cuts.set(q, quantile(values(), q).toFixed(3)).get(q)!;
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
 *  period (membrane seams) stay aligned. lifeN(uv): direct fetch of 256x256 2-channel tiling noise (callers already mix
 *  rotated octaves at irrational scales, so a single hardware sample never visibly tiles).
 *  lifeSpeck(p, px): gravel at p, -0.5..0.5, its grains always some two pixels wide (px: m a pixel), as patches alone look airbrushed. */
const NO_TILE = `
float lifeTileHash(vec2 c) {
  vec3 p = fract(vec3(c.xyx) * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float lifeSpeck(vec2 p, float px) {
  float z = log2(max(px, 0.006) * 2.0), i = floor(z);
  vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * p / exp2(i);
  return mix(lifeTileHash(floor(q) + 71.0 * i), lifeTileHash(floor(0.5 * q) + 71.0 * (i + 1.0)), z - i) - 0.5; // each size its own grains, or all of them swap at a step
}
vec4 lifeTex(sampler2D t, vec2 uv) {
  vec2 c = floor(uv), f = fract(uv);
  f = f * f * (3.0 - 2.0 * f);
  float k = 5.0 * mix(mix(lifeTileHash(c), lifeTileHash(c + vec2(1.0, 0.0)), f.x),
                      mix(lifeTileHash(c + vec2(0.0, 1.0)), lifeTileHash(c + 1.0), f.x), f.y);
  float i = floor(k), b = smoothstep(0.25, 0.75, fract(k));
  vec2 oa = fract(vec2(i * 0.1031, i * 0.1030) * 17.3), ob = fract(vec2((i + 1.0) * 0.1031, (i + 1.0) * 0.1030) * 17.3);
  oa.y = floor(oa.y * 4.0) / 4.0;
  ob.y = floor(ob.y * 4.0) / 4.0;
  vec2 dx = dFdx(uv), dy = dFdy(uv); // isotropic lod avoids slow anisotropic textureGrad while stopping mip spikes at tile jumps
  vec2 ts = vec2(textureSize(t, 0));
  vec2 dxt = dx * ts, dyt = dy * ts;
  float lod = 0.5 * log2(max(max(dot(dxt, dxt), dot(dyt, dyt)), 1e-8));
  vec4 m = textureLod(t, uv, 10.0); // the whole texture's mean (its last mip): the blend keeps the contrast around it
  return (mix(textureLod(t, uv + oa, lod), textureLod(t, uv + ob, lod), b) - m) * inversesqrt(b * b + (1.0 - b) * (1.0 - b)) + m;
}
vec4 lifeN(vec2 uv) { return texture2D(lifeNoise, uv); }`;

/** Give s the lifeNoise sampler, lifeTex and lifeN (NO_TILE), vLifeW (the fragment's world position, after any vertex motion) and
 *  lifeBase (its colour before look.ts grain and life/ edits, to tell surfaces apart); once per shader. */
export function world(s: Shader) {
  if (s.vertexShader.includes("vLifeW")) return;
  s.uniforms.lifeNoise = noiseU;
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
