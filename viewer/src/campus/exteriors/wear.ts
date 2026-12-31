// Fake depth on High: a wall or roof is one flat face, so its grain, stains and joints are bent into the normal the light meets.
// World-space noise wears every opaque material; the trim sheet, which ships no normal map, has its relief read off its own colours.
import * as THREE from "three";
import { afterNormal, needNoise, world } from "../../life/glsl";
import { patch } from "../../life/hooks";
import { GLASS } from "../../life/light/windows/panes";

/** 1 on High (exterior.ts), a uniform because the levels' models share their materials. */
export const sharpU = { value: 0 };

/** Colour and roughness, before snow and wet are laid over them. cfSlope: the grain's slope along the face's own two axes. */
const WEAR = `
vec2 cfSlope = vec2(0.0);
vec3 cfFace = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
if (cfSharp > 0.5) {
  bool roof = cfFace.y > 0.7;
  vec2 p = abs(cfFace.y) > 0.7 ? vLifeW.xz : vec2(abs(cfFace.x) > abs(cfFace.z) ? vLifeW.z : vLifeW.x, vLifeW.y);
  // the noise repeats: the finer reads lose what is broad in them, as that is what shows the repeat
  vec2 wide = lifeN(p / 71.0).rg - 0.5, mid = lifeN(p.yx / 23.0 + 0.37).rg - 0.5, fine = lifeN(p / 5.3).rg - textureLod(lifeNoise, p / 5.3, 5.0).rg;
  float tone, px = sqrt(length(dFdx(p)) * length(dFdy(p))); // m a pixel
  if (roof) { // ponding leaves a dark patch with a paler rim, and gravel and dust drift
    float pond = lifeN(p / 31.0 + 0.61).g;
    // gravel, its grains always some two pixels wide: patches alone look airbrushed
    float z = log2(max(px, 0.006) * 2.0);
    vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * p / exp2(floor(z));
    float grit = mix(lifeTileHash(floor(q)), lifeTileHash(floor(0.5 * q) + 71.0), fract(z)) - 0.5;
    tone = 1.04 + 0.25 * grit + 0.28 * wide.r + 0.14 * mid.r + 0.2 * fine.r - 0.09 * smoothstep(0.5, 0.68, pond) + 0.04 * smoothstep(0.09, 0.0, abs(pond - 0.5));
  } else { // rain runs down a wall in streaks
    float run = lifeN(vec2(p.x / 6.0, p.y / 140.0)).g - 0.5;
    tone = 1.02 + 0.22 * wide.r + 0.22 * mid.r + 0.28 * fine.r + 0.28 * run;
  }
  diffuseColor.rgb *= clamp(tone, 0.55, 1.3);
  roughnessFactor = clamp(roughnessFactor - 0.5 * mid.g, 0.05, 1.0);
  cfSlope = (0.5 * fine + 0.25 * mid) * (roof ? 0.4 : 1.0); // a roof is flat: more of it lights up as clouds
}`;
const BEND = `
if (cfSharp > 0.5) {
  vec3 a = abs(cfFace.y) > 0.7 ? vec3(1.0, 0.0, 0.0) : abs(cfFace.x) > abs(cfFace.z) ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
  vec3 b = abs(cfFace.y) > 0.7 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  normal = normalize(normal + mat3(viewMatrix) * (a * cfSlope.x + b * cfSlope.y));
}`;
/** Bump mapping (Mikkelsen) off the sheet's brightness: joints, frames and gaps between blades are dark there, and lie deeper. */
const TRIM_BEND = `
#ifdef USE_MAP
if (cfSharp > 0.5) {
  vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
  vec3 px = dFdx(vLifeW), py = dFdy(vLifeW), n = cfFace, r1 = cross(py, n), r2 = cross(n, px), k = vec3(0.33);
  float h = dot(texture2D(map, vMapUv).rgb, k), det = dot(px, r1);
  vec2 d = 0.05 * (vec2(dot(texture2D(map, vMapUv + dx).rgb, k), dot(texture2D(map, vMapUv + dy).rgb, k)) - h);
  vec3 grad = sign(det) * (d.x * r1 + d.y * r2) / max(abs(det), 1e-9);
  normal = normalize(normal - mat3(viewMatrix) * grad * min(1.0, 1.5 / max(length(grad), 1e-6)));
}
#endif`;

/** Wear m, unless it is glass. */
export function wear(m: THREE.Material) {
  if (!(m instanceof THREE.MeshStandardMaterial) || m.transparent || GLASS.test(m.name)) return m;
  const trim = m.name === "facade_trim";
  patch(m, trim ? "wearTrim" : "wear", (s) => {
    world(s), needNoise();
    s.uniforms.cfSharp = sharpU;
    if (!s.fragmentShader.includes("uniform float cfSharp")) s.fragmentShader = `uniform float cfSharp;\n${s.fragmentShader}`;
    afterNormal(s, trim ? BEND + TRIM_BEND : BEND);
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", `${WEAR}\n#include <normal_fragment_maps>`);
  });
  return m;
}
