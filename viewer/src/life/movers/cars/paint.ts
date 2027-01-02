import type * as THREE from "three";
import { patch } from "../../hooks.ts";

/** Keep a car's own colour (instance or batch) to its paint: the grey faces on the `white` swatch, the first eighth of the trim
 *  sheet (models/_vehicles/carkit.py PAINT). Rims, lamps, plate and glass keep theirs, or a black car has black lamps. */
export function paintOnly<M extends THREE.Material>(m: M): M {
  patch(m, "paint", (s) => {
    s.vertexShader = s.vertexShader.replace("#include <color_vertex>", `#include <color_vertex>
#ifdef USE_COLOR
  if (uv.x > 0.125 || max(color.r, max(color.g, color.b)) - min(color.r, min(color.g, color.b)) > 0.02) vColor.rgb = color.rgb;
#endif`);
  });
  return m;
}

/** A lamp is a clear cover over ribs and bulbs, not a red slab, and the road's dust lies on a car's lower half, most behind the wheels and
 *  on the back. vCar: metres in the car's own frame, y up, front +z. vTail: 1 on a red lamp. */
const USED = `
if (cfGloss > 0.5) {
  if (vTail > 0.9) {
    vec2 at = vec2(vCar.x + vCar.z, vCar.y), cell = at / vec2(0.024, 0.017), f = abs(fract(cell) - 0.5);
    float px = length(fwidth(at)), fine = smoothstep(0.02, 0.006, px), band = smoothstep(0.012, 0.008, abs(fract(at.y / 0.11) - 0.5) * 0.11);
    float facet = mix(0.55, 1.5 * smoothstep(0.5, 0.05, max(f.x, f.y)) * (0.6 + 0.8 * lifeTileHash(floor(cell))), fine);
    diffuseColor.rgb = vec3(0.3, 0.004, 0.006) * facet * (0.55 + 0.9 * band);
    roughnessFactor = 0.12;
  } else {
    float low = smoothstep(0.85, 0.2, vCar.y), back = smoothstep(-1.2, -2.3, vCar.z);
    float dust = low * (0.35 + 0.35 * back) * smoothstep(0.25, 0.75, 0.55 * lifeN(vec2(vCar.z + 0.7 * vCar.x, 2.5 * vCar.y) / 3.1).r + 0.45 * low);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.15, 0.125), dust);
    roughnessFactor = mix(roughnessFactor, 0.9, dust);
  }
}`;

/** Lacquer and glass: smooth faces mirror the sky and the street as the windows do (light/glass.ts), most at a slant. on: 0 or 1. */
export function glossy<M extends THREE.Material>(m: M, on: { value: number }): M {
  patch(m, "glossy", (s) => {
    if (!s.fragmentShader.includes("vec3 cfMirror(")) return;
    s.uniforms.cfGloss = on;
    s.vertexShader = s.vertexShader.replace("void main() {", "varying vec3 vCar;\nvarying float vTail;\nvoid main() {").replace("#include <color_vertex>", `#include <color_vertex>
      vCar = position;
      vTail = 0.0;
      #ifdef USE_COLOR
        vTail = step(max(color.g, color.b), 0.05 * color.r) * step(color.b, 1.9 * color.g); // the lamps' red (models/_vehicles/carkit.py TAIL), whatever shade is baked over it: a livery's has over twice as much blue as green
      #endif`);
    s.fragmentShader = s.fragmentShader.replace("void main() {", "uniform float cfGloss;\nvarying vec3 vCar;\nvarying float vTail;\nvoid main() {")
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>${USED}`).replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      if (cfGloss * cfGrade > 0.5) {
        vec3 cfN = inverseTransformDirection(normal, viewMatrix), cfV = inverseTransformDirection(geometryViewDir, viewMatrix);
        reflectedLight.indirectSpecular += (1.0 - smoothstep(0.42, 0.58, roughnessFactor)) * (0.05 + 0.95 * pow(1.0 - saturate(dot(cfN, cfV)), 5.0)) * cfMirror(vLifeW, reflect(-cfV, cfN));
      }`);
  });
  return m;
}
