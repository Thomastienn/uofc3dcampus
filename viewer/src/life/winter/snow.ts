// Winter on every level but very low: snow on whatever faces up (roofs, the lit ground, crowns), in patches that thin out with the season;
// roads and paths stay plowed, plazas cleared in part, and open water freezes pale. One shader edit, the first time snow shows; no per-frame cost.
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
  // the shaders are edited the first time the date shown (lookDate: the real one or a Season pick) has snow, so a snowless
  // visit compiles nothing extra
  let edited = false;
  const set = () => {
    const w = winter(lookDate());
    snowU.value = LEVELS[st.level()].scenery ? w : 0;
    frozenU.value = frozen(w);
    if (snowU.value && !edited) (edited = true), onSurface(edit);
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
}

const edit = (m: THREE.Material) => patch(m, "snow", (s) => {
  world(s);
  Object.assign(s.uniforms, { lifeSnow: snowU, lifeFrozen: frozenU });
  fragDecl(s, "uniform float lifeSnow;", "uniform float lifeFrozen;", GROUND_GLSL);
  afterNormal(s, `if (lifeSnow > 0.0) {
    float a = lifeSnow;
    #ifdef GROUND
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.8, 0.86), lifeIsWater(lifeBase) * lifeFrozen);
      a *= mix(mix(0.1, 0.55, lifeIsPlaza(lifeBase)), 1.0, lifeIsSoft(lifeBase)) * (1.0 - lifeIsWater(lifeBase)); // plowed: odd patches; plazas: half
    #endif
    vec2 p = vLifeW.xz;
    // cover drifts over a few hundred metres: most of campus full, the bare ground gathered in a few thinner stretches
    a = clamp(a + 1.6 * (texture2D(lifeNoise, mat2(0.96, 0.28, -0.28, 0.96) * p / 310.0 + 0.71).r - 0.5), 0.0, 1.0);
    // a slow wobble and a second, turned layer at another scale, so the 23 m tile never repeats and no two patches match
    vec2 w = vec2(texture2D(lifeNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 67.0).r,
                  texture2D(lifeNoise, mat2(0.6, -0.8, 0.8, 0.6) * p / 89.0 + 0.37).r) - 0.5;
    float big = 0.6 * texture2D(lifeNoise, p / 23.0 + 0.8 * w).r + 0.4 * texture2D(lifeNoise, mat2(0.87, 0.5, -0.5, 0.87) * p / 37.0 + vec2(0.53, 0.19)).r;
    // patches covering about share a (the sum rescaled to one layer's spread), edges ragged at ~5 m and ~1.5 m
    float n = 0.5 + (big - 0.5) / 0.72
      + 0.15 * (texture2D(lifeNoise, mat2(0.28, -0.96, 0.96, 0.28) * p / 5.3 + w).r - 0.5)
      + 0.07 * (texture2D(lifeNoise, p / 1.6).r - 0.5);
    // past the noise's ends, eased: full cover leaves no stray dots, a thaw still shows ground
    float q = mix(${noiseAt(0.99)} + 0.03, ${noiseAt(0.01)} - 0.15, a * a);
    // snow thins out over a few metres instead of stopping at a line
    float c = smoothstep(q - 0.03, q + 0.06, n);
    // bare ground keeps a speckled dusting, denser toward the patch
    float s = 0.6 * texture2D(lifeNoise, mat2(0.6, 0.8, -0.8, 0.6) * p / 2.9 + w).r + 0.4 * texture2D(lifeNoise, mat2(0.96, -0.28, 0.28, 0.96) * p / 1.1).r;
    float d = smoothstep(0.42, 0.62, s + 0.8 * (n - q) + 0.04);
    float k = smoothstep(0.65, 0.85, inverseTransformDirection(normal, viewMatrix).y) * max(c, 0.6 * d);
    diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, k);
    #ifdef STANDARD
      metalnessFactor *= 1.0 - k;
      roughnessFactor = mix(roughnessFactor, 0.9, k);
    #endif
  }`);
});
