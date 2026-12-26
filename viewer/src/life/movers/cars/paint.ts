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

/** Lacquer and glass: smooth faces mirror the sky and the street as the windows do (light/glass.ts), most at a slant. on: 0 or 1. */
export function glossy<M extends THREE.Material>(m: M, on: { value: number }): M {
  patch(m, "glossy", (s) => {
    if (!s.fragmentShader.includes("vec3 cfMirror(")) return;
    s.uniforms.cfGloss = on;
    s.fragmentShader = s.fragmentShader.replace("void main() {", "uniform float cfGloss;\nvoid main() {").replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      if (cfGloss * cfGrade > 0.5) {
        vec3 cfN = inverseTransformDirection(normal, viewMatrix), cfV = inverseTransformDirection(geometryViewDir, viewMatrix);
        reflectedLight.indirectSpecular += (1.0 - smoothstep(0.42, 0.58, roughnessFactor)) * (0.05 + 0.95 * pow(1.0 - saturate(dot(cfN, cfV)), 5.0)) * cfMirror(vLifeW, reflect(-cfV, cfN));
      }`);
  });
  return m;
}
