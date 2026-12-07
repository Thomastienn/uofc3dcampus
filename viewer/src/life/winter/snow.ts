// Winter on every level but very low: snow on whatever faces up (roofs, the lit ground, crowns), in patches that thin out with the season;
// roads and paths stay plowed, plazas cleared in part, and open water freezes pale. One shader edit at start; no per-frame cost.
import type * as THREE from "three";
import { LEVELS } from "../../quality";
import type { Stage } from "../../stage";
import { winter } from "../clock";
import { afterNormal, fragDecl, noiseAt, world } from "../glsl";
import { lookDate, onClock, onSurface, patch } from "../hooks";
import { frozen, GROUND_GLSL } from "../nature/kinds";

/** Snow cover 0..1, 0 on very low or with no snow on the date shown; how frozen water is 0..1 (water.ts stills its ripples). */
export const snowU = { value: 0 }, frozenU = { value: 0 };
/** Snow's colour, linear: a little blue in the white. */
export const SNOW = "vec3(0.86, 0.9, 0.97)";

export function snow(st: Stage) {
  const set = () => {
    const w = winter(lookDate());
    snowU.value = LEVELS[st.level()].scenery ? w : 0;
    frozenU.value = frozen(w);
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  // edited now, not when snow first shows: afterNormal puts the latest edit first, so a late snow edit went under the lawns (grass.ts)
  onSurface(edit);
}

const edit = (m: THREE.Material) => patch(m, "snow", (s) => {
  world(s);
  Object.assign(s.uniforms, { lifeSnow: snowU, lifeFrozen: frozenU });
  fragDecl(s, "#define LIFE_SNOW", "uniform float lifeSnow;", "uniform float lifeFrozen;", GROUND_GLSL);
  // compute snow cover k BEFORE grass.ts so full-snow pixels skip grass's 4 noise fetches; apply SNOW after grass/trees before litter
  afterNormal(s, `float lifeSnowK = 0.0;
  if (lifeSnow > 0.0) {
    float a = lifeSnow;
    #ifdef GROUND
      float isW = lifeIsWater(lifeBase);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.8, 0.86), isW * lifeFrozen);
      a *= mix(mix(0.1, 0.55, lifeIsPlaza(lifeBase)), 1.0, lifeIsSoft(lifeBase)) * (1.0 - isW); // plowed: odd patches; plazas: half
    #endif
    float up = inverseTransformDirection(normal, viewMatrix).y;
    if (a > 0.0 && up > 0.65) {
      vec2 p = vLifeW.xz;
      // cover drifts over a few hundred metres: most of campus full, the bare ground gathered in a few thinner stretches
      a = clamp(a + 1.6 * (lifeN(mat2(0.96, 0.28, -0.28, 0.96) * p / 310.0 + 0.71).r - 0.5), 0.0, 1.0);
      if (a >= 0.99) {
        // at full local cover c is 1.0 everywhere: skip the remaining 4 noise fetches
        lifeSnowK = smoothstep(0.65, 0.85, up);
      } else {
        vec2 w = lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 73.0).rg - 0.5;
        // two independent channels (r, g) at rotated scales for ragged patches and dusting
        vec2 b1 = lifeN(p / 23.0 + 0.8 * w).rg;
        float big = 0.6 * b1.r + 0.4 * lifeN(mat2(0.87, 0.5, -0.5, 0.87) * p / 37.0 + vec2(0.53, 0.19)).g;
        vec2 det = lifeN(mat2(0.28, -0.96, 0.96, 0.28) * p / 5.3 + w).rg;
        float n = 0.5 + (big - 0.5) / 0.72 + 0.15 * (det.r - 0.5) + 0.07 * (det.g - 0.5);
        // past the noise's ends, eased: full cover leaves no stray dots, a thaw still shows ground
        float q = mix(${noiseAt(0.99)} + 0.03, ${noiseAt(0.01)} - 0.15, a * a);
        float c = smoothstep(q - 0.03, q + 0.06, n);
        // bare ground keeps a speckled dusting, denser toward the patch
        vec2 dust = lifeN(mat2(0.6, 0.8, -0.8, 0.6) * p / 2.2 + w).rg;
        float s = 0.6 * dust.r + 0.4 * dust.g;
        float d = smoothstep(0.42, 0.62, s + 0.8 * (n - q) + 0.04);
        lifeSnowK = smoothstep(0.65, 0.85, up) * max(c, 0.6 * d);
      }
    }
  }`);
  s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `if (lifeSnowK > 0.0) {
    diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, lifeSnowK);
    #ifdef STANDARD
      metalnessFactor *= 1.0 - lifeSnowK;
      roughnessFactor = mix(roughnessFactor, 0.9, lifeSnowK);
    #endif
  }
  #include <emissivemap_fragment>`);
});
