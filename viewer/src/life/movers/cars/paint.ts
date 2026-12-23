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
