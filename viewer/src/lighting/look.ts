// Lit ground on the high level: map fills and the land take sun, sky light and shadows like the buildings, with a faint
// world-space grain so lawns and paving are not flat colour (life/nature/grass.ts paints the lawns). Other levels draw them unlit, exactly as MeshBasicMaterial did.
import * as THREE from "three";
import { surface } from "../life/hooks";
import { world } from "../life/glsl";

const lit: THREE.Material[] = [];
let on = false;
/** Unlit ground's light colour: white on the plain map; life/light/grade.ts sets it to the sun and sky of the moment (over 1 at noon), as lights do the lit ground. */
export const groundTint = { value: new THREE.Color(1, 1, 1) };
/** At walking distance add fine aggregate, stone joints and lawn grain in world metres. */
export const closeGround = { value: false };

/** A Lambert material that is lit (and grained) only while lightGround(true). */
export function litGround(params: THREE.MeshLambertMaterialParameters) {
  const m = new THREE.MeshLambertMaterial(params);
  m.onBeforeCompile = (s) => {
    s.uniforms.cfGroundTint = groundTint;
    s.uniforms.cfCloseGround = closeGround;
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform vec3 cfGroundTint;\nuniform bool cfCloseGround;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        #ifndef LIT // high has its own, on every view (life/nature/ground)
        if (cfCloseGround) {
          vec2 p = vLifeW.xz;
          float strength = 1.0 - smoothstep(8.0, 34.0, distance(cameraPosition, vLifeW));
          vec2 uv = p / 1.8;
          vec2 seam = abs(fract(uv + 0.5) - 0.5);
          vec2 aa = max(vec2(0.001), fwidth(uv));
          vec2 line = 1.0 - smoothstep(vec2(0.002), 0.005 + aa, seam);
          float joint = max(line.x, line.y) * (1.0 - smoothstep(0.01, 0.04, max(aa.x, aa.y)));
          float grain = lifeN(p / 1.1).g - 0.5;
          float variation = lifeN(p / 5.0).r - 0.5;
          // Only light neutral path/plaza fills. Grass, paint, roads and water have their own colours.
          float stone = step(0.82, lifeBase.r) * step(0.72, lifeBase.b);
          float lawn = step(0.025, lifeBase.g - max(lifeBase.r, lifeBase.b));
          diffuseColor.rgb *= 1.0 + strength * (
            stone * (-0.04 - 0.15 * joint + 0.05 * grain + 0.04 * variation + 0.03 * (lifeTileHash(floor(uv)) - 0.5)) +
            lawn * (0.09 * grain + 0.05 * variation));
        }
        #endif
        #ifdef LIT
          vec2 vXZ = vLifeW.xz;
          // soft ground (lawns, woods, pitches, hills) is completely replaced by grass.ts on high: skip 2 dead noise fetches
          if (diffuseColor.g - max(diffuseColor.r, diffuseColor.b) <= 0.015)
            diffuseColor.rgb *= 1.0 + 0.4 * smoothstep(40.0, 200.0, distance(cameraPosition, vLifeW)) * (0.6 * lifeN(vXZ / 40.0).r + 0.4 * lifeN(vXZ / 4.0).r - 0.51); // blobs ~1-10 m and ~0.1-1 m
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
