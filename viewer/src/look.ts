// Lit ground on the high level: map fills and the land take sun, sky light and shadows like the buildings, with a faint
// world-space grain so lawns and paving are not flat colour (life/nature/grass.ts paints the lawns). Other levels draw them unlit, exactly as MeshBasicMaterial did.
import * as THREE from "three";
import { PAVING_GLSL, PAVING_UNIFORM } from "./map/ground/paving";
import { surface } from "./life/hooks";
import { world } from "./life/glsl";
import { satUniforms } from "./map/ground/satellite";

const lit: THREE.Material[] = [];
let on = false;
/** Unlit ground's light colour: white by day; life/light/daylight.ts dims and tints it with the time of day, as lights do the lit ground. */
export const groundTint = { value: new THREE.Color(1, 1, 1) };

/** A Lambert material that is lit (and grained) only while lightGround(true). */
export function litGround(params: THREE.MeshLambertMaterialParameters) {
  const m = new THREE.MeshLambertMaterial(params);
  m.onBeforeCompile = (s) => {
    s.uniforms.pav = { value: PAVING_UNIFORM };
    s.uniforms.pavPlain = satUniforms.cfSatOn; // the aerial shows the real paving: stripes only where it is off
    s.uniforms.cfGroundTint = groundTint;
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform vec3 cfGroundTint;\n${PAVING_GLSL.decl}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec2 vXZ = vLifeW.xz;
        ${PAVING_GLSL.body}
        #ifdef LIT
          // soft ground (lawns, woods, pitches, hills) is completely replaced by grass.ts on high: skip 2 dead noise fetches
          if (diffuseColor.g - max(diffuseColor.r, diffuseColor.b) <= 0.015)
            diffuseColor.rgb *= 1.0 + 0.4 * (0.6 * lifeN(vXZ / 40.0).r + 0.4 * lifeN(vXZ / 4.0).r - 0.51); // blobs ~1-10 m and ~0.1-1 m
        #endif`)
      .replace("#include <opaque_fragment>", "#ifndef LIT\noutgoingLight = diffuseColor.rgb;\noutgoingLight *= cfGroundTint;\n#endif\n#include <opaque_fragment>");
    world(s); // after the edits above, so lifeBase still comes before the grain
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
