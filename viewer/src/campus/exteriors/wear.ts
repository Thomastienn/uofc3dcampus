// Fake depth on High: a wall or roof is one flat face, so its grain, stains and joints are bent into the normal the light meets.
// World-space noise wears every opaque material; the trim sheet, which ships no normal map, has its relief read off its own colours.
import * as THREE from "three";
import { afterNormal, fragDecl, needNoise, world } from "../../life/glsl";
import { patch } from "../../life/hooks";
import { GLASS } from "../../life/light/windows/panes";
import { SCAN, SCAN_GLSL, scanOf, scanU } from "./scans";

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
    float pond = lifeN(p / 31.0 + 0.61).g + 0.22 * (lifeN(p.yx / 7.3 + 0.2).r - 0.5), level = smoothstep(0.97, 0.99, cfFace.y); // no water stands on a pitched roof
    tone = 1.04 + 0.08 * lifeSpeck(p, px) + 0.16 * wide.r + 0.07 * mid.r + 0.1 * fine.r;
    tone *= 1.0 + level * (0.05 * smoothstep(0.035, 0.0, abs(pond - 0.545)) - 0.09 * smoothstep(0.54, 0.63, pond) - 0.04 * smoothstep(0.63, 0.67, pond)); // it dries in steps
    // a leak mended with a darker sheet: one in some 9 m, where a fixed seed puts it
    vec2 bay = floor(p / 9.0), h = vec2(lifeTileHash(bay + 3.1), lifeTileHash(bay.yx + 17.3)), off = abs(p - (bay + 0.3 + 0.4 * h) * 9.0) - vec2(0.4 + 1.3 * h.y, 0.4 + 1.1 * fract(h.x * 9.0));
    if (fract(h.x * 31.0) < 0.3) tone *= 1.0 - 0.16 * level * clamp(0.5 - max(off.x, off.y) / max(px, 0.02), 0.0, 1.0);
    // dirt gathers along the parapet and round what stands on the roof: where the campus seen from above steps up or down nearby
    if (cfFront > 0.0 && px < 0.6) {
      vec4 by = abs(vec4(cfTall(p + vec2(1.3, 0.0)), cfTall(p - vec2(1.3, 0.0)), cfTall(p + vec2(0.0, 1.3)), cfTall(p - vec2(0.0, 1.3))) - vLifeW.y);
      tone *= 1.0 - 0.3 * min(1.0, 6.0 * cfFront) * min(1.0, dot(smoothstep(0.5, 1.5, by), vec4(0.5))) * smoothstep(0.25, 0.7, 0.5 + fine.g + mid.g);
    }
    cfSlope = 0.2 * fine + 0.1 * mid;
  } else { // rain runs down a wall in narrow streaks, some parts more than others, and its grain shows up close. Soft clouds look like no real wall
    float run = lifeN(vec2(p.x / 3.7, p.y / 120.0)).g - 0.5, thin = lifeN(vec2(p.x / 0.83 + 0.3, p.y / 31.0)).r - 0.5;
    vec2 grain = lifeN(p / 0.61 + 0.17).rg - textureLod(lifeNoise, p / 0.61 + 0.17, 4.0).rg;
    tone = 1.0 + 0.08 * wide.r + 0.03 * mid.r + 0.16 * run + 0.16 * thin * smoothstep(-0.2, 0.15, mid.g) + 0.1 * grain.r + 0.05 * lifeSpeck(p, px);
    cfSlope = 0.03 * mid + 0.25 * grain;
  }
  diffuseColor.rgb *= clamp(tone, 0.55, 1.3);
  ${SCAN}
  roughnessFactor = clamp(roughnessFactor - 0.5 * mid.g, 0.05, 1.0);
}`;
/** A tile's own broad stains come back with every copy of it, and a wall shows them as a pattern: they are taken out, and the courses,
 *  joints and grain stay. WEAR lays its own, which do not repeat, over that. */
const EVEN = `
#ifdef USE_MAP
if (cfSharp > 0.5) {
  float cfTop = log2(float(textureSize(map, 0).x));
  diffuseColor.rgb *= clamp(textureLod(map, vMapUv, cfTop).rgb / max(textureLod(map, vMapUv, cfTop - 3.0).rgb, 0.01), 0.5, 2.0);
}
#endif`;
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

/** Wear m, unless it is glass. tiled: its texture is read as it is, one copy beside the other. */
export function wear(m: THREE.Material, tiled = false) {
  if (!(m instanceof THREE.MeshStandardMaterial) || m.transparent || GLASS.test(m.name)) return m;
  const trim = m.name === "facade_trim";
  patch(m, trim ? "wearTrim" : tiled ? "wearTiled" : "wear", (s) => {
    world(s), needNoise();
    Object.assign(s.uniforms, scanU, { cfSharp: sharpU, cfScanKind: { value: new THREE.Vector4(...scanOf(m.name)) } });
    fragDecl(s, SCAN_GLSL);
    if (!s.fragmentShader.includes("uniform float cfSharp")) s.fragmentShader = `uniform float cfSharp;\n${s.fragmentShader}`;
    afterNormal(s, trim ? BEND + TRIM_BEND : BEND);
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", `${tiled ? EVEN : ""}${WEAR}\n#include <normal_fragment_maps>`);
    // glTF keeps both in one picture, which three.js reads through two of a shader's 16 textures: once is enough
    if (m.metalnessMap && m.metalnessMap === m.roughnessMap) s.fragmentShader = s.fragmentShader.replace("#include <metalnessmap_fragment>",
      THREE.ShaderChunk.metalnessmap_fragment.replace("texture2D( metalnessMap, vMetalnessMapUv )", "texelRoughness"));
  });
  return m;
}
