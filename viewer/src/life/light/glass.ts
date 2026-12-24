// Windows on every level that grade.ts lights: dark rooms behind a neutral pane that mirrors the sky, the skyline and the ground out
// front, a little differently from pane to pane. The models' glass is a blue metal, which reflected a blue sky as flat blue paint.
import * as THREE from "three";
import { fragDecl, world } from "../glsl.ts";
import { SAT_GLSL, satUniforms } from "../../map/ground/satellite.ts";
import { snowU } from "../winter/snow.ts";

/** Colour a pane mirrors: the sky low and high, and the light flat open ground gives back per unit of its own colour. grade.ts sets them. */
export const glassU = { cfPaneLow: { value: new THREE.Vector3() }, cfPaneTop: { value: new THREE.Vector3() }, cfPaneFloor: { value: new THREE.Vector3() } };

/** The share of m's fragment that is window, in GLSL; null: m has none. facade_trim's MR map has a window mask in R (models/_shared/make_trim.py). */
export const share = (m: THREE.Material) =>
  /^cf_glass_(?!spandrel)/.test(m.name) ? "1.0"
  : m.name === "facade_trim" && (m as THREE.MeshStandardMaterial).metalnessMap ? "\n#ifdef USE_METALNESSMAP\nsmoothstep(0.25, 0.75, texelMetalness.r)\n#else\n0.0\n#endif\n"
  : null;

const DECL = `uniform vec3 cfPaneLow, cfPaneTop, cfPaneFloor;
uniform float cfPaneSnow;
/** What the pane mirrors from world point p along r. */
vec3 cfMirror(vec3 p, vec3 r) {
  float up = max(r.y, 0.0);
  vec3 sky = mix(cfPaneLow, cfPaneTop, smoothstep(0.0, 0.5, up));
  sky = mix(sky, cfPaneLow * 1.1, 0.7 * smoothstep(0.5, 0.68, lifeN(r.xz / (up + 0.25) * 0.09).r)); // clouds
  // the ground where the ray lands, from the aerial: lawns, paths and roofs across the street
  vec2 at = p.xz + r.xz * max(p.y, 3.0) / max(-r.y, 0.02);
  vec2 uv = (at - cfSatBounds.xy) / cfSatBounds.zw;
  vec3 floorC = mix(vec3(0.09, 0.1, 0.075), cfSatLit(textureLod(cfSatMap, uv, 1.5).rgb), cfSatOn * cfSatEdge(uv));
  floorC = mix(floorC, vec3(0.6), 0.8 * cfPaneSnow) * cfPaneFloor;
  // trees and buildings stand over the horizon, higher here and lower there
  float line = 0.04 + 0.16 * lifeN(vec2(atan(r.x, r.z) * 0.6, 0.3) + floor(p.xz / 40.0) * 0.17).g;
  vec3 land = mix(floorC, vec3(0.055, 0.06, 0.05) * cfPaneFloor, smoothstep(-0.12, 0.0, r.y));
  return mix(land, sky, smoothstep(line - 0.05, line + 0.02, r.y));
}`;

/** Edits m's shader for its windows; cfPane (0..1) is then the share of the fragment that is glass. False: it has none. */
export function glass(m: THREE.Material, s: THREE.WebGLProgramParametersWithUniforms) {
  const is = share(m);
  if (!is) return false;
  world(s);
  Object.assign(s.uniforms, satUniforms, glassU, { cfPaneSnow: snowU });
  fragDecl(s, SAT_GLSL);
  s.fragmentShader = s.fragmentShader
    .replace("void main() {", `${DECL}\nvoid main() {`) // after SAT_GLSL, which a roof edit may have put in already
    // panes 1.5 m wide, a storey high, on one wall: each leans a hair its own way, and some have blinds down
    .replace("#include <lights_physical_fragment>", `float cfPane = ${is};
      if (cfGrade < 0.5) cfPane = 0.0;
      vec3 cfPaneN = inverseTransformDirection(normal, viewMatrix);
      if (cfPane > 0.0) {
        vec2 h = abs(cfPaneN.y) > 0.7 ? vec2(0.0, 1.0) : normalize(cfPaneN.xz);
        vec2 q = vec2(dot(vLifeW.xz, vec2(-h.y, h.x)) / 1.5, abs(cfPaneN.y) > 0.7 ? vLifeW.x / 1.5 : vLifeW.y / 3.8), c = floor(q);
        float near = 1.0 - smoothstep(0.25, 0.9, max(fwidth(q.x), fwidth(q.y)));
        float a = lifeTileHash(c + floor(dot(vLifeW.xz, h) / 3.0) * 7.0), b = lifeTileHash(c.yx + 31.7);
        cfPaneN = normalize(cfPaneN + near * 0.025 * (vec3(a, b, fract(a * 7.3 + b)) - 0.5));
        float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        vec3 tint = mix(vec3(1.0), diffuseColor.rgb / max(l, 0.01), 0.55);
        vec3 room = tint * vec3(0.85, 1.0, 1.2) * (0.03 + 0.07 * sqrt(l)) * (1.0 + 0.5 * near * (a - 0.5));
        room += near * step(0.85, b) * vec3(0.045, 0.045, 0.04) * smoothstep(0.35 * a, 0.35 * a + 0.03, fract(q.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, room, cfPane);
        metalnessFactor *= 1.0 - cfPane;
        roughnessFactor = mix(roughnessFactor, 0.08, cfPane);
      }
      #include <lights_physical_fragment>
      material.specularColor = mix(material.specularColor, vec3(0.2), cfPane);
      material.specularColorBlended = mix(material.specularColorBlended, vec3(0.2), cfPane);`);
  return true;
}
/** The mirrored light in place of three's reflection, before <lights_fragment_end>. */
export const PANE = `if (cfPane > 0.0) radiance = mix(radiance, cfMirror(vLifeW, reflect(-inverseTransformDirection(geometryViewDir, viewMatrix), cfPaneN)), cfPane);`;
